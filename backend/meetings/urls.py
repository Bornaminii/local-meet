from django.urls import path

from invitations.views import MeetingInvitationCreateView

from .views import (
    MeetingChatHistoryView,
    MeetingCreateView,
    MeetingDetailView,
    MeetingEndView,
    MeetingHeartbeatView,
    MeetingJoinView,
    MeetingLeaveView,
    MeetingMuteView,
    MeetingParticipantsView,
    MeetingRemoveView,
)

urlpatterns = [
    path("meetings/", MeetingCreateView.as_view(), name="meetings-create"),
    path("meetings/<uuid:meeting_id>/", MeetingDetailView.as_view(), name="meetings-detail"),
    path("meetings/<uuid:meeting_id>/join/", MeetingJoinView.as_view(), name="meetings-join"),
    path("meetings/<uuid:meeting_id>/leave/", MeetingLeaveView.as_view(), name="meetings-leave"),
    path("meetings/<uuid:meeting_id>/end/", MeetingEndView.as_view(), name="meetings-end"),
    path("meetings/<uuid:meeting_id>/heartbeat/", MeetingHeartbeatView.as_view(), name="meetings-heartbeat"),
    path("meetings/<uuid:meeting_id>/participants/", MeetingParticipantsView.as_view(), name="meetings-participants"),
    path(
        "meetings/<uuid:meeting_id>/participants/<uuid:user_id>/mute/",
        MeetingMuteView.as_view(),
        name="meetings-mute",
    ),
    path(
        "meetings/<uuid:meeting_id>/participants/<uuid:user_id>/remove/",
        MeetingRemoveView.as_view(),
        name="meetings-remove",
    ),
    path("meetings/<uuid:meeting_id>/chat/", MeetingChatHistoryView.as_view(), name="meetings-chat"),
    path(
        "meetings/<uuid:meeting_id>/invitations/",
        MeetingInvitationCreateView.as_view(),
        name="meetings-invitations",
    ),
]
