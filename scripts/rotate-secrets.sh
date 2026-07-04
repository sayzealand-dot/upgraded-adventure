#!/bin/bash
set -e

if ! command -v vault &>/dev/null; then
  echo "Error: Vault CLI not found." >&2
  exit 1
fi

VAULT_ADDR="${VAULT_ADDR:-http://localhost:8200}"
VAULT_TOKEN="${VAULT_TOKEN:-root}"

export VAULT_ADDR VAULT_TOKEN

echo "Rotating SafeTrack secrets..."
echo "=============================="

# Rotate JWT secret
JWT_SECRET=$(openssl rand -base64 32)
vault kv put secret/data/safetrack/jwt secret="$JWT_SECRET"

# Rotate encryption key
ENCRYPTION_KEY=$(openssl rand -base64 32)
vault kv put secret/data/safetrack/encryption key="$ENCRYPTION_KEY"

echo "Secrets rotated successfully."
echo "Restart services to pick up new secrets."
