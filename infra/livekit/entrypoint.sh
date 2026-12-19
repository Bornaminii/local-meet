#!/bin/sh
set -eu

NODE_IP="${LIVEKIT_NODE_IP:-127.0.0.1}"
API_KEY="${LIVEKIT_API_KEY:-devkey}"
API_SECRET="${LIVEKIT_API_SECRET:-devsecretdevsecretdevsecretdevse}"

cat > /tmp/livekit.yaml <<EOF
port: 7880
bind_addresses:
  - "0.0.0.0"
rtc:
  tcp_port: 7881
  udp_port: 7882
  use_external_ip: false
  node_ip: ${NODE_IP}
redis:
  address: redis:6379
keys:
  ${API_KEY}: ${API_SECRET}
webhook:
  api_key: ${API_KEY}
  urls:
    - http://backend:8000/api/livekit/webhook/
logging:
  level: info
EOF

exec /livekit-server --config /tmp/livekit.yaml
