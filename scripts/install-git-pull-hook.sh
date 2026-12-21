#!/bin/sh
# Installs a post-merge hook so `git pull` runs scripts/deploy-pull.sh automatically.
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
HOOK_DIR="$ROOT/.git/hooks"
HOOK="$HOOK_DIR/post-merge"

if [ ! -d "$HOOK_DIR" ]; then
  echo "No .git/hooks directory. Run from a git clone." >&2
  exit 1
fi

cat >"$HOOK" <<EOF
#!/bin/sh
# Auto-refresh stack after git pull (installed by scripts/install-git-pull-hook.sh)
exec "$ROOT/scripts/deploy-refresh.sh"
EOF

chmod +x "$HOOK"
chmod +x "$ROOT/scripts/deploy-pull.sh"
chmod +x "$ROOT/scripts/deploy-refresh.sh"

echo "Installed $HOOK"
echo "Optional: export LOCAL_MEET_DEPLOY_MODE=prod for nginx builds instead of Vite HMR."