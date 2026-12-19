from datetime import timedelta
from unittest.mock import patch

import jwt
import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from conftest import login
from invitations.services import accept_invitation, create_invitation
from meetings.models import Meeting, MeetingParticipant
from meetings.services import create_meeting, expire_host_if_needed, join_meeting, mark_host_disconnected
from meetings.tasks import end_meeting_if_host_timeout


@pytest.fixture(autouse=True)
def _mock_livekit():
    with (
        patch("meetings.services.create_room"),
        patch("meetings.services.delete_room"),
        patch("meetings.services.mute_participant_audio"),
        patch("meetings.services.livekit_remove_participant"),
        patch("livekit_integration.services.create_room"),
    ):
        yield


@pytest.mark.django_db
def test_create_and_host_join(api_client: APIClient, alice):
    login(api_client, "alice")
    created = api_client.post("/api/meetings/")
    assert created.status_code == 201
    meeting_id = created.data["id"]
    joined = api_client.post(f"/api/meetings/{meeting_id}/join/")
    assert joined.status_code == 200
    assert joined.data["token"]
    assert joined.data["livekit_url"].endswith("/livekit")
    assert joined.data["livekit_url"].startswith("ws://")
    decoded = jwt.decode(joined.data["token"], options={"verify_signature": False})
    assert decoded["sub"] == str(alice.id)
    assert decoded["video"]["roomJoin"] is True
    assert decoded["video"]["roomAdmin"] is True


@pytest.mark.django_db
def test_join_requires_accepted_invitation(api_client: APIClient, alice, bob):
    meeting = create_meeting(host=alice)
    login(api_client, "bob")
    denied = api_client.post(f"/api/meetings/{meeting.id}/join/")
    assert denied.status_code == 403

    invitation = create_invitation(meeting_id=meeting.id, inviter=alice, username="bob")
    still_denied = api_client.post(f"/api/meetings/{meeting.id}/join/")
    assert still_denied.status_code == 403

    accept_invitation(invitation_id=invitation.id, user=bob)
    allowed = api_client.post(f"/api/meetings/{meeting.id}/join/")
    assert allowed.status_code == 200
    decoded = jwt.decode(allowed.data["token"], options={"verify_signature": False})
    assert decoded["video"].get("roomAdmin") in {False, None}


@pytest.mark.django_db
def test_capacity_enforced_on_invite_and_join(api_client: APIClient, user_factory, alice):
    meeting = create_meeting(host=alice)
    users = [user_factory(f"user{i}") for i in range(6)]
    login(api_client, "alice")
    for user in users[:5]:
        response = api_client.post(
            f"/api/meetings/{meeting.id}/invitations/",
            {"username": user.username},
            format="json",
        )
        assert response.status_code == 201, response.data
    overflow = api_client.post(
        f"/api/meetings/{meeting.id}/invitations/",
        {"username": users[5].username},
        format="json",
    )
    assert overflow.status_code == 400


@pytest.mark.django_db
def test_cannot_join_ended_or_removed(api_client: APIClient, alice, bob):
    meeting = create_meeting(host=alice)
    invitation = create_invitation(meeting_id=meeting.id, inviter=alice, username="bob")
    accept_invitation(invitation_id=invitation.id, user=bob)
    login(api_client, "alice")
    api_client.post(f"/api/meetings/{meeting.id}/participants/{bob.id}/remove/")
    login(api_client, "bob")
    removed = api_client.post(f"/api/meetings/{meeting.id}/join/")
    assert removed.status_code == 403

    meeting2 = create_meeting(host=alice)
    login(api_client, "alice")
    api_client.post(f"/api/meetings/{meeting2.id}/end/")
    ended = api_client.post(f"/api/meetings/{meeting2.id}/join/")
    assert ended.status_code == 400


@pytest.mark.django_db
def test_participant_cannot_perform_host_actions(api_client: APIClient, alice, bob):
    meeting = create_meeting(host=alice)
    invitation = create_invitation(meeting_id=meeting.id, inviter=alice, username="bob")
    accept_invitation(invitation_id=invitation.id, user=bob)
    login(api_client, "bob")
    assert api_client.post(f"/api/meetings/{meeting.id}/end/").status_code == 403
    assert api_client.post(f"/api/meetings/{meeting.id}/participants/{alice.id}/mute/").status_code == 403
    assert api_client.post(f"/api/meetings/{meeting.id}/participants/{alice.id}/remove/").status_code == 403


@pytest.mark.django_db
def test_host_disconnect_grace_period_and_timeout(alice, bob):
    meeting = create_meeting(host=alice)
    join_meeting(meeting_id=meeting.id, user=alice)
    mark_host_disconnected(meeting)
    meeting.refresh_from_db()
    assert meeting.status == Meeting.Status.ACTIVE
    assert meeting.host_connection_state == Meeting.HostConnectionState.RECONNECTING

    meeting.host_connection_state = Meeting.HostConnectionState.CONNECTED
    meeting.host_disconnected_at = None
    meeting.save()
    ended = end_meeting_if_host_timeout(str(meeting.id), timezone.now().isoformat())
    assert ended is False

    mark_host_disconnected(meeting)
    meeting.refresh_from_db()
    meeting.host_disconnected_at = timezone.now() - timedelta(seconds=120)
    meeting.save(update_fields=["host_disconnected_at"])
    assert expire_host_if_needed(meeting) is True
    meeting.refresh_from_db()
    assert meeting.status == Meeting.Status.ENDED
    assert meeting.ended_reason == Meeting.EndedReason.HOST_TIMEOUT


@pytest.mark.django_db
def test_idor_cannot_view_foreign_meeting(api_client: APIClient, alice, bob):
    meeting = create_meeting(host=alice)
    login(api_client, "bob")
    response = api_client.get(f"/api/meetings/{meeting.id}/")
    assert response.status_code == 403
