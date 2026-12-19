import logging

from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from meetings.services import handle_livekit_participant_joined, handle_livekit_participant_left

from .services import verify_webhook

logger = logging.getLogger(__name__)


@csrf_exempt
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def webhook(request):
    auth_header = request.headers.get("Authorization", "")
    try:
        event = verify_webhook(request.body, auth_header)
    except Exception:
        logger.warning("Rejected LiveKit webhook with invalid signature")
        return Response({"detail": "Invalid webhook."}, status=401)

    event_name = getattr(event, "event", "")
    room = getattr(event, "room", None)
    participant = getattr(event, "participant", None)
    room_name = getattr(room, "name", None) if room else None
    identity = getattr(participant, "identity", None) if participant else None

    if event_name == "participant_joined" and room_name and identity:
        handle_livekit_participant_joined(room_name=room_name, identity=identity)
    elif event_name == "participant_left" and room_name and identity:
        handle_livekit_participant_left(room_name=room_name, identity=identity)

    return Response({"ok": True})
