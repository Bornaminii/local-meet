from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer
from .services import mark_all_read, mark_read


class NotificationListView(APIView):
    def get(self, request):
        notifications = Notification.objects.filter(recipient=request.user)[:100]
        unread = Notification.objects.filter(recipient=request.user, read_at__isnull=True).count()
        return Response(
            {
                "unread_count": unread,
                "results": NotificationSerializer(notifications, many=True).data,
            }
        )


class NotificationReadView(APIView):
    def post(self, request, notification_id: int):
        try:
            notification = mark_read(recipient=request.user, notification_id=notification_id)
        except Notification.DoesNotExist as exc:
            raise NotFound("Notification not found.") from exc
        return Response(NotificationSerializer(notification).data)


class NotificationReadAllView(APIView):
    def post(self, request):
        updated = mark_all_read(recipient=request.user)
        return Response({"updated": updated})
