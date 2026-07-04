#!/bin/bash
set -e

if [ -z "$1" ]; then
  echo "Usage: $0 <backup-file>"
  exit 1
fi

BACKUP_FILE="$1"
DB_URL="${DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/safetrack}"

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Error: Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

echo "Restoring SafeTrack database from $BACKUP_FILE..."

case "$BACKUP_FILE" in
  *.gz|*.gzip)
    gunzip -c "$BACKUP_FILE" | psql "$DB_URL"
    ;;
  *)
    psql "$DB_URL" < "$BACKUP_FILE"
    ;;
esac

echo "Database restored successfully."
