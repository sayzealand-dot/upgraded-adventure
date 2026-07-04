#!/bin/bash
set -e

echo "Seeding SafeTrack database..."

cd "$(dirname "$0")/../apps/api"

if ! command -v npx &>/dev/null; then
  echo "Error: npx not found. Ensure Node.js is installed." >&2
  exit 1
fi

npx prisma migrate deploy
npx prisma db seed

echo "Database seeded successfully."
