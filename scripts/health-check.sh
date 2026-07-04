#!/bin/bash
set -e

API_URL="${API_URL:-http://localhost:4000}"
GATEWAY_URL="${GATEWAY_URL:-http://localhost:3000}"
AI_SERVICE_URL="${AI_SERVICE_URL:-http://localhost:8000}"

echo "SafeTrack Health Check"
echo "======================"

check() {
  local name="$1" url="$2" endpoint="$3"
  local full="${url}${endpoint}"
  if curl -sf -o /dev/null "$full"; then
    echo "  [OK] $name ($full)"
  else
    echo "  [FAIL] $name ($full)"
  fi
}

check "API" "$API_URL" "/health"
check "Gateway" "$GATEWAY_URL" "/health"
check "AI Service" "$AI_SERVICE_URL" "/health"

echo "======================"
