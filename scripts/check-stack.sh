#!/bin/sh
set -eu

MODE="${1:-prod}"

if [ "$MODE" = "dev" ]; then
  FRONTEND_URL="http://127.0.0.1:5176/"
else
  FRONTEND_URL="http://127.0.0.1:8083/"
fi

echo "Checking backend health..."
curl -fsS "http://127.0.0.1:8003/api/health/" >/dev/null
echo "Checking frontend..."
curl -fsS -o /dev/null "$FRONTEND_URL"
echo "OK (mode=$MODE)"