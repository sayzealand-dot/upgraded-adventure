#!/bin/bash
set -e

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
DB_URL="${DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/safetrack}"

mkdir -p "$BACKUP_DIR"

echo "Backing up SafeTrack database..."
pg_dump "$DB_URL" --no-owner --compress=9 > "$BACKUP_DIR/safetrack_db_$TIMESTAMP.sql.gz"
echo "Backup created: $BACKUP_DIR/safetrack_db_$TIMESTAMP.sql.gz"
