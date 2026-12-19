# Database design

## User

Custom user model with UUID primary key, unique case-insensitive username, display name, password hash, and timestamps. No avatar fields.

## Contact

Unidirectional `(owner, contact)` pair. Self-contacts are rejected.

## RecentInteraction

`(owner, other_user)` with last meeting, last activity, and timestamp. Independent of contacts.

## Meeting

UUID id, host, LiveKit room name, status, capacity, host connection state, disconnect timestamp, and end metadata.

## MeetingParticipant

Unique `(meeting, user)` with role and state: invited, joined, left, removed.

## Invitation

Meeting invitation with statuses: pending, accepted, declined, cancelled, expired.

## Notification

Recipient, type, JSON payload, read timestamp, created timestamp.

## Chat

Chat messages are not stored in PostgreSQL. Active meeting messages live in Redis under `meeting:{id}:chat` with a TTL and are deleted when the meeting ends.
