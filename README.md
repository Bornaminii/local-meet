# Local Meet

Self-hosted video conferencing inspired by Google Meet.

## Server deploy

```bash
cp .env.production.example .env
# set domain, secrets, LIVEKIT_NODE_IP
docker compose up -d --build
```

Merge `infra/haproxy/backends.snippet` into your server HAProxy (`infra/haproxy/README.md`). Compose does not install or run HAProxy.

## Local development

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Optional laptop-only proxy: `infra/haproxy/haproxy.local.example.cfg`.

LAN HTTPS from another device:

```bash
./scripts/prepare-lan.sh
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --force-recreate
```

See `docs/deployment.md` for ports, firewall, and environment variables.