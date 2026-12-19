from rest_framework import status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .serializers import CreateInvitationSerializer
from .services import (
    accept_invitation,
    cancel_invitation,
    create_invitation,
    decline_invitation,
    list_incoming,
    list_outgoing,
    serialize_invitation,
)


class MeetingInvitationCreateView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "invite"

    def post(self, request, meeting_id):
        serializer = CreateInvitationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        invitation = create_invitation(
            meeting_id=meeting_id,
            inviter=request.user,
            username=serializer.validated_data["username"],
        )
        return Response(serialize_invitation(invitation), status=status.HTTP_201_CREATED)


class IncomingInvitationListView(APIView):
    def get(self, request):
        invitations = list_incoming(user=request.user)
        return Response([serialize_invitation(item) for item in invitations])


class OutgoingInvitationListView(APIView):
    def get(self, request):
        invitations = list_outgoing(user=request.user)
        return Response([serialize_invitation(item) for item in invitations])


class InvitationAcceptView(APIView):
    def post(self, request, invitation_id: int):
        invitation = accept_invitation(invitation_id=invitation_id, user=request.user)
        return Response(serialize_invitation(invitation))


class InvitationDeclineView(APIView):
    def post(self, request, invitation_id: int):
        invitation = decline_invitation(invitation_id=invitation_id, user=request.user)
        return Response(serialize_invitation(invitation))


class InvitationCancelView(APIView):
    def post(self, request, invitation_id: int):
        invitation = cancel_invitation(invitation_id=invitation_id, user=request.user)
        return Response(serialize_invitation(invitation))
