# Development guide

## Start the stack

```bash
cp .env.example .env
docker compose up --build
```

## Backend tests

```bash
docker compose exec backend pytest
```

If the backend container is not running:

```bash
docker compose run --rm --no-deps backend pytest
```

SQLite is used when `POSTGRES_HOST` is unset. Tests disable django-axes and mock LiveKit room APIs.

## Frontend tests

```bash
docker compose exec frontend npm test
```

The Compose `volumes` section defines named bind volumes for the host codebase: `backend_code` (`./backend`), `frontend_code` (`./frontend`), `nginx_config` (`./infra/nginx`), `nginx_certs` (`./infra/nginx/certs`), and `livekit_config` (`./infra/livekit`). Named volumes also keep Postgres, Redis, and frontend `node_modules`.

## LAN sharing

```bash
./scripts/prepare-lan.sh
docker compose up -d --force-recreate
```

Then open `https://<lan-ip>` from the other device.

## Useful URLs

- App: `http://localhost`
- LAN app: `https://<lan-ip>`
- Health: `http://localhost/api/health/`
- Django admin: `http://localhost/admin/`

## Creating users

Use the public registration page. Usernames are stored lowercase and must be unique.
