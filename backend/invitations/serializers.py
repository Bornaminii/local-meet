from rest_framework import serializers


class CreateInvitationSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=32)
