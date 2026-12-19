from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from chat.store import list_messages
from livekit_integration.services import browser_livekit_url

from .models import Meeting
from .services import (
    create_meeting,
    end_meeting,
    get_meeting_or_404,
    heartbeat,
    join_meeting,
    leave_meeting,
    mute_participant,
    remove_participant,
    serialize_meeting,
    user_can_access_meeting,
)


class MeetingCreateView(APIView):
    def post(self, request):
        meeting = create_meeting(host=request.user)
        return Response(serialize_meeting(meeting, actor=request.user), status=status.HTTP_201_CREATED)


class MeetingDetailView(APIView):
    def get(self, request, meeting_id):
        meeting = get_meeting_or_404(meeting_id)
        if not user_can_access_meeting(meeting, request.user) and meeting.host_id != request.user.id:
            raise PermissionDenied("You are not authorized to view this meeting.")
        return Response(serialize_meeting(meeting, actor=request.user))


class MeetingJoinView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "token"

    def post(self, request, meeting_id):
        payload = join_meeting(meeting_id=meeting_id, user=request.user)
        payload["livekit_url"] = browser_livekit_url(request)
        return Response(payload)


class MeetingLeaveView(APIView):
    def post(self, request, meeting_id):
        meeting = leave_meeting(meeting_id=meeting_id, user=request.user)
        return Response(serialize_meeting(meeting, actor=request.user))


class MeetingEndView(APIView):
    def post(self, request, meeting_id):
        meeting = get_meeting_or_404(meeting_id)
        meeting = end_meeting(meeting=meeting, reason=Meeting.EndedReason.HOST_ENDED, actor=request.user)
        return Response(serialize_meeting(meeting, actor=request.user))


class MeetingParticipantsView(APIView):
    def get(self, request, meeting_id):
        meeting = get_meeting_or_404(meeting_id)
        if not user_can_access_meeting(meeting, request.user):
            raise PermissionDenied("You are not authorized to view this meeting.")
        return Response(serialize_meeting(meeting, actor=request.user)["participants"])


class MeetingMuteView(APIView):
    def post(self, request, meeting_id, user_id):
        mute_participant(meeting_id=meeting_id, actor=request.user, target_user_id=user_id)
        return Response({"detail": "Participant muted."})


class MeetingRemoveView(APIView):
    def post(self, request, meeting_id, user_id):
        remove_participant(meeting_id=meeting_id, actor=request.user, target_user_id=user_id)
        return Response({"detail": "Participant removed."})


class MeetingHeartbeatView(APIView):
    def post(self, request, meeting_id):
        return Response(heartbeat(meeting_id=meeting_id, user=request.user))


class MeetingChatHistoryView(APIView):
    def get(self, request, meeting_id):
        meeting = get_meeting_or_404(meeting_id)
        if not meeting.is_active:
            return Response([])
        if not user_can_access_meeting(meeting, request.user):
            raise PermissionDenied("You are not authorized to view this meeting.")
        return Response(list_messages(meeting_id=meeting.id))
