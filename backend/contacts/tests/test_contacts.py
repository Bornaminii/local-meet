import pytest
from rest_framework.test import APIClient

from conftest import login
from contacts.models import Contact, RecentInteraction
from meetings.services import create_meeting
from invitations.services import create_invitation


@pytest.mark.django_db
def test_search_excludes_self_and_shows_contact_status(api_client: APIClient, alice, bob):
    login(api_client, "alice")
    Contact.objects.create(owner=alice, contact=bob)
    response = api_client.get("/api/users/search/?q=bo")
    assert response.status_code == 200
    usernames = [item["username"] for item in response.data]
    assert "bob" in usernames
    assert "alice" not in usernames
    bob_result = next(item for item in response.data if item["username"] == "bob")
    assert bob_result["is_contact"] is True
    assert bob_result["display_name"] == "Bob"


@pytest.mark.django_db
def test_add_list_search_remove_contacts(api_client: APIClient, alice, bob):
    login(api_client, "alice")
    created = api_client.post("/api/contacts/", {"username": "bob"}, format="json")
    assert created.status_code == 201
    listed = api_client.get("/api/contacts/")
    assert listed.data[0]["user"]["username"] == "bob"
    searched = api_client.get("/api/contacts/search/?q=bo")
    assert len(searched.data) == 1
    deleted = api_client.delete(f"/api/contacts/{created.data['id']}/")
    assert deleted.status_code == 204
    assert api_client.get("/api/contacts/").data == []


@pytest.mark.django_db
def test_cannot_add_self_or_steal_others_contacts(api_client: APIClient, alice, bob, carol):
    login(api_client, "alice")
    self_add = api_client.post("/api/contacts/", {"username": "alice"}, format="json")
    assert self_add.status_code == 400
    contact = Contact.objects.create(owner=bob, contact=carol)
    login(api_client, "alice")
    stolen = api_client.delete(f"/api/contacts/{contact.id}/")
    assert stolen.status_code == 404


@pytest.mark.django_db
def test_recents_are_separate_from_contacts(api_client: APIClient, alice, bob, monkeypatch):
    monkeypatch.setattr("meetings.services.create_room", lambda room_name: None)
    login(api_client, "alice")
    meeting = create_meeting(host=alice)
    create_invitation(meeting_id=meeting.id, inviter=alice, username="bob")
    recents = api_client.get("/api/recents/")
    assert recents.status_code == 200
    assert recents.data[0]["user"]["username"] == "bob"
    assert api_client.get("/api/contacts/").data == []
    assert RecentInteraction.objects.filter(owner=alice, other_user=bob).exists()
    assert RecentInteraction.objects.filter(owner=bob, other_user=alice).exists()
