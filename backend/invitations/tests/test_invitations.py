from datetime import timedelta
from unittest.mock import patch

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from conftest import login
from invitations.models import Invitation
from invitations.services import expire_pending_invitations
from meetings.services import create_meeting
from notifications.models import Notification


@pytest.fixture(autouse=True)
def _mock_livekit():
    with patch("meetings.services.create_room"), patch("meetings.services.delete_room"):
        yield


@pytest.mark.django_db
def test_invitation_lifecycle(api_client: APIClient, alice, bob):
    meeting = create_meeting(host=alice)
    login(api_client, "alice")
    created = api_client.post(
        f"/api/meetings/{meeting.id}/invitations/",
        {"username": "bob"},
        format="json",
    )
    assert created.status_code == 201
    invitation_id = created.data["id"]
    assert Notification.objects.filter(recipient=bob, type="invitation.received").exists()

    self_invite = api_client.post(
        f"/api/meetings/{meeting.id}/invitations/",
        {"username": "alice"},
        format="json",
    )
    assert self_invite.status_code == 400

    login(api_client, "bob")
    incoming = api_client.get("/api/invitations/incoming/")
    assert incoming.data[0]["status"] == "pending"
    accepted = api_client.post(f"/api/invitations/{invitation_id}/accept/")
    assert accepted.status_code == 200
    assert accepted.data["status"] == "accepted"


@pytest.mark.django_db
def test_decline_cancel_and_idor(api_client: APIClient, alice, bob, carol):
    meeting = create_meeting(host=alice)
    login(api_client, "alice")
    invitation = api_client.post(
        f"/api/meetings/{meeting.id}/invitations/",
        {"username": "bob"},
        format="json",
    ).data

    login(api_client, "carol")
    assert api_client.post(f"/api/invitations/{invitation['id']}/accept/").status_code == 403

    login(api_client, "bob")
    declined = api_client.post(f"/api/invitations/{invitation['id']}/decline/")
    assert declined.data["status"] == "declined"

    login(api_client, "alice")
    second = api_client.post(
        f"/api/meetings/{meeting.id}/invitations/",
        {"username": "bob"},
        format="json",
    ).data
    cancelled = api_client.post(f"/api/invitations/{second['id']}/cancel/")
    assert cancelled.data["status"] == "cancelled"


@pytest.mark.django_db
def test_invitation_expiry(alice, bob):
    meeting = create_meeting(host=alice)
    invitation = Invitation.objects.create(
        meeting=meeting,
        inviter=alice,
        invitee=bob,
        expires_at=timezone.now() - timedelta(seconds=1),
    )
    expired = expire_pending_invitations()
    assert expired == 1
    invitation.refresh_from_db()
    assert invitation.status == Invitation.Status.EXPIRED
