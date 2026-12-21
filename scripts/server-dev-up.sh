#!/bin/sh
# Start production services with Vite hot reload (for meet.* behind HAProxy on :5176).
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
"$ROOT/scripts/check-stack.sh" dev

echo ""
echo "HAProxy: point localmeet_frontend to 127.0.0.1:5176 (not 8083)."
echo "Then: git pull  (post-merge hook reloads stack if installed)"