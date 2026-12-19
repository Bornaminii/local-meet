from unittest.mock import patch

import pytest
from rest_framework.test import APIClient

from chat.store import append_message, delete_messages, list_messages, reset_memory_store
from conftest import login
from invitations.services import accept_invitation, create_invitation
from meetings.models import Meeting
from meetings.services import create_meeting, end_meeting, join_meeting


@pytest.fixture(autouse=True)
def _reset_chat():
    reset_memory_store()
    with patch("meetings.services.create_room"), patch("meetings.services.delete_room"):
        yield
    reset_memory_store()


@pytest.mark.django_db
def test_chat_history_available_during_meeting_and_deleted_on_end(api_client: APIClient, alice, bob):
    meeting = create_meeting(host=alice)
    invitation = create_invitation(meeting_id=meeting.id, inviter=alice, username="bob")
    accept_invitation(invitation_id=invitation.id, user=bob)
    join_meeting(meeting_id=meeting.id, user=alice)
    join_meeting(meeting_id=meeting.id, user=bob)
    append_message(
        meeting_id=meeting.id,
        sender_id=alice.id,
        username=alice.username,
        display_name=alice.display_name,
        body="hello",
    )
    login(api_client, "bob")
    history = api_client.get(f"/api/meetings/{meeting.id}/chat/")
    assert history.status_code == 200
    assert history.data[0]["body"] == "hello"
    assert history.data[0]["username"] == "alice"

    end_meeting(meeting=meeting, reason=Meeting.EndedReason.HOST_ENDED, actor=alice)
    assert list_messages(meeting_id=meeting.id) == []
    ended_history = api_client.get(f"/api/meetings/{meeting.id}/chat/")
    assert ended_history.data == []


@pytest.mark.django_db
def test_unauthorized_chat_history_rejected(api_client: APIClient, alice, bob):
    meeting = create_meeting(host=alice)
    login(api_client, "bob")
    response = api_client.get(f"/api/meetings/{meeting.id}/chat/")
    assert response.status_code == 403
