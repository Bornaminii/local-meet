#!/bin/sh
# git pull, then refresh the stack (see deploy-refresh.sh).
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if git rev-parse --git-dir >/dev/null 2>&1 && git symbolic-ref -q HEAD >/dev/null 2>&1; then
  echo "==> git pull"
  git pull --ff-only
else
  echo "==> not a git checkout; skipping pull"
fi

exec "$ROOT/scripts/deploy-refresh.sh"