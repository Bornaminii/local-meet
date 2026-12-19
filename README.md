# Local Meet

Self-hosted video conferencing inspired by Google Meet.

```bash
cp .env.example .env
docker compose up --build
```

Then open [http://localhost](http://localhost).

To let another device join through this laptop's LAN IP:

```bash
./scripts/prepare-lan.sh
docker compose up -d --force-recreate
```

Then open `https://<lan-ip>` and accept the local certificate warning.

The Compose `volumes` section bind-mounts `./backend`, `./frontend`, `./infra/nginx`, and `./infra/livekit` as named volumes so the host codebase is what the containers run. Postgres, Redis, and frontend `node_modules` stay in their own named volumes.

See `docs/` for architecture, API, and deployment notes.
