from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from accounts.models import User
from contacts.services import record_recent_pair
from meetings.models import Meeting, MeetingParticipant
from meetings.services import occupied_slots
from notifications.services import notify_user

from .models import Invitation


def serialize_invitation(invitation: Invitation) -> dict:
    return {
        "id": invitation.id,
        "status": invitation.status,
        "created_at": invitation.created_at.isoformat(),
        "responded_at": invitation.responded_at.isoformat() if invitation.responded_at else None,
        "expires_at": invitation.expires_at.isoformat(),
        "meeting_id": str(invitation.meeting_id),
        "meeting_status": invitation.meeting.status,
        "inviter": {
            "id": str(invitation.inviter_id),
            "username": invitation.inviter.username,
            "display_name": invitation.inviter.display_name,
        },
        "invitee": {
            "id": str(invitation.invitee_id),
            "username": invitation.invitee.username,
            "display_name": invitation.invitee.display_name,
        },
    }


@transaction.atomic
def create_invitation(*, meeting_id, inviter: User, username: str) -> Invitation:
    try:
        meeting = Meeting.objects.select_for_update().get(id=meeting_id)
    except Meeting.DoesNotExist as exc:
        raise NotFound("Meeting not found.") from exc
    if meeting.host_id != inviter.id:
        raise PermissionDenied("Only the host can invite users.")
    if not meeting.is_active:
        raise ValidationError("This meeting has ended.")

    username = username.strip().lower()
    try:
        invitee = User.objects.get(username=username, is_active=True)
    except User.DoesNotExist as exc:
        raise NotFound("User not found.") from exc
    if invitee.id == inviter.id:
        raise ValidationError("You cannot invite yourself.")

    existing_participant = MeetingParticipant.objects.filter(meeting=meeting, user=invitee).first()
    if existing_participant and existing_participant.state != MeetingParticipant.State.REMOVED:
        raise ValidationError("This user is already in the meeting.")

    if Invitation.objects.filter(
        meeting=meeting,
        invitee=invitee,
        status__in=[Invitation.Status.PENDING, Invitation.Status.ACCEPTED],
    ).exists():
        raise ValidationError("An invitation for this user is already active.")

    if occupied_slots(meeting) >= meeting.max_participants:
        raise ValidationError("This meeting is full.")

    invitation = Invitation.objects.create(
        meeting=meeting,
        inviter=inviter,
        invitee=invitee,
        expires_at=timezone.now() + timedelta(seconds=settings.INVITATION_TTL_SECONDS),
    )
    record_recent_pair(user_a=inviter, user_b=invitee, meeting=meeting, activity="invited")
    notify_user(
        recipient=invitee,
        notification_type="invitation.received",
        payload={
            "invitation_id": invitation.id,
            "meeting_id": str(meeting.id),
            "inviter_username": inviter.username,
            "inviter_display_name": inviter.display_name,
        },
    )
    return invitation


@transaction.atomic
def accept_invitation(*, invitation_id: int, user: User) -> Invitation:
    try:
        invitation = (
            Invitation.objects.select_for_update()
            .select_related("meeting", "inviter", "invitee")
            .get(id=invitation_id)
        )
    except Invitation.DoesNotExist as exc:
        raise NotFound("Invitation not found.") from exc
    if invitation.invitee_id != user.id:
        raise PermissionDenied("You cannot accept this invitation.")
    if invitation.status != Invitation.Status.PENDING:
        raise ValidationError("This invitation is no longer pending.")
    if invitation.expires_at <= timezone.now():
        invitation.status = Invitation.Status.EXPIRED
        invitation.responded_at = timezone.now()
        invitation.save(update_fields=["status", "responded_at"])
        raise ValidationError("This invitation has expired.")
    meeting = Meeting.objects.select_for_update().get(id=invitation.meeting_id)
    if not meeting.is_active:
        raise ValidationError("This meeting has ended.")

    invitation.status = Invitation.Status.ACCEPTED
    invitation.responded_at = timezone.now()
    invitation.save(update_fields=["status", "responded_at"])

    MeetingParticipant.objects.update_or_create(
        meeting=meeting,
        user=user,
        defaults={
            "role": MeetingParticipant.Role.PARTICIPANT,
            "state": MeetingParticipant.State.INVITED,
            "left_at": None,
        },
    )
    record_recent_pair(user_a=user, user_b=invitation.inviter, meeting=meeting, activity="accepted")
    notify_user(
        recipient=invitation.inviter,
        notification_type="invitation.accepted",
        payload={
            "invitation_id": invitation.id,
            "meeting_id": str(meeting.id),
            "invitee_username": user.username,
        },
    )
    return invitation


@transaction.atomic
def decline_invitation(*, invitation_id: int, user: User) -> Invitation:
    try:
        invitation = Invitation.objects.select_for_update().select_related("inviter", "invitee", "meeting").get(
            id=invitation_id
        )
    except Invitation.DoesNotExist as exc:
        raise NotFound("Invitation not found.") from exc
    if invitation.invitee_id != user.id:
        raise PermissionDenied("You cannot decline this invitation.")
    if invitation.status != Invitation.Status.PENDING:
        raise ValidationError("This invitation is no longer pending.")
    invitation.status = Invitation.Status.DECLINED
    invitation.responded_at = timezone.now()
    invitation.save(update_fields=["status", "responded_at"])
    notify_user(
        recipient=invitation.inviter,
        notification_type="invitation.declined",
        payload={
            "invitation_id": invitation.id,
            "meeting_id": str(invitation.meeting_id),
            "invitee_username": user.username,
        },
    )
    return invitation


@transaction.atomic
def cancel_invitation(*, invitation_id: int, user: User) -> Invitation:
    try:
        invitation = Invitation.objects.select_for_update().select_related("inviter", "invitee", "meeting").get(
            id=invitation_id
        )
    except Invitation.DoesNotExist as exc:
        raise NotFound("Invitation not found.") from exc
    if invitation.inviter_id != user.id and invitation.meeting.host_id != user.id:
        raise PermissionDenied("You cannot cancel this invitation.")
    if invitation.status != Invitation.Status.PENDING:
        raise ValidationError("This invitation is no longer pending.")
    invitation.status = Invitation.Status.CANCELLED
    invitation.responded_at = timezone.now()
    invitation.save(update_fields=["status", "responded_at"])
    notify_user(
        recipient=invitation.invitee,
        notification_type="invitation.cancelled",
        payload={"invitation_id": invitation.id, "meeting_id": str(invitation.meeting_id)},
    )
    return invitation


def expire_pending_invitations() -> int:
    now = timezone.now()
    pending = Invitation.objects.filter(status=Invitation.Status.PENDING, expires_at__lte=now)
    count = 0
    for invitation in pending.select_related("invitee", "inviter"):
        invitation.status = Invitation.Status.EXPIRED
        invitation.responded_at = now
        invitation.save(update_fields=["status", "responded_at"])
        notify_user(
            recipient=invitation.invitee,
            notification_type="invitation.expired",
            payload={"invitation_id": invitation.id, "meeting_id": str(invitation.meeting_id)},
        )
        count += 1
    return count


def list_incoming(*, user: User):
    return Invitation.objects.filter(invitee=user).select_related("inviter", "invitee", "meeting")


def list_outgoing(*, user: User):
    return Invitation.objects.filter(inviter=user).select_related("inviter", "invitee", "meeting")
