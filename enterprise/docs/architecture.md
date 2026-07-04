# SafeTrack Enterprise Architecture

## Overview

SafeTrack Enterprise is a security intelligence incident management platform designed for governments, UN agencies, NGOs, embassies, and large organizations. The platform follows a microservices architecture with enterprise-grade infrastructure.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Global Load Balancer                         │
│                    (Geo-proximity / Active-Active)                    │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────────────┐
│                      WAF / Ingress (ModSecurity)                     │
│               SQL Injection, XSS, RCE, CSRF Protection               │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────────────┐
│                        Istio Service Mesh                            │
│                mTLS, Traffic Routing, Canary, Circuit Breaker        │
└──────┬───────────────┬───────────────┬───────────────┬──────────────┘
       │               │               │               │
┌──────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐ ┌──────▼──────────┐
│  Gateway    │ │  API        │ │  Web        │ │  AI Service     │
│  (NestJS)   │ │  (NestJS)   │ │  (React)    │ │  (FastAPI)      │
│  :8080      │ │  :4000      │ │  :80        │ │  :8000          │
└──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────┬──────────┘
       │               │               │               │
       └───────────────┴───────────────┴───────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────────────┐
│                      OPA Policy Engine                               │
│          RBAC, ABAC, Multi-tenant, API Authorization                 │
└──────────────────────────────────────────────────────────────────────┘

┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐
│ PostgreSQL │ │  Redis     │ │ RabbitMQ   │ │Elasticsearch│ │  MinIO     │
│ (Primary)  │ │ (Primary)  │ │ (Cluster)  │ │  (Cluster) │ │ (Replicas) │
│  ↕         │ │  ↕         │ │            │ │            │ │  ↕         │
│ PostgreSQL │ │ Redis      │ │            │ │            │ │ MinIO      │
│ (Replica)  │ │ (Replica)  │ │            │ │            │ │ (DR)       │
└────────────┘ └────────────┘ └────────────┘ └────────────┘ └────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                         Temporal Workflow Engine                      │
│   Incident Processing | AI Pipelines | Notifications | Human Approval │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                     HashiCorp Vault (Secrets)                         │
│   Dynamic Secrets | PKI | Encryption | Secret Rotation | AppRole      │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                         Unleash Feature Flags                         │
│    Canary Releases | A/B Testing | Gradual Rollouts | Instant Rollback│
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                    Falco Runtime Security (IDS)                       │
│  Container Drift | Privilege Escalation | Malware | Port Scanning     │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                     Monitoring & Observability                        │
│   Prometheus + Grafana | OpenTelemetry | Loki | Tempo | Jaeger        │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                      Backup & Disaster Recovery                       │
│   Velero | WAL Archiving | PITR | Cross-Region Replication            │
└──────────────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 19, TypeScript, Vite 6, Tailwind 4 | Web UI |
| API Gateway | NestJS 11, http-proxy-middleware | API routing, rate limiting |
| Backend | NestJS 11, Prisma 6, PostgreSQL | Business logic |
| AI Service | FastAPI, Celery, PyTorch | AI/ML analysis |
| Service Mesh | Istio | mTLS, traffic mgmt |
| Policy Engine | OPA | Authorization |
| Workflow | Temporal | Orchestration |
| Secrets | HashiCorp Vault | Secret management |
| Feature Flags | Unleash | Feature toggles |
| Caching | Redis | Distributed cache |
| Queue | RabbitMQ | Message broker |
| Search | Elasticsearch | Full-text search |
| Vector DB | Qdrant | Vector embeddings |
| Object Storage | MinIO | File storage |
| Runtime Security | Falco | IDS/IPS |
| Monitoring | Prometheus + Grafana | Metrics |
| Tracing | OpenTelemetry + Tempo | Distributed tracing |
| Logging | Loki + Fluent Bit | Log aggregation |
| Backup | Velero + pg_dump | Disaster recovery |
