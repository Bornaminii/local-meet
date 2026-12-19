from __future__ import annotations

import logging
from datetime import timedelta

from asgiref.sync import async_to_sync
from django.conf import settings
from livekit import api
from livekit.api.twirp_client import ServerError
from rest_framework.exceptions import ValidationError

logger = logging.getLogger(__name__)


def _api_client() -> api.LiveKitAPI:
    return api.LiveKitAPI(
        settings.LIVEKIT_URL,
        settings.LIVEKIT_API_KEY,
        settings.LIVEKIT_API_SECRET,
    )


def create_room(room_name: str) -> None:
    async def _create():
        client = _api_client()
        try:
            await client.room.create_room(
                api.CreateRoomRequest(
                    name=room_name,
                    max_participants=settings.MEETING_MAX_PARTICIPANTS,
                    empty_timeout=settings.HOST_RECONNECT_TIMEOUT_SECONDS + 30,
                )
            )
        finally:
            await client.aclose()

    try:
        async_to_sync(_create)()
    except Exception:
        logger.exception("Failed to create LiveKit room %s", room_name)
        raise


def delete_room(room_name: str) -> None:
    async def _delete():
        client = _api_client()
        try:
            await client.room.delete_room(api.DeleteRoomRequest(room=room_name))
        finally:
            await client.aclose()

    try:
        async_to_sync(_delete)()
    except Exception:
        logger.exception("Failed to delete LiveKit room %s", room_name)


def browser_livekit_url(request=None) -> str:
    if request is None:
        return settings.LIVEKIT_PUBLIC_URL
    scheme = "wss" if request.is_secure() else "ws"
    return f"{scheme}://{request.get_host()}/livekit"


def issue_join_token(*, identity: str, room_name: str, is_host: bool, display_name: str) -> str:
    token = (
        api.AccessToken(settings.LIVEKIT_API_KEY, settings.LIVEKIT_API_SECRET)
        .with_identity(identity)
        .with_name(display_name)
        .with_ttl(timedelta(seconds=settings.LIVEKIT_TOKEN_TTL_SECONDS))
        .with_grants(
            api.VideoGrants(
                room_join=True,
                room=room_name,
                room_admin=is_host,
                can_publish=True,
                can_subscribe=True,
                can_publish_data=True,
                can_publish_sources=["camera", "microphone", "screen_share", "screen_share_audio"],
            )
        )
    )
    return token.to_jwt()


def mute_participant_audio(*, room_name: str, identity: str) -> None:
    async def _mute():
        client = _api_client()
        try:
            participant = await client.room.get_participant(
                api.RoomParticipantIdentity(room=room_name, identity=identity)
            )
            for track in participant.tracks:
                if track.source == api.TrackSource.MICROPHONE and not track.muted:
                    await client.room.mute_published_track(
                        api.MuteRoomTrackRequest(
                            room=room_name,
                            identity=identity,
                            track_sid=track.sid,
                            muted=True,
                        )
                    )
        finally:
            await client.aclose()

    try:
        async_to_sync(_mute)()
    except ServerError as exc:
        if getattr(exc, "code", "") == "not_found" or getattr(exc, "status", None) == 404:
            raise ValidationError("Participant is not connected to the meeting.") from exc
        raise


def remove_participant(*, room_name: str, identity: str) -> None:
    async def _remove():
        client = _api_client()
        try:
            await client.room.remove_participant(
                api.RoomParticipantIdentity(room=room_name, identity=identity)
            )
        finally:
            await client.aclose()

    try:
        async_to_sync(_remove)()
    except Exception:
        logger.exception("Failed to remove LiveKit participant %s from %s", identity, room_name)


def verify_webhook(body: bytes, auth_header: str):
    receiver = api.WebhookReceiver(
        api.TokenVerifier(settings.LIVEKIT_API_KEY, settings.LIVEKIT_API_SECRET)
    )
    return receiver.receive(body.decode("utf-8"), auth_header)
