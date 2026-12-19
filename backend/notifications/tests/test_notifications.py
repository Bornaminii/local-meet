from unittest.mock import patch

import pytest
from channels.testing import WebsocketCommunicator
from rest_framework.test import APIClient

from config.asgi import application
from conftest import login
from meetings.services import create_meeting
from notifications.models import Notification
from notifications.services import notify_user


@pytest.mark.django_db
def test_notification_history_and_read(api_client: APIClient, alice):
    notify_user(recipient=alice, notification_type="invitation.received", payload={"meeting_id": "x"})
    login(api_client, "alice")
    listed = api_client.get("/api/notifications/")
    assert listed.status_code == 200
    assert listed.data["unread_count"] == 1
    notification_id = listed.data["results"][0]["id"]
    read = api_client.post(f"/api/notifications/{notification_id}/read/")
    assert read.status_code == 200
    assert api_client.get("/api/notifications/").data["unread_count"] == 0


@pytest.mark.django_db
def test_cannot_read_others_notification(api_client: APIClient, alice, bob):
    notification = notify_user(recipient=alice, notification_type="invitation.received", payload={})
    login(api_client, "bob")
    response = api_client.post(f"/api/notifications/{notification.id}/read/")
    assert response.status_code == 404


@pytest.mark.django_db(transaction=True)
@pytest.mark.asyncio
async def test_notification_websocket_requires_auth():
    communicator = WebsocketCommunicator(application, "/ws/notifications/")
    connected, _ = await communicator.connect()
    assert connected is False
    await communicator.disconnect()


@pytest.mark.django_db
def test_invitation_creates_notification(alice, bob):
    with patch("meetings.services.create_room"):
        meeting = create_meeting(host=alice)
    from invitations.services import create_invitation

    create_invitation(meeting_id=meeting.id, inviter=alice, username="bob")
    assert Notification.objects.filter(recipient=bob, type="invitation.received").count() == 1
