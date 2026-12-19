from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.conf import settings

from .store import append_message, list_messages


class MeetingConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get("user")
        if user is None or not user.is_authenticated:
            await self.close(code=4401)
            return
        self.meeting_id = self.scope["url_route"]["kwargs"]["meeting_id"]
        allowed = await self._can_access(user, self.meeting_id)
        if not allowed:
            await self.close(code=4403)
            return
        self.group_name = f"meeting_{self.meeting_id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        history = await database_sync_to_async(list_messages)(meeting_id=self.meeting_id)
        await self.send_json({"type": "chat.history", "messages": history})

    async def disconnect(self, code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        user = self.scope["user"]
        message_type = content.get("type")
        if message_type == "chat.send":
            body = str(content.get("body", "")).strip()
            if not body:
                await self.send_json({"type": "error", "detail": "Message cannot be empty."})
                return
            if len(body) > settings.CHAT_MAX_MESSAGE_LENGTH:
                await self.send_json({"type": "error", "detail": "Message is too long."})
                return
            allowed = await self._can_chat(user, self.meeting_id)
            if not allowed:
                await self.send_json({"type": "error", "detail": "Chat is unavailable."})
                return
            message = await database_sync_to_async(append_message)(
                meeting_id=self.meeting_id,
                sender_id=user.id,
                username=user.username,
                display_name=user.display_name,
                body=body,
            )
            await self.channel_layer.group_send(
                self.group_name,
                {"type": "chat.message", "message": message},
            )
        elif message_type == "meeting.heartbeat":
            await self._heartbeat(user, self.meeting_id)

    async def chat_message(self, event):
        await self.send_json({"type": "chat.message", "message": event["message"]})

    async def meeting_event(self, event):
        await self.send_json({"type": "meeting.event", "event": event["event"]})

    @database_sync_to_async
    def _can_access(self, user, meeting_id) -> bool:
        from meetings.services import get_meeting_or_404, user_can_access_meeting

        try:
            meeting = get_meeting_or_404(meeting_id)
        except Exception:
            return False
        return meeting.is_active and user_can_access_meeting(meeting, user)

    @database_sync_to_async
    def _can_chat(self, user, meeting_id) -> bool:
        from meetings.models import MeetingParticipant
        from meetings.services import get_meeting_or_404, user_can_access_meeting

        try:
            meeting = get_meeting_or_404(meeting_id)
        except Exception:
            return False
        if not meeting.is_active or not user_can_access_meeting(meeting, user):
            return False
        participant = MeetingParticipant.objects.filter(meeting=meeting, user=user).first()
        return bool(participant and participant.state == MeetingParticipant.State.JOINED)

    @database_sync_to_async
    def _heartbeat(self, user, meeting_id) -> None:
        from meetings.services import heartbeat

        heartbeat(meeting_id=meeting_id, user=user)
