import { Injectable, Logger, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../common/database/prisma.service';
import { CacheService } from '../../../common/cache/cache.service';

@Injectable()
export class RbacService {
  private readonly logger = new Logger(RbacService.name);

  constructor(
    private prisma: PrismaService,
    private cacheService: CacheService,
  ) {}

  async getUserPermissions(userId: string): Promise<string[]> {
    const cached = await this.cacheService.get<string[]>(`permissions:${userId}`);
    if (cached) {
      return cached;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        rolePermissions: {
          include: { permission: true },
        },
      },
    });

    if (!user) {
      return [];
    }

    const permissions = new Set<string>();

    if ((user.role as any).permissions && Array.isArray((user.role as any).permissions)) {
      ((user.role as any).permissions as string[]).forEach((p) => permissions.add(p));
    }

    if (user.rolePermissions) {
      user.rolePermissions.forEach((rp) => {
        if ((rp as any).permission?.name) {
          permissions.add((rp as any).permission.name);
        }
      });
    }

    const perms = Array.from(permissions);
    await this.cacheService.set(`permissions:${userId}`, perms, 300);
    return perms;
  }

  async hasPermission(userId: string, permission: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    return permissions.includes(permission) || permissions.includes('*');
  }

  async requirePermission(userId: string, permission: string): Promise<void> {
    const has = await this.hasPermission(userId, permission);
    if (!has) {
      throw new ForbiddenException(`Missing required permission: ${permission}`);
    }
  }

  async hasRole(userId: string, roleName: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    return user?.role?.name === roleName;
  }

  async getUserRole(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    return user?.role?.name || null;
  }

  async assignRole(userId: string, roleName: string): Promise<void> {
    const role = await this.prisma.role.findUnique({ where: { name: roleName } });
    if (!role) {
      throw new Error(`Role '${roleName}' not found`);
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { roleId: role.id },
    });

    await this.cacheService.del(`permissions:${userId}`);
    this.logger.log(`Assigned role '${roleName}' to user ${userId}`);
  }
}
