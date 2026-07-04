#!/bin/bash
set -e

if [ -z "$1" ]; then
  echo "Usage: $0 <email> [password]"
  exit 1
fi

EMAIL="$1"
PASSWORD="${2:-Admin123!}"

cd "$(dirname "$0")/../apps/api"

npx ts-node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();
(async () => {
  const hash = await bcrypt.hash('$PASSWORD', 12);
  const admin = await prisma.user.upsert({
    where: { email: '$EMAIL' },
    update: {},
    create: {
      email: '$EMAIL',
      username: 'admin',
      passwordHash: hash,
      role: { connect: { name: 'ADMIN' } },
      isActive: true,
      isVerified: true,
    },
  });
  console.log('Admin user created:', admin.email);
})();
"

echo "Admin created: $EMAIL"
