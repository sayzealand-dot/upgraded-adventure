# SafeTrack Enterprise - Operational Runbooks

## 1. Incident Response

### Security Alert

```bash
# 1. Check alert details
kubectl logs -n safetrack -l app=falco --tail=100

# 2. Check WAF logs
kubectl logs -n ingress-nginx -l app=ingress-nginx --tail=100

# 3. Investigate in Elasticsearch
curl -X GET "http://elasticsearch:9200/safetrack-ids-alerts/_search" \
  -H 'Content-Type: application/json' \
  -d '{"query": {"match": {"priority": "CRITICAL"}}}'

# 4. Take action
kubectl exec -n safetrack <pod> -- <remediation-command>
```

### Service Outage

```bash
# 1. Check pod status
kubectl get pods -n safetrack

# 2. Check service endpoints
kubectl get endpoints -n safetrack

# 3. Check logs
kubectl logs -n safetrack -l app=safetrack-api --tail=50
kubectl logs -n safetrack -l app=safetrack-gateway --tail=50

# 4. Restart if needed
kubectl rollout restart deployment/safetrack-api -n safetrack

# 5. Verify recovery
kubectl rollout status deployment/safetrack-api -n safetrack
```

## 2. Database Operations

### Connection Pool Exhaustion

```bash
# Check connections
kubectl exec -n safetrack postgres-primary-0 -- psql -U postgres -c \
  "SELECT count(*) FROM pg_stat_activity;"

# Terminate idle connections
kubectl exec -n safetrack postgres-primary-0 -- psql -U postgres -c \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle';"
```

### Replication Lag

```bash
# Check lag
kubectl exec -n safetrack postgres-primary-0 -- psql -U postgres -c \
  "SELECT pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)) FROM pg_stat_replication;"

# Force sync if needed
kubectl exec -n safetrack postgres-replica-0 -- pg_ctl promote
```

## 3. Vault Operations

### Unseal Vault

```bash
kubectl exec -n safetrack vault-0 -- vault operator unseal <key>
kubectl exec -n safetrack vault-1 -- vault operator unseal <key>
kubectl exec -n safetrack vault-2 -- vault operator unseal <key>
```

### Rotate Secrets

```bash
# Rotate database credentials
kubectl exec -n safetrack vault-0 -- vault write -f database/rotate-root/safetrack-postgres

# Rotate encryption key
kubectl exec -n safetrack vault-0 -- vault write -f transit/keys/safetrack-encryption/rotate
```

## 4. Rate Limiting

### Check Rate Limit Status

```bash
# Redis rate limit keys
kubectl exec -n safetrack redis-primary-0 -- redis-cli KEYS "ratelimit:*"

# Clear rate limit for specific user
kubectl exec -n safetrack redis-primary-0 -- redis-cli DEL "ratelimit:user:USER_ID"
```

## 5. Backup & Restore

### On-Demand Backup

```bash
kubectl create job --from=cronjob/postgres-backup manual-backup -n safetrack
```

### Restore

```bash
# List backups
mc ls safetrack-backups/postgres/

# Restore to point-in-time
kubectl exec -n safetrack postgres-primary-0 -- \
  pg_restore -d safetrack /backups/safetrack_backup_20240101.dump
```
