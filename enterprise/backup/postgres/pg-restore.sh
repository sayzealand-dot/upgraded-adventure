#!/bin/bash
# SafeTrack Enterprise - PostgreSQL Restore Script
set -euo pipefail

PGHOST=${PGHOST:-postgres}
PGPORT=${PGPORT:-5432}
PGUSER=${PGUSER:-postgres}
PGPASSWORD=${PGPASSWORD:-postgres}
PGDATABASE=${PGDATABASE:-safetrack}
BACKUP_FILE=${1:-}
S3_BUCKET=${S3_BUCKET:-safetrack-backups}
S3_ENDPOINT=${S3_ENDPOINT:-http://minio:9000}

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

if [ -z "${BACKUP_FILE}" ]; then
    log "Usage: $0 <backup-file>"
    log "Available backups:"
    if command -v mc &> /dev/null; then
        mc alias set safetrack "${S3_ENDPOINT}" "${MINIO_ACCESS_KEY}" "${MINIO_SECRET_KEY}"
        mc ls "${S3_BUCKET}/postgres/"
    fi
    exit 1
}

log "Starting restore of ${BACKUP_FILE}"

export PGPASSWORD

# Download from MinIO if not local
if [[ "${BACKUP_FILE}" == s3://* ]]; then
    mc alias set safetrack "${S3_ENDPOINT}" "${MINIO_ACCESS_KEY}" "${MINIO_SECRET_KEY}"
    mc cp "${BACKUP_FILE}" "/tmp/restore.dump.gz"
    BACKUP_FILE="/tmp/restore.dump.gz"
fi

# Decompress
if [[ "${BACKUP_FILE}" == *.gz ]]; then
    gunzip -k "${BACKUP_FILE}"
    BACKUP_FILE="${BACKUP_FILE%.gz}"
fi

# Verify checksum
if [ -f "${BACKUP_FILE}.sha256" ]; then
    sha256sum -c "${BACKUP_FILE}.sha256"
fi

# Terminate existing connections
psql -h "${PGHOST}" -p "${PGPORT}" -U "${PGUSER}" -d "postgres" <<-EOSQL
    SELECT pg_terminate_backend(pid)
    FROM pg_stat_activity
    WHERE datname = '${PGDATABASE}' AND pid <> pg_backend_pid();
EOSQL

# Drop and recreate database
dropdb -h "${PGHOST}" -p "${PGPORT}" -U "${PGUSER}" --if-exists "${PGDATABASE}"
createdb -h "${PGHOST}" -p "${PGPORT}" -U "${PGUSER}" "${PGDATABASE}"

# Restore from backup
pg_restore \
    -h "${PGHOST}" \
    -p "${PGPORT}" \
    -U "${PGUSER}" \
    -d "${PGDATABASE}" \
    -c \
    -v \
    "${BACKUP_FILE}" \
    2>&1 | tee -a /tmp/restore.log

log "Restore completed successfully"

# Cleanup
rm -f /tmp/restore.dump /tmp/restore.dump.gz /tmp/restore.log
