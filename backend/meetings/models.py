import uuid

from django.conf import settings
from django.db import models


class Meeting(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        ENDED = "ended", "Ended"

    class EndedReason(models.TextChoices):
        HOST_ENDED = "host_ended", "Host ended"
        HOST_TIMEOUT = "host_timeout", "Host timeout"
        EMPTY = "empty", "Empty"

    class HostConnectionState(models.TextChoices):
        CONNECTED = "connected", "Connected"
        RECONNECTING = "reconnecting", "Reconnecting"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    host = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="hosted_meetings",
    )
    livekit_room_name = models.CharField(max_length=64, unique=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE)
    max_participants = models.PositiveSmallIntegerField(default=6)
    created_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    ended_reason = models.CharField(max_length=16, choices=EndedReason.choices, blank=True)
    host_connection_state = models.CharField(
        max_length=16,
        choices=HostConnectionState.choices,
        default=HostConnectionState.CONNECTED,
    )
    host_disconnected_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return str(self.id)

    @property
    def is_active(self) -> bool:
        return self.status == self.Status.ACTIVE


class MeetingParticipant(models.Model):
    class Role(models.TextChoices):
        HOST = "host", "Host"
        PARTICIPANT = "participant", "Participant"

    class State(models.TextChoices):
        INVITED = "invited", "Invited"
        JOINED = "joined", "Joined"
        LEFT = "left", "Left"
        REMOVED = "removed", "Removed"

    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name="participants")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="meeting_participations",
    )
    role = models.CharField(max_length=16, choices=Role.choices)
    state = models.CharField(max_length=16, choices=State.choices, default=State.INVITED)
    joined_at = models.DateTimeField(null=True, blank=True)
    left_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["meeting", "user"], name="meetings_unique_participant"),
        ]
        ordering = ["joined_at", "id"]

    def __str__(self) -> str:
        return f"{self.meeting_id}:{self.user_id}"
