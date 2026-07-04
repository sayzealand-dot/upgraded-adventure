#!/bin/bash
# SafeTrack Enterprise - PostgreSQL Automated Backup Script
set -euo pipefail

BACKUP_DIR=${BACKUP_DIR:-/backups/postgres}
RETENTION_DAYS=${RETENTION_DAYS:-30}
PGHOST=${PGHOST:-postgres}
PGPORT=${PGPORT:-5432}
PGUSER=${PGUSER:-postgres}
PGPASSWORD=${PGPASSWORD:-postgres}
PGDATABASE=${PGDATABASE:-safetrack}
S3_BUCKET=${S3_BUCKET:-safetrack-backups}
S3_ENDPOINT=${S3_ENDPOINT:-http://minio:9000}
WAL_ARCHIVE_DIR=${WAL_ARCHIVE_DIR:-/backups/wal}

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="${BACKUP_DIR}/${TIMESTAMP}"
mkdir -p "${BACKUP_PATH}" "${WAL_ARCHIVE_DIR}"

export PGPASSWORD

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

log "Starting PostgreSQL backup for ${PGDATABASE}"

# Full database backup with compression
pg_dump \
    -h "${PGHOST}" \
    -p "${PGPORT}" \
    -U "${PGUSER}" \
    -d "${PGDATABASE}" \
    -F c \
    -b \
    -v \
    -f "${BACKUP_PATH}/full_backup.dump" \
    2>&1 | tee -a "${BACKUP_PATH}/backup.log"

# Generate checksum
sha256sum "${BACKUP_PATH}/full_backup.dump" > "${BACKUP_PATH}/full_backup.dump.sha256"

# Compress backup
gzip "${BACKUP_PATH}/full_backup.dump"

# Upload to MinIO/S3
if command -v mc &> /dev/null; then
    mc alias set safetrack "${S3_ENDPOINT}" "${MINIO_ACCESS_KEY}" "${MINIO_SECRET_KEY}"
    mc cp "${BACKUP_PATH}/full_backup.dump.gz" "${S3_BUCKET}/postgres/${TIMESTAMP}/"
    mc cp "${BACKUP_PATH}/full_backup.dump.sha256" "${S3_BUCKET}/postgres/${TIMESTAMP}/"
    mc cp "${BACKUP_PATH}/backup.log" "${S3_BUCKET}/postgres/${TIMESTAMP}/"
    log "Backup uploaded to MinIO: ${S3_BUCKET}/postgres/${TIMESTAMP}/"
fi

# Cleanup old backups
find "${BACKUP_DIR}" -type f -name "*.dump.gz" -mtime +${RETENTION_DAYS} -delete
find "${BACKUP_DIR}" -type f -name "*.dump.sha256" -mtime +${RETENTION_DAYS} -delete
find "${BACKUP_DIR}" -type f -name "backup.log" -mtime +${RETENTION_DAYS} -delete

# WAL archiving for PITR
if [ -d "${WAL_ARCHIVE_DIR}" ]; then
    find "${WAL_ARCHIVE_DIR}" -type f -mtime +${RETENTION_DAYS} -delete
fi

log "Backup completed: ${BACKUP_PATH}/full_backup.dump.gz"
log "Backup size: $(du -h "${BACKUP_PATH}/full_backup.dump.gz" | cut -f1)"

# Upload to remote region for DR
if [ -n "${DR_S3_ENDPOINT}" ]; then
    mc alias set dr "${DR_S3_ENDPOINT}" "${DR_ACCESS_KEY}" "${DR_SECRET_KEY}"
    mc cp "${BACKUP_PATH}/full_backup.dump.gz" "dr/${S3_BUCKET}/postgres/${TIMESTAMP}/"
    log "Backup replicated to DR region"
fi
