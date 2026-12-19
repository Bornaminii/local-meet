from django.urls import path

from .views import (
    IncomingInvitationListView,
    InvitationAcceptView,
    InvitationCancelView,
    InvitationDeclineView,
    OutgoingInvitationListView,
)

urlpatterns = [
    path("invitations/incoming/", IncomingInvitationListView.as_view(), name="invitations-incoming"),
    path("invitations/outgoing/", OutgoingInvitationListView.as_view(), name="invitations-outgoing"),
    path("invitations/<int:invitation_id>/accept/", InvitationAcceptView.as_view(), name="invitations-accept"),
    path("invitations/<int:invitation_id>/decline/", InvitationDeclineView.as_view(), name="invitations-decline"),
    path("invitations/<int:invitation_id>/cancel/", InvitationCancelView.as_view(), name="invitations-cancel"),
]
