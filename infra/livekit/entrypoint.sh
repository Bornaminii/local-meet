#!/bin/sh
set -eu

NODE_IP="${LIVEKIT_NODE_IP:-127.0.0.1}"
API_KEY="${LIVEKIT_API_KEY:-devkey}"
API_SECRET="${LIVEKIT_API_SECRET:-devsecretdevsecretdevsecretdevse}"

cat > /tmp/livekit.yaml <<EOF
port: 7883
bind_addresses:
  - "0.0.0.0"
rtc:
  tcp_port: 7884
  udp_port: 7885
  use_external_ip: false
  node_ip: ${NODE_IP}
redis:
  address: redis:6382
keys:
  ${API_KEY}: ${API_SECRET}
webhook:
  api_key: ${API_KEY}
  urls:
    - http://backend:8003/api/livekit/webhook/
logging:
  level: info
EOF

exec /livekit-server --config /tmp/livekit.yaml