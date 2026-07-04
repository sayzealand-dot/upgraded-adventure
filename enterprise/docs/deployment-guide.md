# SafeTrack Enterprise - Deployment Guide

## Prerequisites

- Kubernetes 1.28+
- Helm 3.12+
- Istio 1.20+
- kubectl configured with cluster access
- Container registry access (ghcr.io)

## Quick Start (Docker Compose)

```bash
# Clone and start
git clone https://github.com/safetrack/safetrack-enterprise.git
cd safetrack-enterprise

# Set up environment
cp .env.example .env

# Start all services
docker compose up -d

# Initialize Vault
chmod +x enterprise/vault/vault-init.sh
./enterprise/vault/vault-init.sh

# Run database migrations
npm run db:migrate
npm run db:seed

# Access the platform
# Web: http://localhost
# API: http://localhost:3000/api/v1
# Swagger: http://localhost:3000/docs
# Vault: http://localhost:8200
# Temporal: http://localhost:8233
# Unleash: http://localhost:4242
```

## Production Deployment (Helm)

### 1. Install Prerequisites

```bash
# Install Istio
istioctl install -f enterprise/istio/istio-config.yaml -y

# Install cert-manager
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.15.0/cert-manager.yaml

# Create namespace
kubectl create namespace safetrack
```

### 2. Deploy Vault

```bash
# Install Vault
helm repo add hashicorp https://helm.releases.hashicorp.com
helm install vault hashicorp/vault --namespace safetrack \
  --set server.dev.enabled=true \
  --set server.dev.devRootToken=root

# Initialize Vault
kubectl exec -n safetrack vault-0 -- vault operator init
kubectl exec -n safetrack vault-0 -- vault operator unseal
```

### 3. Deploy SafeTrack

```bash
# Deploy with Helm
helm upgrade --install safetrack enterprise/helm/safetrack \
  --namespace safetrack \
  --set image.tag=latest \
  --set environment=production \
  --set replicaCount=3

# Verify deployment
kubectl rollout status deployment/safetrack-api -n safetrack
kubectl rollout status deployment/safetrack-web -n safetrack
kubectl rollout status deployment/safetrack-gateway -n safetrack
kubectl rollout status deployment/safetrack-ai-service -n safetrack
```

### 4. Configure Ingress

```bash
# Apply ingress with WAF
kubectl apply -f enterprise/security/waf/ingress-waf.yaml

# Apply Istio configuration
kubectl apply -f enterprise/istio/istio-config.yaml
```

### 5. Set Up Monitoring

```bash
# Install Prometheus stack
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  --namespace monitoring --create-namespace

# Install OpenTelemetry Collector
kubectl apply -f k8s/infra/otel-collector.yaml
```

### 6. Configure Backup

```bash
# Install Velero
kubectl apply -f enterprise/backup/disaster-recovery/velero-deployment.yaml

# Set up PostgreSQL backup
kubectl apply -f enterprise/backup/postgres/pg-backup-deployment.yaml
```

## Multi-Region Deployment

### Active-Active Configuration

```bash
# Deploy to primary region (us-east-1)
kubectl config use-context us-east-1
helm upgrade --install safetrack enterprise/helm/safetrack \
  --namespace safetrack \
  --set enterprise.multiRegion.enabled=true \
  --set enterprise.multiRegion.regions[0].name=us-east-1

# Deploy to secondary region (eu-west-1)
kubectl config use-context eu-west-1
helm upgrade --install safetrack enterprise/helm/safetrack \
  --namespace safetrack \
  --set enterprise.multiRegion.enabled=true \
  --set enterprise.multiRegion.regions[0].name=eu-west-1

# Apply global load balancer
kubectl apply -f enterprise/multi-region/global-deployment.yaml
```

## Canary Deployment

```bash
# Deploy canary version
kubectl apply -f enterprise/istio/canary-deployment.yaml

# Adjust traffic split (10% to canary)
kubectl apply -f - <<EOF
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: safetrack-api-canary
  namespace: safetrack
spec:
  hosts:
    - safetrack-api
  http:
    - route:
        - destination:
            host: safetrack-api
            subset: v1
          weight: 90
        - destination:
            host: safetrack-api
            subset: v2
          weight: 10
EOF
```

## Disaster Recovery

### Failover Procedure

```bash
# 1. Verify secondary health
kubectl --context=secondary get nodes

# 2. Promote secondary database
kubectl exec -n safetrack postgres-secondary-0 -- pg_ctl promote

# 3. Update DNS routing
kubectl --context=secondary patch service safetrack-ingress \
  -p '{"spec":{"externalTrafficPolicy":"Local"}}'

# 4. Verify services
curl -f https://safetrack.secondary/api/v1/health
```

### Restore from Backup

```bash
# List available backups
mc ls safetrack-backups/postgres/

# Restore
./enterprise/backup/postgres/pg-restore.sh s3://safetrack-backups/postgres/20240101_000000/full_backup.dump.gz
```
