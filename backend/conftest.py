import pytest
from rest_framework.test import APIClient

from accounts.models import User


@pytest.fixture(autouse=True)
def _test_settings(settings):
    settings.AXES_ENABLED = False
    settings.CELERY_TASK_ALWAYS_EAGER = True
    settings.REST_FRAMEWORK = {
        **settings.REST_FRAMEWORK,
        "DEFAULT_THROTTLE_CLASSES": [],
        "DEFAULT_THROTTLE_RATES": {
            "anon": "1000/min",
            "user": "1000/min",
            "auth": "1000/min",
            "search": "1000/min",
            "invite": "1000/min",
            "token": "1000/min",
        },
    }
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
    settings.LIVEKIT_API_KEY = "testkey"
    settings.LIVEKIT_API_SECRET = "testsecrettestsecrettestsecrettest"
    settings.HOST_RECONNECT_TIMEOUT_SECONDS = 60
    settings.INVITATION_TTL_SECONDS = 300


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user_factory(db):
    def create_user(username: str, password: str = "Password123!", display_name: str | None = None):
        return User.objects.create_user(
            username=username,
            password=password,
            display_name=display_name or username,
        )

    return create_user


@pytest.fixture
def alice(user_factory):
    return user_factory("alice", display_name="Alice")


@pytest.fixture
def bob(user_factory):
    return user_factory("bob", display_name="Bob")


@pytest.fixture
def carol(user_factory):
    return user_factory("carol", display_name="Carol")


def login(client: APIClient, username: str, password: str = "Password123!"):
    response = client.post("/api/auth/login/", {"username": username, "password": password}, format="json")
    assert response.status_code == 200, response.data
    return response
