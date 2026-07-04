# SafeTrack Enterprise - Disaster Recovery Guide

## Recovery Objectives

- **RPO (Recovery Point Objective)**: 1 hour
- **RTO (Recovery Time Objective)**: 4 hours
- **Backup Retention**: 30 days
- **Cross-Region Replication**: Real-time

## Backup Strategy

### Database (PostgreSQL)

| Type | Schedule | Retention | Storage |
|------|----------|-----------|---------|
| Full backup | Every 6 hours | 30 days | MinIO + Cross-region |
| WAL archiving | Continuous | 7 days | Local + MinIO |
| PITR | On-demand | 30 days | MinIO |

### Object Storage (MinIO)

| Feature | Configuration |
|---------|--------------|
| Bucket replication | Cross-region active |
| Versioning | Enabled |
| Locking | WORM compliance |
| Retention | 90 days |

### Kubernetes State

| Type | Schedule | Tool |
|------|----------|------|
| Full cluster | Daily | Velero |
| PV snapshots | Daily | Velero |
| Config/Secrets | On change | Git + Sealed Secrets |

## Failover Procedure

### Automatic Failover Triggers

1. Primary region unavailable > 5 minutes
2. Database replication lag > 60 seconds
3. Error rate > 5% for > 5 minutes
4. PagerDuty critical alert acknowledged

### Manual Failover Steps

```bash
# Step 1: Verify secondary health
kubectl --context=secondary get nodes
kubectl --context=secondary get pods -n safetrack

# Step 2: Promote database
kubectl exec -n safetrack postgres-secondary-0 -- pg_ctl promote

# Step 3: Update DNS
kubectl --context=secondary patch service safetrack-ingress \
  -p '{"spec":{"externalTrafficPolicy":"Local"}}'

# Step 4: Verify services
curl -f https://safetrack.secondary/api/v1/health

# Step 5: Notify stakeholders
slack-cli send "#safetrack-alerts" "Failover to secondary region complete"
```

### Recovery Procedure

```bash
# Step 1: Restore primary infrastructure
velero restore --from-backup latest-primary

# Step 2: Sync data from secondary
pg_basebackup -h secondary-postgres -D /data/postgres
mc mirror secondary-minio primary-minio

# Step 3: Switch traffic back
kubectl --context=primary patch service safetrack-ingress \
  -p '{"spec":{"externalTrafficPolicy":"Local"}}'
```

## Testing Schedule

| Test Type | Frequency | Description |
|-----------|-----------|-------------|
| Tabletop exercise | Quarterly | Walkthrough DR procedures |
| Technical failover | Quarterly | Actual failover to secondary |
| Data restoration | Monthly | Restore from backup |
| Performance benchmark | Quarterly | Measure RTO/RPO |

## Contacts

| Role | Name | Contact |
|------|------|---------|
| Platform Lead | Platform Engineering | @platform-lead (Slack) |
| Security Lead | Security Operations | @secops-lead (Slack) |
| Escalation | CTO | @cto (Slack) |
| Emergency | PagerDuty | safetpack-critical |
