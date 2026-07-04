# SafeTrack Enterprise - Configuration Reference

## Environment Variables

### Core Services

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `NODE_ENV` | Environment | `development` | Yes |
| `PORT` | API server port | `4000` | No |
| `LOG_LEVEL` | Log level | `debug` | No |
| `CORS_ORIGINS` | Allowed origins | `http://localhost:5173` | No |

### Database

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | - | Yes |
| `DATABASE_URL_AI` | AI service DB connection | - | Yes |

### Redis

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `REDIS_HOST` | Redis host | `localhost` | Yes |
| `REDIS_PORT` | Redis port | `6379` | No |
| `REDIS_PASSWORD` | Redis password | - | No |

### RabbitMQ

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `RABBITMQ_URL` | RabbitMQ connection URL | - | Yes |

### MinIO

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `MINIO_ENDPOINT` | MinIO endpoint | `localhost:9000` | Yes |
| `MINIO_ACCESS_KEY` | MinIO access key | - | Yes |
| `MINIO_SECRET_KEY` | MinIO secret key | - | Yes |
| `MINIO_BUCKET` | Default bucket | `safetrack` | No |

### Elasticsearch

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `ELASTICSEARCH_URL` | Elasticsearch URL | `http://localhost:9200` | Yes |

### Authentication

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `JWT_SECRET` | JWT signing secret | - | Yes |
| `JWT_EXPIRES_IN` | Access token expiry | `15m` | No |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry | `7d` | No |

### SSO / OAuth

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `OAUTH2_GOOGLE_CLIENT_ID` | Google OAuth client ID | - | No |
| `OAUTH2_GOOGLE_CLIENT_SECRET` | Google OAuth secret | - | No |
| `OAUTH2_GOOGLE_CALLBACK_URL` | Google callback URL | - | No |
| `OIDC_ISSUER` | OIDC issuer URL | - | No |
| `OIDC_CLIENT_ID` | OIDC client ID | - | No |
| `OIDC_CLIENT_SECRET` | OIDC client secret | - | No |
| `SAML_ENTRY_POINT` | SAML IdP entry point | - | No |
| `SAML_CERT` | SAML IdP certificate | - | No |

### Vault

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `VAULT_ADDR` | Vault address | `http://vault:8200` | No |
| `VAULT_TOKEN` | Vault token | - | No (dev) |
| `VAULT_ROLE_ID` | Vault AppRole ID | - | No |
| `VAULT_SECRET_ID` | Vault AppRole secret | - | No |

### Unleash

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `UNLEASH_URL` | Unleash API URL | `http://unleash:4242` | No |
| `UNLEASH_API_TOKEN` | Unleash admin token | - | No |

### Temporal

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `TEMPORAL_ADDRESS` | Temporal server address | `temporal:7233` | No |
| `TEMPORAL_NAMESPACE` | Temporal namespace | `safetrack-default` | No |
| `TEMPORAL_TASK_QUEUE` | Task queue name | `safetrack-task-queue` | No |

### AI Service

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `AI_SERVICE_ENDPOINT` | AI service URL | - | Yes |
| `AI_API_KEY` | AI service API key | - | Yes |
| `OPENAI_API_KEY` | OpenAI API key | - | No |
| `ANTHROPIC_API_KEY` | Anthropic API key | - | No |
| `QDRANT_HOST` | Qdrant host | `localhost` | No |
| `QDRANT_PORT` | Qdrant port | `6333` | No |

### Monitoring

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | OpenTelemetry endpoint | `http://otel-collector:4317` | No |
| `OTEL_SERVICE_NAME` | Service name for tracing | - | No |

## Feature Flags (Unleash)

| Flag | Description | Default |
|------|-------------|---------|
| `ai-analysis` | AI-powered incident analysis | enabled |
| `predictive-analytics` | Predictive threat analytics | disabled |
| `multi-region-replication` | Cross-region data replication | disabled |
| `mfa-required` | Force MFA for all users | disabled |
| `sso-google` | Google SSO integration | enabled |
| `saml-authentication` | SAML authentication | disabled |
