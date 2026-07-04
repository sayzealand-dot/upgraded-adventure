# SafeTrack Enterprise - Security Guide

## Authentication

### Multi-Factor Authentication (MFA)

SafeTrack supports TOTP-based MFA with backup recovery codes:

```
POST /api/v1/auth/mfa/enable       # Generate TOTP secret + backup codes
POST /api/v1/auth/mfa/verify       # Verify TOTP token
POST /api/v1/auth/mfa/disable      # Disable MFA
POST /api/v1/auth/mfa/backup-codes # Regenerate backup codes
```

### Single Sign-On (SSO)

Supported providers:
- **OAuth2**: Google, Microsoft, GitHub
- **OpenID Connect**: Any OIDC-compliant provider
- **SAML 2.0**: Okta, Azure AD, Keycloak

Configure via environment variables:
```
OAUTH2_GOOGLE_CLIENT_ID=xxx
OAUTH2_GOOGLE_CLIENT_SECRET=xxx
OIDC_ISSUER=https://your-idp.com
SAML_ENTRY_POINT=https://your-idp.com/saml
```

### Password Policy

- Minimum 12 characters
- Requires uppercase, lowercase, number, special character
- Password history (last 5 passwords blocked)
- 90-day expiration
- Account lockout after 5 failed attempts (15 min)

## Authorization

### RBAC Roles

| Role | Description |
|------|-------------|
| SUPER_ADMIN | Full system access |
| ADMIN | Administrative access |
| ANALYST | Incident analysis and management |
| INTELLIGENCE_OFFICER | Intelligence operations |
| FIELD_AGENT | Field data collection |
| VIEWER | Read-only access |
| AUDITOR | Audit log access |

### ABAC Attributes

- User: role, organization, clearance level, region
- Resource: type, classification, owner, region
- Environment: time, location, device type
- Action: create, read, update, delete, admin

## Network Security

### Service Mesh (Istio)

- mTLS: STRICT mode for all service-to-service communication
- Traffic encryption: TLS 1.3
- Certificate rotation: Automatic via Istio
- Circuit breaking: Prevents cascade failures

### WAF Rules

Protection against:
- SQL Injection (OWASP Top 10)
- Cross-Site Scripting (XSS)
- Remote Code Execution (RCE)
- Path Traversal
- File Upload Attacks
- CSRF
- API Abuse

### Rate Limiting

- Distributed Redis-backed rate limiting
- Per-user, per-IP, per-organization quotas
- Sliding window algorithm
- Burst protection
- Premium user tiers (5x higher limits)

## Runtime Security

### Falco (IDS)

Detection capabilities:
- Container drift (new executables)
- Privilege escalation attempts
- Port scanning
- Data exfiltration
- Malware signatures
- Container escape attempts
- Sensitive file access

### Audit Logging

All security events are logged to Elasticsearch with:
- Timestamp and severity
- User identity and IP address
- Action and resource
- Geographic location
- Session information

## Secrets Management

### Vault Integration

- Dynamic database credentials (auto-rotating)
- PKI certificate management
- Encryption-as-a-service (Transit)
- AppRole authentication for services
- Automatic secret rotation

### No Hardcoded Secrets

All secrets are injected via:
- Vault dynamic secrets
- Kubernetes Secrets (encrypted at rest)
- Environment variables (runtime only)

## Security Compliance

SafeTrack Enterprise supports compliance with:
- SOC 2 Type II
- ISO 27001
- GDPR
- HIPAA
- FedRAMP (moderate)
- NIST 800-53
