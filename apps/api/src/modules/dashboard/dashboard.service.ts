import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { CacheService } from '../../common/cache/cache.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private cache: CacheService,
  ) {}

  async getStats() {
    const cacheKey = 'dashboard:stats';
    const cached = await this.cache.get<any>(cacheKey);
    if (cached) return cached;

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      incidentsByStatus,
      incidentsBySeverity,
      incidentsByCategory,
      alertsBySeverity,
      recentIncidents,
      userOnlineCount,
      incidentTrend,
      totalAlerts,
      totalUsers,
      totalReports,
    ] = await Promise.all([
      this.prisma.incident.groupBy({ by: ['status'], _count: true, where: { deletedAt: null } }),
      this.prisma.incident.groupBy({ by: ['severity'], _count: true, where: { deletedAt: null } }),
      this.prisma.incident.groupBy({ by: ['category'], _count: true, where: { deletedAt: null } }),
      this.prisma.alert.groupBy({ by: ['severity'], _count: true }),
      this.prisma.incident.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          reportedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      }),
      this.cache.smembers('online_users').then((members) => members.length),
      this.prisma.incident.findMany({
        where: { deletedAt: null, incidentDate: { gte: thirtyDaysAgo } },
        orderBy: { incidentDate: 'asc' },
        select: { incidentDate: true, severity: true, id: true },
      }),
      this.prisma.alert.count(),
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.report.count({ where: { deletedAt: null } }),
    ]);

    const stats = {
      incidentsByStatus,
      incidentsBySeverity,
      incidentsByCategory,
      alertsBySeverity,
      recentIncidents,
      userOnlineCount,
      incidentTrend,
      totalAlerts,
      totalUsers,
      totalReports,
    };

    await this.cache.set(cacheKey, stats, 300);
    return stats;
  }

  async getWidgets(userId: string) {
    return this.prisma.dashboardWidget.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
    });
  }

  async saveWidget(userId: string, data: { type: string; title: string; config?: any; position?: number }) {
    return this.prisma.dashboardWidget.create({
      data: {
        userId,
        type: data.type,
        title: data.title,
        config: data.config || {},
        position: data.position || 0,
      },
    });
  }

  async updateWidget(id: string, userId: string, data: { title?: string; config?: any; position?: number }) {
    const widget = await this.prisma.dashboardWidget.findFirst({ where: { id, userId } });
    if (!widget) {
      throw new NotFoundException('Widget not found');
    }

    return this.prisma.dashboardWidget.update({
      where: { id },
      data,
    });
  }

  async removeWidget(id: string, userId: string) {
    const widget = await this.prisma.dashboardWidget.findFirst({ where: { id, userId } });
    if (!widget) {
      throw new NotFoundException('Widget not found');
    }

    return this.prisma.dashboardWidget.delete({ where: { id } });
  }
}
