# Deployment

## Local Compose

```bash
cp .env.example .env
docker compose up --build
```

Open `http://localhost`. Camera and microphone work on localhost without HTTPS.

## LAN access from another device

```bash
./scripts/prepare-lan.sh
docker compose up -d --force-recreate
```

The script writes the laptop LAN IP into `.env`, sets `LIVEKIT_NODE_IP`, and creates a local TLS certificate. Join URLs follow the host the browser used, so `http://localhost` and `https://<lan-ip>` both work.

Open `https://<lan-ip>` on the other device and accept the certificate warning. Browsers require HTTPS for camera and microphone on a LAN IP.

Allow these ports on the laptop firewall:

- `80/tcp` and `443/tcp` Nginx
- `7881/tcp` LiveKit ICE/TCP
- `7882/udp` LiveKit ICE/UDP mux

## Current local ports

- `80/tcp` and `443/tcp` Nginx
- `7881/tcp` LiveKit ICE/TCP
- `7882/udp` LiveKit ICE/UDP mux

Django talks to LiveKit at `http://livekit:7880` on the Compose network. Browsers use `/livekit` on the same host they opened for signaling and the published ICE ports for media.

## Future domain and HTTPS

1. Point DNS for the app hostname, and optionally a TURN hostname, at the server.
2. Terminate HTTPS at Nginx or another reverse proxy.
3. Set `PUBLIC_ORIGIN`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, `LIVEKIT_PUBLIC_URL=wss://...`, and secure cookie flags.
4. Keep LiveKit API secrets only on the backend.

## Future WebRTC connectivity

Docker networking is not WebRTC connectivity. A public deployment must:

- Advertise the server public IP with `LIVEKIT_NODE_IP` or `use_external_ip`.
- Open ICE ports on the host firewall.
- Prefer TURN for restrictive networks.

## Iran-oriented notes

Some networks restrict UDP or public STUN. Plan for:

- ICE/TCP fallback
- Embedded LiveKit TURN
- Later TURN/TLS on 443 with a real certificate
- Locally bundled frontend assets, with no CDN dependency

Do not treat a healthy Compose stack as proof that two remote browsers can exchange media.
