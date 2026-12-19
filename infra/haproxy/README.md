# HAProxy integration

Compose does **not** run HAProxy. On a server with existing HAProxy vhosts, merge the routes from `backends.snippet` into your config.

## Published ports (same host as HAProxy)

| Traffic | HAProxy path | Upstream (loopback) |
| --- | --- | --- |
| Django REST, admin, Channels | `/api/`, `/admin/`, `/ws/` | `127.0.0.1:8003` |
| LiveKit signaling (WebSocket) | `/livekit/` (strip prefix when forwarding) | `127.0.0.1:7883` |
| SPA (production Compose) | `/` (default backend for your vhost) | `127.0.0.1:8083` |
| SPA (dev Compose + `docker-compose.dev.yml`) | `/` | `127.0.0.1:5176` |

## Firewall (host)

Open on the machine that runs LiveKit containers:

- `7884/tcp` — ICE/TCP
- `7885/udp` — ICE/UDP mux

HTTP/HTTPS are whatever your existing HAProxy already binds.

## Headers

Backends expect `X-Forwarded-Proto` so Django treats TLS correctly (`SECURE_PROXY_SSL_HEADER` is enabled). Forward `Host`, `Cookie`, and WebSocket upgrade headers like any other app behind HAProxy.

## LiveKit path rewrite

Clients use `wss://your-domain/livekit`. HAProxy must forward to LiveKit HTTP port with the `/livekit` prefix removed (see `http-request set-path` in the snippet).

## Local all-in-one example

`haproxy.local.example.cfg` is optional reference if this machine has no other HAProxy sites. Do not deploy that file verbatim on a shared edge host.