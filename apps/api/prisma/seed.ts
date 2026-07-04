import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const roles = await Promise.all(
    Object.values(UserRole).map((name) =>
      prisma.role.upsert({
        where: { name },
        update: {},
        create: {
          name,
          description: getRoleDescription(name),
          permissions: getRolePermissions(name),
        },
      }),
    ),
  );

  console.log(`Created ${roles.length} roles`);

  const adminRole = roles.find((r) => r.name === UserRole.SUPER_ADMIN)!;

  const adminPassword = await bcrypt.hash('Admin@123456', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@safetrack.io' },
    update: {},
    create: {
      email: 'admin@safetrack.io',
      username: 'admin',
      firstName: 'System',
      lastName: 'Administrator',
      passwordHash: adminPassword,
      title: 'Principal Security Architect',
      organization: 'SafeTrack Enterprise',
      isVerified: true,
      roleId: adminRole.id,
    },
  });

  console.log(`Created admin user: ${admin.email}`);

  const settings = [
    { key: 'site_name', value: '"SafeTrack Enterprise"', category: 'general', description: 'Platform name' },
    { key: 'site_description', value: '"Security Intelligence Platform for Somalia"', category: 'general', description: 'Platform description' },
    { key: 'alert_default_expiry', value: '24', category: 'alerts', description: 'Default alert expiry in hours' },
    { key: 'incident_auto_verify', value: 'false', category: 'incidents', description: 'Auto-verify incidents from trusted sources' },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting as any,
    });
  }

  console.log(`Created ${settings.length} settings`);
  console.log('Database seeded successfully!');
  console.log('');
  console.log('Admin credentials:');
  console.log('  Email: admin@safetrack.io');
  console.log('  Password: Admin@123456');
}

function getRoleDescription(role: UserRole): string {
  const descriptions: Record<UserRole, string> = {
    SUPER_ADMIN: 'Full system access with all permissions',
    ADMIN: 'Administrative access with user management',
    ANALYST: 'Access to analytics, reports, and intelligence data',
    INTELLIGENCE_OFFICER: 'Field intelligence operations and incident reporting',
    FIELD_AGENT: 'On-the-ground incident reporting and data collection',
    VIEWER: 'Read-only access to dashboards and reports',
  };
  return descriptions[role];
}

function getRolePermissions(role: UserRole): string[] {
  const basePermissions = ['dashboard:view', 'incidents:view', 'alerts:view'];
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return ['*'];
    case UserRole.ADMIN:
      return [...basePermissions, 'users:manage', 'settings:manage', 'roles:manage', 'audit:view'];
    case UserRole.ANALYST:
      return [...basePermissions, 'analytics:view', 'reports:generate', 'incidents:verify'];
    case UserRole.INTELLIGENCE_OFFICER:
      return [...basePermissions, 'incidents:create', 'incidents:update', 'sources:view'];
    case UserRole.FIELD_AGENT:
      return ['incidents:create', 'incidents:view'];
    case UserRole.VIEWER:
      return basePermissions;
    default:
      return basePermissions;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
