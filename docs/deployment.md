# Deployment

## Server (production)

On the host where Docker runs:

```bash
git pull
cp .env.production.example .env
# edit .env: domain, secrets, LIVEKIT_NODE_IP (public IPv4 of this server)

docker compose up -d --build
./scripts/check-stack.sh
```

### Hot reload on `git pull` (recommended for UI work)

Use the dev overlay so the SPA is **Vite on port 5176** with the repo bind-mounted. After each pull, refreshed containers and dependency sync run automatically; Vite pushes HMR to the browser without a full image rebuild.

```bash
./scripts/server-dev-up.sh
./scripts/install-git-pull-hook.sh   # optional: refresh after every git pull
```

Point HAProxy `localmeet_frontend` at **`127.0.0.1:5176`** (not `8083`). See `infra/haproxy/backends.snippet`.

Manual refresh without pulling:

```bash
./scripts/deploy-refresh.sh
```

Pull and refresh in one step:

```bash
./scripts/deploy-pull.sh
```

Static nginx build (no HMR): `LOCAL_MEET_DEPLOY_MODE=prod ./scripts/deploy-pull.sh`

Wire **your existing HAProxy** using `infra/haproxy/backends.snippet` and `infra/haproxy/README.md`. Compose only listens on loopback for app traffic (`8003`, `8083`, `7883`); ICE uses `7884/tcp` and `7885/udp` on the host.

Checklist:

1. `DJANGO_ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, and `PUBLIC_ORIGIN` match the public URL users open.
2. `LIVEKIT_NODE_IP` is the address browsers must use for WebRTC (usually the server public IP).
3. TLS terminates in HAProxy; set `DJANGO_*_COOKIE_SECURE=true` when the site is HTTPS-only.
4. Open firewall for LiveKit ICE ports on this host.

Join URLs use the request host when possible, so `LIVEKIT_PUBLIC_URL` is mainly a fallback when no request is available.

## Local development

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Use `infra/haproxy/haproxy.local.example.cfg` only if this machine has no other HAProxy sites. Point the SPA backend at `127.0.0.1:5176` instead of `8083`.

Open `http://localhost` (via HAProxy). Camera and microphone work on localhost without HTTPS.

## LAN access from another device

```bash
./scripts/prepare-lan.sh
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --force-recreate
```

The script writes the laptop LAN IP into `.env`, sets `LIVEKIT_NODE_IP`, and creates TLS material under `infra/haproxy/certs/`. Merge routes into your HAProxy or use `haproxy.local.example.cfg` on a dedicated laptop.

## Published ports

| Role | Loopback / host | Notes |
| --- | --- | --- |
| Django | `127.0.0.1:8003` | `/api/`, `/admin/`, `/ws/` |
| SPA (production) | `127.0.0.1:8083` | built static assets |
| SPA (dev) | `127.0.0.1:5176` | Vite |
| LiveKit signaling | `127.0.0.1:7883` | path `/livekit/` |
| LiveKit ICE/TCP | `7884` | firewall |
| LiveKit ICE/UDP | `7885` | firewall |
| PostgreSQL | internal `5435` | not published |
| Redis | internal `6382` | not published |

HTTP/HTTPS are whatever your HAProxy already uses.

## Future WebRTC connectivity

Docker networking is not WebRTC connectivity. A public deployment must:

- Advertise the server public IP with `LIVEKIT_NODE_IP` or LiveKit `use_external_ip`.
- Open ICE ports on the host firewall.
- Plan TURN for restrictive networks.

## Iran-oriented notes

Some networks restrict UDP or public STUN. Plan for ICE/TCP fallback, embedded TURN, and locally bundled frontend assets without CDN dependency.

Do not treat a healthy Compose stack as proof that two remote browsers can exchange media.