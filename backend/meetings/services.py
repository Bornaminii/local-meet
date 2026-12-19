from __future__ import annotations

import logging
from datetime import timedelta

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from accounts.models import User
from chat.store import delete_messages
from contacts.services import record_recent_pair
from livekit_integration.services import (
    create_room,
    delete_room,
    issue_join_token,
    mute_participant_audio,
    remove_participant as livekit_remove_participant,
)
from notifications.services import notify_user

from .models import Meeting, MeetingParticipant

logger = logging.getLogger(__name__)


def _broadcast_meeting(meeting_id, event: dict) -> None:
    channel_layer = get_channel_layer()
    if channel_layer is None:
        return
    async_to_sync(channel_layer.group_send)(
        f"meeting_{meeting_id}",
        {"type": "meeting.event", "event": event},
    )


def get_meeting_or_404(meeting_id) -> Meeting:
    try:
        return Meeting.objects.select_related("host").get(id=meeting_id)
    except Meeting.DoesNotExist as exc:
        raise NotFound("Meeting not found.") from exc


def get_participant(meeting: Meeting, user: User) -> MeetingParticipant | None:
    return MeetingParticipant.objects.filter(meeting=meeting, user=user).select_related("user").first()


def user_can_access_meeting(meeting: Meeting, user: User) -> bool:
    if meeting.host_id == user.id:
        return True
    participant = get_participant(meeting, user)
    if participant is None:
        return False
    if participant.state == MeetingParticipant.State.REMOVED:
        return False
    from invitations.models import Invitation

    return Invitation.objects.filter(
        meeting=meeting,
        invitee=user,
        status=Invitation.Status.ACCEPTED,
    ).exists() or participant.role == MeetingParticipant.Role.HOST


def occupied_slots(meeting: Meeting) -> int:
    from invitations.models import Invitation

    pending = Invitation.objects.filter(meeting=meeting, status=Invitation.Status.PENDING).count()
    accepted_or_joined = MeetingParticipant.objects.filter(meeting=meeting).exclude(
        state=MeetingParticipant.State.REMOVED
    ).count()
    # Host is already in participants. Pending invitations reserve a slot.
    return accepted_or_joined + pending


def create_meeting(*, host: User) -> Meeting:
    meeting = Meeting.objects.create(
        host=host,
        livekit_room_name="",
        max_participants=settings.MEETING_MAX_PARTICIPANTS,
        host_connection_state=Meeting.HostConnectionState.CONNECTED,
    )
    meeting.livekit_room_name = str(meeting.id)
    meeting.save(update_fields=["livekit_room_name"])
    MeetingParticipant.objects.create(
        meeting=meeting,
        user=host,
        role=MeetingParticipant.Role.HOST,
        state=MeetingParticipant.State.INVITED,
    )
    try:
        create_room(meeting.livekit_room_name)
    except Exception:
        logger.exception("LiveKit room creation failed for meeting %s", meeting.id)
    return meeting


def serialize_meeting(meeting: Meeting, *, actor: User | None = None) -> dict:
    participants = [
        {
            "id": str(item.user_id),
            "username": item.user.username,
            "display_name": item.user.display_name,
            "role": item.role,
            "state": item.state,
        }
        for item in meeting.participants.select_related("user")
    ]
    data = {
        "id": str(meeting.id),
        "host": {
            "id": str(meeting.host_id),
            "username": meeting.host.username,
            "display_name": meeting.host.display_name,
        },
        "status": meeting.status,
        "max_participants": meeting.max_participants,
        "created_at": meeting.created_at.isoformat(),
        "ended_at": meeting.ended_at.isoformat() if meeting.ended_at else None,
        "ended_reason": meeting.ended_reason or None,
        "host_connection_state": meeting.host_connection_state,
        "participants": participants,
        "is_host": bool(actor and actor.id == meeting.host_id),
    }
    return data


@transaction.atomic
def join_meeting(*, meeting_id, user: User) -> dict:
    try:
        meeting = Meeting.objects.select_for_update().select_related("host").get(id=meeting_id)
    except Meeting.DoesNotExist as exc:
        raise NotFound("Meeting not found.") from exc
    if not meeting.is_active:
        raise ValidationError("This meeting has ended.")
    if not user_can_access_meeting(meeting, user):
        raise PermissionDenied("You are not authorized to join this meeting.")

    participant = (
        MeetingParticipant.objects.select_for_update()
        .filter(meeting=meeting, user=user)
        .first()
    )
    if participant is None:
        raise PermissionDenied("You are not authorized to join this meeting.")
    if participant.state == MeetingParticipant.State.REMOVED:
        raise PermissionDenied("You were removed from this meeting.")

    joined_count = MeetingParticipant.objects.filter(
        meeting=meeting, state=MeetingParticipant.State.JOINED
    ).count()
    if participant.state != MeetingParticipant.State.JOINED and joined_count >= meeting.max_participants:
        raise ValidationError("This meeting is full.")

    now = timezone.now()
    participant.state = MeetingParticipant.State.JOINED
    participant.joined_at = participant.joined_at or now
    participant.left_at = None
    participant.save(update_fields=["state", "joined_at", "left_at"])

    if user.id == meeting.host_id:
        meeting.host_connection_state = Meeting.HostConnectionState.CONNECTED
        meeting.host_disconnected_at = None
        meeting.save(update_fields=["host_connection_state", "host_disconnected_at"])

    others = MeetingParticipant.objects.filter(meeting=meeting).exclude(user=user).select_related("user")
    for other in others:
        record_recent_pair(user_a=user, user_b=other.user, meeting=meeting, activity="joined")

    token = issue_join_token(
        identity=str(user.id),
        room_name=meeting.livekit_room_name,
        is_host=user.id == meeting.host_id,
        display_name=user.display_name,
    )
    _broadcast_meeting(
        meeting.id,
        {"type": "participant_joined", "user_id": str(user.id), "username": user.username},
    )
    return {
        "meeting": serialize_meeting(meeting, actor=user),
        "livekit_url": settings.LIVEKIT_PUBLIC_URL,
        "token": token,
    }


@transaction.atomic
def leave_meeting(*, meeting_id, user: User) -> Meeting:
    try:
        meeting = Meeting.objects.select_for_update().select_related("host").get(id=meeting_id)
    except Meeting.DoesNotExist as exc:
        raise NotFound("Meeting not found.") from exc
    participant = MeetingParticipant.objects.select_for_update().filter(meeting=meeting, user=user).first()
    if participant is None:
        raise PermissionDenied("You are not a participant of this meeting.")
    if participant.state == MeetingParticipant.State.JOINED:
        participant.state = MeetingParticipant.State.LEFT
        participant.left_at = timezone.now()
        participant.save(update_fields=["state", "left_at"])
    if meeting.is_active and user.id == meeting.host_id:
        mark_host_disconnected(meeting)
    _broadcast_meeting(
        meeting.id,
        {"type": "participant_left", "user_id": str(user.id), "username": user.username},
    )
    return meeting


def mark_host_disconnected(meeting: Meeting) -> None:
    if not meeting.is_active:
        return
    if meeting.host_connection_state == Meeting.HostConnectionState.RECONNECTING:
        return
    meeting.host_connection_state = Meeting.HostConnectionState.RECONNECTING
    meeting.host_disconnected_at = timezone.now()
    meeting.save(update_fields=["host_connection_state", "host_disconnected_at"])
    from .tasks import end_meeting_if_host_timeout

    end_meeting_if_host_timeout.apply_async(
        args=[str(meeting.id), meeting.host_disconnected_at.isoformat()],
        countdown=settings.HOST_RECONNECT_TIMEOUT_SECONDS,
    )
    _broadcast_meeting(meeting.id, {"type": "host_reconnecting"})
    notify_user(
        recipient=meeting.host,
        notification_type="meeting.host_reconnecting",
        payload={"meeting_id": str(meeting.id)},
    )


def mark_host_reconnected(meeting: Meeting) -> None:
    if not meeting.is_active:
        return
    meeting.host_connection_state = Meeting.HostConnectionState.CONNECTED
    meeting.host_disconnected_at = None
    meeting.save(update_fields=["host_connection_state", "host_disconnected_at"])
    _broadcast_meeting(meeting.id, {"type": "host_reconnected"})


@transaction.atomic
def end_meeting(*, meeting: Meeting, reason: str, actor: User | None = None) -> Meeting:
    meeting = Meeting.objects.select_for_update().get(id=meeting.id)
    if not meeting.is_active:
        return meeting
    if actor is not None and actor.id != meeting.host_id:
        raise PermissionDenied("Only the host can end the meeting.")

    meeting.status = Meeting.Status.ENDED
    meeting.ended_at = timezone.now()
    meeting.ended_reason = reason
    meeting.host_connection_state = Meeting.HostConnectionState.CONNECTED
    meeting.save(update_fields=["status", "ended_at", "ended_reason", "host_connection_state"])

    MeetingParticipant.objects.filter(meeting=meeting, state=MeetingParticipant.State.JOINED).update(
        state=MeetingParticipant.State.LEFT,
        left_at=timezone.now(),
    )

    from invitations.models import Invitation

    Invitation.objects.filter(meeting=meeting, status=Invitation.Status.PENDING).update(
        status=Invitation.Status.CANCELLED,
        responded_at=timezone.now(),
    )

    delete_room(meeting.livekit_room_name)
    delete_messages(meeting_id=meeting.id)

    participants = list(MeetingParticipant.objects.filter(meeting=meeting).select_related("user"))
    for participant in participants:
        notify_user(
            recipient=participant.user,
            notification_type="meeting.ended",
            payload={"meeting_id": str(meeting.id), "reason": reason},
        )
        for other in participants:
            if other.user_id != participant.user_id:
                record_recent_pair(
                    user_a=participant.user,
                    user_b=other.user,
                    meeting=meeting,
                    activity="ended",
                )
                break

    _broadcast_meeting(meeting.id, {"type": "meeting_ended", "reason": reason})
    return meeting


def require_host(meeting: Meeting, user: User) -> None:
    if meeting.host_id != user.id:
        raise PermissionDenied("Only the host can perform this action.")
    if not meeting.is_active:
        raise ValidationError("This meeting has ended.")


def mute_participant(*, meeting_id, actor: User, target_user_id) -> None:
    meeting = get_meeting_or_404(meeting_id)
    require_host(meeting, actor)
    target = MeetingParticipant.objects.filter(meeting=meeting, user_id=target_user_id).select_related("user").first()
    if target is None:
        raise NotFound("Participant not found.")
    mute_participant_audio(room_name=meeting.livekit_room_name, identity=str(target.user_id))
    _broadcast_meeting(
        meeting.id,
        {"type": "participant_muted", "user_id": str(target.user_id)},
    )


@transaction.atomic
def remove_participant(*, meeting_id, actor: User, target_user_id) -> None:
    meeting = Meeting.objects.select_for_update().get(id=meeting_id)
    require_host(meeting, actor)
    if str(target_user_id) == str(meeting.host_id):
        raise ValidationError("The host cannot be removed.")
    target = (
        MeetingParticipant.objects.select_for_update()
        .filter(meeting=meeting, user_id=target_user_id)
        .select_related("user")
        .first()
    )
    if target is None:
        raise NotFound("Participant not found.")
    target.state = MeetingParticipant.State.REMOVED
    target.left_at = timezone.now()
    target.save(update_fields=["state", "left_at"])

    from invitations.models import Invitation

    Invitation.objects.filter(meeting=meeting, invitee_id=target_user_id).exclude(
        status=Invitation.Status.DECLINED
    ).update(status=Invitation.Status.CANCELLED, responded_at=timezone.now())

    livekit_remove_participant(room_name=meeting.livekit_room_name, identity=str(target.user_id))
    notify_user(
        recipient=target.user,
        notification_type="meeting.removed",
        payload={"meeting_id": str(meeting.id)},
    )
    _broadcast_meeting(meeting.id, {"type": "participant_removed", "user_id": str(target.user_id)})


def handle_livekit_participant_joined(*, room_name: str, identity: str) -> None:
    try:
        meeting = Meeting.objects.select_related("host").get(livekit_room_name=room_name)
    except Meeting.DoesNotExist:
        return
    if str(meeting.host_id) == identity:
        mark_host_reconnected(meeting)


def handle_livekit_participant_left(*, room_name: str, identity: str) -> None:
    try:
        meeting = Meeting.objects.select_related("host").get(livekit_room_name=room_name)
    except Meeting.DoesNotExist:
        return
    if not meeting.is_active:
        return
    if str(meeting.host_id) == identity:
        mark_host_disconnected(meeting)
        return
    participant = MeetingParticipant.objects.filter(meeting=meeting, user_id=identity).first()
    if participant and participant.state == MeetingParticipant.State.JOINED:
        participant.state = MeetingParticipant.State.LEFT
        participant.left_at = timezone.now()
        participant.save(update_fields=["state", "left_at"])


def heartbeat(*, meeting_id, user: User) -> dict:
    meeting = get_meeting_or_404(meeting_id)
    if not user_can_access_meeting(meeting, user):
        raise PermissionDenied("You are not authorized to access this meeting.")
    if meeting.is_active and user.id == meeting.host_id:
        if meeting.host_connection_state == Meeting.HostConnectionState.RECONNECTING:
            mark_host_reconnected(meeting)
        participant = get_participant(meeting, user)
        if participant and participant.state != MeetingParticipant.State.JOINED:
            participant.state = MeetingParticipant.State.JOINED
            participant.left_at = None
            participant.save(update_fields=["state", "left_at"])
    meeting.refresh_from_db()
    return serialize_meeting(meeting, actor=user)


def expire_host_if_needed(meeting: Meeting) -> bool:
    if not meeting.is_active:
        return False
    if meeting.host_connection_state != Meeting.HostConnectionState.RECONNECTING:
        return False
    if meeting.host_disconnected_at is None:
        return False
    deadline = meeting.host_disconnected_at + timedelta(seconds=settings.HOST_RECONNECT_TIMEOUT_SECONDS)
    if timezone.now() < deadline:
        return False
    end_meeting(meeting=meeting, reason=Meeting.EndedReason.HOST_TIMEOUT)
    return True
