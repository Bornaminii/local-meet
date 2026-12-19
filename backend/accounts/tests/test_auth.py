import pytest
from django.contrib.auth.hashers import identify_hasher
from rest_framework.test import APIClient

from accounts.models import User
from conftest import login


@pytest.mark.django_db
def test_register_login_logout_and_profile(api_client: APIClient):
    response = api_client.post(
        "/api/auth/register/",
        {
            "username": "Alice_1",
            "display_name": "Alice",
            "password": "Password123!",
            "password_confirm": "Password123!",
        },
        format="json",
    )
    assert response.status_code == 201
    assert response.data["username"] == "alice_1"

    me = api_client.get("/api/auth/me/")
    assert me.status_code == 200
    assert me.data["display_name"] == "Alice"

    logout = api_client.post("/api/auth/logout/")
    assert logout.status_code == 204
    assert api_client.get("/api/auth/me/").status_code in {401, 403}

    login(api_client, "alice_1")
    patch = api_client.patch("/api/auth/me/", {"display_name": "Alice A"}, format="json")
    assert patch.status_code == 200
    assert patch.data["display_name"] == "Alice A"


@pytest.mark.django_db
def test_duplicate_username_rejected(api_client: APIClient, alice):
    response = api_client.post(
        "/api/auth/register/",
        {
            "username": "ALICE",
            "password": "Password123!",
            "password_confirm": "Password123!",
        },
        format="json",
    )
    assert response.status_code == 400


@pytest.mark.django_db
def test_password_is_hashed(alice):
    user = User.objects.get(username="alice")
    assert user.password != "Password123!"
    assert user.check_password("Password123!")


@pytest.mark.django_db
def test_password_change(api_client: APIClient, alice):
    login(api_client, "alice")
    response = api_client.post(
        "/api/auth/password/",
        {
            "current_password": "Password123!",
            "new_password": "NewPassword123!",
            "new_password_confirm": "NewPassword123!",
        },
        format="json",
    )
    assert response.status_code == 200
    api_client.post("/api/auth/logout/")
    bad = api_client.post("/api/auth/login/", {"username": "alice", "password": "Password123!"}, format="json")
    assert bad.status_code in {401, 403}
    login(api_client, "alice", "NewPassword123!")


@pytest.mark.django_db
def test_unauthenticated_me_rejected(api_client: APIClient):
    assert api_client.get("/api/auth/me/").status_code in {401, 403}


@pytest.mark.django_db
def test_invalid_login(api_client: APIClient, alice):
    response = api_client.post(
        "/api/auth/login/",
        {"username": "alice", "password": "wrong-password"},
        format="json",
    )
    assert response.status_code in {401, 403}
