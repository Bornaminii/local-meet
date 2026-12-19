# API documentation

All authenticated endpoints use the Django session cookie and CSRF header.

## Auth

- `GET /api/auth/csrf/`
- `POST /api/auth/register/`
- `POST /api/auth/login/`
- `POST /api/auth/logout/`
- `GET|PATCH /api/auth/me/`
- `POST /api/auth/password/`

## Users, contacts, recents

- `GET /api/users/search/?q=`
- `GET|POST /api/contacts/`
- `GET /api/contacts/search/?q=`
- `DELETE /api/contacts/{id}/`
- `GET /api/recents/`

## Meetings

- `POST /api/meetings/`
- `GET /api/meetings/{id}/`
- `POST /api/meetings/{id}/join/` returns `livekit_url` and `token`
- `POST /api/meetings/{id}/leave/`
- `POST /api/meetings/{id}/end/`
- `POST /api/meetings/{id}/heartbeat/`
- `GET /api/meetings/{id}/participants/`
- `POST /api/meetings/{id}/participants/{user_id}/mute/`
- `POST /api/meetings/{id}/participants/{user_id}/remove/`
- `GET /api/meetings/{id}/chat/`
- `POST /api/meetings/{id}/invitations/`

## Invitations and notifications

- `GET /api/invitations/incoming/`
- `GET /api/invitations/outgoing/`
- `POST /api/invitations/{id}/accept|decline|cancel/`
- `GET /api/notifications/`
- `POST /api/notifications/{id}/read/`
- `POST /api/notifications/read-all/`

## WebSockets

- `/ws/notifications/`
- `/ws/meetings/{id}/`

## LiveKit webhook

- `POST /api/livekit/webhook/` verifies the LiveKit signature before updating meeting state.
