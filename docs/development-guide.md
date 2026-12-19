# Development guide

## Start the stack

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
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

`docker-compose.dev.yml` bind-mounts `./backend` and `./frontend` for hot reload. Production `docker-compose.yml` builds images without source mounts. HAProxy integration snippets are in `./infra/haproxy/`.

## LAN sharing

```bash
./scripts/prepare-lan.sh
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --force-recreate
```

Then open `https://<lan-ip>` from the other device.

## Useful URLs

- App: `http://localhost`
- LAN app: `https://<lan-ip>`
- Health: `http://localhost/api/health/`
- Django admin: `http://localhost/admin/`

## Creating users

Use the public registration page. Usernames are stored lowercase and must be unique.
