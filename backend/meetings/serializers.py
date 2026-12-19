from rest_framework import serializers


class MeetingCreateResponseSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    status = serializers.CharField()
