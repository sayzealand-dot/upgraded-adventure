# SafeTrack Enterprise - Vault Configuration
# Enable required secrets engines

# KV v2 for static secrets
path "secret/*" {
  capabilities = ["create", "read", "update", "delete", "list"]
}

# Database dynamic secrets
path "database/*" {
  capabilities = ["create", "read", "update", "delete", "list"]
}

# PKI for certificate management
path "pki/*" {
  capabilities = ["create", "read", "update", "delete", "list"]
}

# Transit for encryption as a service
path "transit/*" {
  capabilities = ["create", "read", "update", "delete", "list"]
}

# AppRole authentication
path "auth/approle/*" {
  capabilities = ["create", "read", "update", "delete", "list", "sudo"]
}
