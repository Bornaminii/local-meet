#!/bin/sh
# Refresh running containers after code on disk changed (git pull, rsync, etc.).
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

MODE="${LOCAL_MEET_DEPLOY_MODE:-dev}"
COMPOSE_DEV="docker compose -f docker-compose.yml -f docker-compose.dev.yml"

echo "==> local-meet deploy-refresh (mode=$MODE)"

if [ "$MODE" = "prod" ]; then
  echo "==> production build"
  docker compose up -d --build
  "$ROOT/scripts/check-stack.sh" prod
  exit 0
fi

echo "==> dev / hot-reload stack"
$COMPOSE_DEV up -d

if $COMPOSE_DEV ps --status running -q frontend | grep -q .; then
  echo "==> frontend npm install (lockfile / dependency sync)"
  $COMPOSE_DEV exec -T frontend npm install --prefer-offline --no-audit --no-fund || true
else
  echo "==> building frontend dev container"
  $COMPOSE_DEV up -d --build frontend
fi

echo "==> restart API workers (pick up backend changes)"
$COMPOSE_DEV restart backend worker beat

echo "==> health checks"
"$ROOT/scripts/check-stack.sh" dev

echo "==> done. Vite on 127.0.0.1:5176 — HAProxy SPA backend should target :5176 for HMR."