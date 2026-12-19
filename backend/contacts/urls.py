from django.urls import path

from .views import (
    ContactDetailView,
    ContactListCreateView,
    ContactSearchView,
    RecentListView,
    UserSearchView,
)

urlpatterns = [
    path("users/search/", UserSearchView.as_view(), name="users-search"),
    path("contacts/", ContactListCreateView.as_view(), name="contacts-list"),
    path("contacts/search/", ContactSearchView.as_view(), name="contacts-search"),
    path("contacts/<int:contact_id>/", ContactDetailView.as_view(), name="contacts-detail"),
    path("recents/", RecentListView.as_view(), name="recents-list"),
]
