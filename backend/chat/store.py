from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

from django.conf import settings

_memory_store: dict[str, list[dict]] = {}


def _key(meeting_id) -> str:
    return f"meeting:{meeting_id}:chat"


def _redis():
    if not settings.REDIS_URL:
        return None
    import redis

    return redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)


def append_message(*, meeting_id, sender_id, username: str, display_name: str, body: str) -> dict:
    message = {
        "id": str(uuid.uuid4()),
        "sender_id": str(sender_id),
        "username": username,
        "display_name": display_name,
        "body": body,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    client = _redis()
    key = _key(meeting_id)
    if client is None:
        _memory_store.setdefault(key, []).append(message)
        return message
    pipe = client.pipeline()
    pipe.rpush(key, json.dumps(message))
    pipe.expire(key, settings.CHAT_TTL_SECONDS)
    pipe.execute()
    return message


def list_messages(*, meeting_id) -> list[dict]:
    client = _redis()
    key = _key(meeting_id)
    if client is None:
        return list(_memory_store.get(key, []))
    raw_messages = client.lrange(key, 0, -1)
    return [json.loads(item) for item in raw_messages]


def delete_messages(*, meeting_id) -> None:
    client = _redis()
    key = _key(meeting_id)
    if client is None:
        _memory_store.pop(key, None)
        return
    client.delete(key)


def reset_memory_store() -> None:
    _memory_store.clear()
