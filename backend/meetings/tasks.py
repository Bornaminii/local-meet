from celery import shared_task
from django.utils.dateparse import parse_datetime

from .models import Meeting
from .services import end_meeting, expire_host_if_needed


@shared_task
def end_meeting_if_host_timeout(meeting_id: str, disconnected_at: str) -> bool:
    try:
        meeting = Meeting.objects.get(id=meeting_id)
    except Meeting.DoesNotExist:
        return False
    if not meeting.is_active:
        return False
    if meeting.host_connection_state != Meeting.HostConnectionState.RECONNECTING:
        return False
    expected = parse_datetime(disconnected_at)
    if expected is None or meeting.host_disconnected_at is None:
        return False
    if meeting.host_disconnected_at.isoformat() != expected.isoformat() and abs(
        (meeting.host_disconnected_at - expected).total_seconds()
    ) > 1:
        return False
    return expire_host_if_needed(meeting)


@shared_task
def sweep_host_reconnect_timeouts() -> int:
    ended = 0
    meetings = Meeting.objects.filter(
        status=Meeting.Status.ACTIVE,
        host_connection_state=Meeting.HostConnectionState.RECONNECTING,
    )
    for meeting in meetings:
        if expire_host_if_needed(meeting):
            ended += 1
    return ended
