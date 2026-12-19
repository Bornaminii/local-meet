# Architecture

Local Meet is a self-hosted video conferencing platform. Nginx is the single browser entrypoint. Django owns identity, meetings, invitations, contacts, notifications, and temporary chat. LiveKit owns realtime audio and video.

## Runtime components

- **Nginx** proxies the SPA and `/api`, `/ws`, and `/livekit`.
- Application code is bind-mounted into the backend, worker, beat, frontend, Nginx, and LiveKit containers so the host codebase is the source of truth.
- **React frontend** provides authentication, dashboard, and meeting UI.
- **Django + DRF + Channels** expose REST and WebSocket APIs.
- **Celery worker/beat** expire invitations and enforce host reconnect timeouts.
- **PostgreSQL** stores durable application state.
- **Redis** backs Channels, Celery, cache/throttling, and temporary meeting chat.
- **LiveKit Server** hosts WebRTC rooms.

## Trust boundaries

The browser never receives the LiveKit API secret. Join tokens are issued only after Django authorizes the user for an active meeting. Host actions are checked in Django and then applied through LiveKit Room Service.

## Docker networking vs WebRTC

Compose DNS such as `livekit:7880` is used only for backend-to-LiveKit API calls. Browser media must reach LiveKit on host-published ICE ports. Local Compose advertises `LIVEKIT_NODE_IP` and uses UDP mux (`7882`) plus ICE/TCP (`7881`). Join responses point the browser at `/livekit` on the same host and scheme that served the page.

## Realtime paths

- Notifications: `/ws/notifications/`
- Meeting presence and chat: `/ws/meetings/{id}/`
- Media signaling: `/livekit/`
- Media transport: UDP `7882` or TCP `7881`
