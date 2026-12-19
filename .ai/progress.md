# Progress

## Current status

Local Meet is implemented and running on local Docker Compose.

## Completed

- Django, React, Nginx, Postgres, Redis, LiveKit, Celery worker/beat, and env example.
- Named bind volumes for `./backend`, `./frontend`, `./infra/nginx`, and `./infra/livekit`.
- Username/password sessions, profiles, user search, contacts, and recents.
- Instant meetings, invitations, capacity limit of 6, and host reconnect grace period.
- In-app and browser notifications, bilingual English/Persian RTL UI.
- LiveKit tokens, webhooks, camera/microphone, host mute/remove/end.
- Temporary Redis chat that is deleted when the meeting ends.
- Backend pytest (30) and frontend Vitest (2).
- LAN sharing via `./scripts/prepare-lan.sh`, HTTPS on 443, and request-based LiveKit URLs.

## Verified locally

- Register, login, logout, settings profile update, and language/RTL switch.
- Contact add, invite, accept, join, chat, host end, and chat cleanup.
- LiveKit media connected over UDP mux on localhost.
- LAN health, login, and join URL `wss://172.21.20.47/livekit` over HTTPS.

## Notes

- First runtime target is local Docker Compose.
- LiveKit secrets stay on the backend.
- LAN HTTPS uses a local certificate. A public domain and TURN are documented for a later deployment.
