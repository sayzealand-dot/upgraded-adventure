#!/bin/bash
# SafeTrack Enterprise - Vault Initialization Script
set -euo pipefail

VAULT_ADDR=${VAULT_ADDR:-http://localhost:8200}
VAULT_TOKEN=${VAULT_TOKEN:-root}

export VAULT_ADDR VAULT_TOKEN

echo "=== Initializing Vault for SafeTrack Enterprise ==="

# Enable KV v2 secrets engine
vault secrets enable -path=secret -version=2 kv || true

# Enable Database secrets engine
vault secrets enable database || true

# Configure PostgreSQL dynamic secrets
vault write database/config/safetrack-postgres \
  plugin_name=postgresql-database-plugin \
  allowed_roles="safetrack-*" \
  connection_url="postgresql://{{username}}:{{password}}@postgres:5432/safetrack?sslmode=disable" \
  username="vault" \
  password="vault-password"

vault write database/roles/safetrack-api \
  db_name=safetrack-postgres \
  creation_statements="CREATE USER \"{{name}}\" WITH PASSWORD '{{password}}' VALID UNTIL '{{expiration}}'; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO \"{{name}}\";" \
  default_ttl="1h" \
  max_ttl="24h"

# Enable PKI secrets engine
vault secrets enable pki || true
vault write pki/config/urls \
  issuing_certificates="http://vault:8200/v1/pki/ca" \
  crl_distribution_points="http://vault:8200/v1/pki/crl"

vault write pki/root/generate/internal \
  common_name="safetrack-enterprise.internal" \
  ttl="87600h"

vault write pki/roles/safetrack-service \
  allowed_domains="safetrack-enterprise.local,svc.cluster.local" \
  allow_subdomains=true \
  max_ttl="72h"

# Enable Transit secrets engine
vault secrets enable transit || true
vault write -f transit/keys/safetrack-encryption

# Enable AppRole authentication
vault auth enable approle || true

# Write static secrets
vault kv put secret/safetrack/database \
  url="postgresql://safetrack:safetrack_secret@postgres:5432/safetrack"

vault kv put secret/safetrack/jwt \
  secret="safetrack-jwt-secret-production" \
  expires_in="15m"

vault kv put secret/safetrack/redis \
  host="redis" \
  port="6379" \
  password="safetrack_redis"

vault kv put secret/safetrack/rabbitmq \
  url="amqp://safetrack:safetrack_rabbit@rabbitmq:5672"

vault kv put secret/safetrack/minio \
  endpoint="minio:9000" \
  access_key="safetrack" \
  secret_key="safetrack_minio" \
  bucket="safetrack"

vault kv put secret/safetrack/ai-service \
  api_key="safetrack-ai-api-key-production"

vault kv put secret/safetrack/elasticsearch \
  url="http://elasticsearch:9200"

# Create policies for each service
vault policy write safetrack-api -<<EOF
path "secret/data/safetrack/*" {
  capabilities = ["read", "list"]
}
path "database/creds/safetrack-api" {
  capabilities = ["read"]
}
path "transit/decrypt/safetrack-encryption" {
  capabilities = ["update"]
}
EOF

vault policy write safetrack-ai-service -<<EOF
path "secret/data/safetrack/*" {
  capabilities = ["read", "list"]
}
path "transit/encrypt/safetrack-encryption" {
  capabilities = ["update"]
}
EOF

# Create AppRole for API service
vault write auth/approle/role/safetrack-api \
  secret_id_ttl="0" \
  token_ttl="1h" \
  token_max_ttl="4h" \
  policies="safetrack-api"

echo "=== Vault initialization complete ==="
echo "API AppRole RoleID: $(vault read -field=role_id auth/approle/role/safetrack-api/role-id)"
