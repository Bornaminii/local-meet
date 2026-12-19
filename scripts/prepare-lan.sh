#!/bin/sh
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env"
CERT_DIR="$ROOT/infra/haproxy/certs"
LAN_IP="${LAN_IP:-}"

if [ -z "$LAN_IP" ]; then
  LAN_IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i <= NF; i++) if ($i == "src") { print $(i + 1); exit }}')"
fi

if [ -z "$LAN_IP" ]; then
  echo "Could not detect a LAN IPv4 address. Re-run with LAN_IP=x.x.x.x" >&2
  exit 1
fi

mkdir -p "$CERT_DIR"

openssl req -x509 -nodes -newkey rsa:2048 -days 825 \
  -keyout "$CERT_DIR/local-meet.key" \
  -out "$CERT_DIR/local-meet.crt" \
  -subj "/CN=local-meet" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:${LAN_IP}"

cat "$CERT_DIR/local-meet.crt" "$CERT_DIR/local-meet.key" > "$CERT_DIR/local-meet.pem"

if [ ! -f "$ENV_FILE" ]; then
  cp "$ROOT/.env.example" "$ENV_FILE"
fi

python3 - "$ENV_FILE" "$LAN_IP" <<'PY'
from pathlib import Path
import sys

path = Path(sys.argv[1])
lan_ip = sys.argv[2]
text = path.read_text()
replacements = {
    "DJANGO_ALLOWED_HOSTS": f"localhost,127.0.0.1,backend,{lan_ip}",
    "CSRF_TRUSTED_ORIGINS": (
        f"http://localhost,http://127.0.0.1,https://localhost,https://127.0.0.1,"
        f"http://{lan_ip},https://{lan_ip}"
    ),
    "CORS_ALLOWED_ORIGINS": (
        f"http://localhost,http://127.0.0.1,https://localhost,https://127.0.0.1,"
        f"http://{lan_ip},https://{lan_ip}"
    ),
    "LIVEKIT_PUBLIC_URL": f"wss://{lan_ip}/livekit",
    "LIVEKIT_NODE_IP": lan_ip,
    "PUBLIC_ORIGIN": f"https://{lan_ip}",
}
lines = []
seen = set()
for line in text.splitlines():
    key = line.split("=", 1)[0] if "=" in line and not line.lstrip().startswith("#") else None
    if key in replacements:
        lines.append(f"{key}={replacements[key]}")
        seen.add(key)
    else:
        lines.append(line)
for key, value in replacements.items():
    if key not in seen:
        lines.append(f"{key}={value}")
path.write_text("\n".join(lines) + "\n")
PY

echo "LAN address: $LAN_IP"
echo "Open https://$LAN_IP from another device and accept the local certificate warning."
echo "Merge $ROOT/infra/haproxy/backends.snippet into HAProxy (SPA upstream 127.0.0.1:5176 for dev). Certs: $CERT_DIR"