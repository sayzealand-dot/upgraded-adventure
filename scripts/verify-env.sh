#!/bin/bash
set -e

REQUIRED_VARS=(
  DATABASE_URL
  JWT_SECRET
  REDIS_HOST
  RABBITMQ_URL
  MINIO_ENDPOINT
  OPENAI_API_KEY
)

MISSING=0

echo "Checking required environment variables..."
for var in "${REQUIRED_VARS[@]}"; do
  if [ -z "${!var}" ]; then
    echo "  [MISSING] $var"
    MISSING=$((MISSING + 1))
  else
    echo "  [OK] $var"
  fi
done

echo "---"
if [ "$MISSING" -eq 0 ]; then
  echo "All required variables are set."
else
  echo "$MISSING variable(s) missing."
  exit 1
fi
