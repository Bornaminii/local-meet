from rest_framework import status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .serializers import (
    AddContactSerializer,
    ContactSerializer,
    RecentInteractionSerializer,
    UserSearchResultSerializer,
)
from .services import add_contact, list_contacts, list_recents, remove_contact, search_users


class UserSearchView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "search"

    def get(self, request):
        query = request.query_params.get("q", "")
        results = search_users(actor=request.user, query=query)
        return Response(UserSearchResultSerializer(results, many=True).data)


class ContactListCreateView(APIView):
    def get(self, request):
        contacts = list_contacts(owner=request.user)
        return Response(ContactSerializer(contacts, many=True).data)

    def post(self, request):
        serializer = AddContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contact = add_contact(owner=request.user, username=serializer.validated_data["username"])
        return Response(ContactSerializer(contact).data, status=status.HTTP_201_CREATED)


class ContactSearchView(APIView):
    def get(self, request):
        contacts = list_contacts(owner=request.user, query=request.query_params.get("q", ""))
        return Response(ContactSerializer(contacts, many=True).data)


class ContactDetailView(APIView):
    def delete(self, request, contact_id: int):
        remove_contact(owner=request.user, contact_id=contact_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


class RecentListView(APIView):
    def get(self, request):
        recents = list_recents(owner=request.user)
        return Response(RecentInteractionSerializer(recents, many=True).data)
