from unittest.mock import patch

import jwt
import pytest
from livekit.api.twirp_client import ServerError
from rest_framework.exceptions import ValidationError

from livekit_integration.services import browser_livekit_url, issue_join_token, mute_participant_audio


@pytest.mark.django_db
def test_host_token_has_admin_grant(settings, alice):
    token = issue_join_token(
        identity=str(alice.id),
        room_name="room-1",
        is_host=True,
        display_name=alice.display_name,
    )
    decoded = jwt.decode(token, settings.LIVEKIT_API_SECRET, algorithms=["HS256"])
    assert decoded["video"]["roomAdmin"] is True
    assert decoded["video"]["room"] == "room-1"
    assert "testsecret" in settings.LIVEKIT_API_SECRET or settings.LIVEKIT_API_SECRET


@pytest.mark.django_db
def test_participant_token_cannot_admin(settings, bob):
    token = issue_join_token(
        identity=str(bob.id),
        room_name="room-1",
        is_host=False,
        display_name=bob.display_name,
    )
    decoded = jwt.decode(token, settings.LIVEKIT_API_SECRET, algorithms=["HS256"])
    assert decoded["video"].get("roomAdmin") in {False, None}
    assert decoded["sub"] == str(bob.id)


@pytest.mark.django_db
def test_mute_missing_livekit_participant_is_validation_error():
    error = ServerError("not_found", "participant does not exist", status=404)

    def raise_not_found(_fn):
        def _inner():
            raise error

        return _inner

    with patch("livekit_integration.services.async_to_sync", side_effect=raise_not_found):
        with pytest.raises(ValidationError, match="not connected"):
            mute_participant_audio(room_name="room-1", identity="user-1")


def test_browser_livekit_url_follows_request_host():
    from django.test import RequestFactory

    request = RequestFactory().get("/api/meetings/", HTTP_HOST="172.21.20.47")
    assert browser_livekit_url(request) == "ws://172.21.20.47/livekit"

    secure = RequestFactory().get("/api/meetings/", HTTP_HOST="172.21.20.47", secure=True)
    assert browser_livekit_url(secure) == "wss://172.21.20.47/livekit"
