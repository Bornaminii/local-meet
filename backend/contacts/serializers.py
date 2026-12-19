from rest_framework import serializers

from accounts.serializers import UserPublicSerializer

from .models import Contact, RecentInteraction


class UserSearchResultSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    username = serializers.CharField()
    display_name = serializers.CharField()
    is_contact = serializers.BooleanField()


class ContactSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(source="contact", read_only=True)

    class Meta:
        model = Contact
        fields = ("id", "user", "created_at")
        read_only_fields = fields


class AddContactSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=32)


class RecentInteractionSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(source="other_user", read_only=True)
    last_meeting_id = serializers.UUIDField(allow_null=True)
    last_meeting_status = serializers.SerializerMethodField()

    class Meta:
        model = RecentInteraction
        fields = (
            "id",
            "user",
            "last_meeting_id",
            "last_meeting_status",
            "last_activity",
            "last_interacted_at",
        )

    def get_last_meeting_status(self, obj: RecentInteraction) -> str | None:
        if obj.last_meeting is None:
            return None
        return obj.last_meeting.status
