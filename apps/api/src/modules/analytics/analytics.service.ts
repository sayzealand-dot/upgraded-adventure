import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { CacheService } from '../../common/cache/cache.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class AnalyticsService {
  constructor(
    private prisma: PrismaService,
    private cache: CacheService,
  ) {}

  async getOverview() {
    const cacheKey = 'analytics:overview';
    const cached = await this.cache.get<any>(cacheKey);
    if (cached) return cached;

    const [
      totalIncidents,
      totalAlerts,
      totalUsers,
      totalReports,
      incidentsByStatus,
      incidentsBySeverity,
      alertsBySeverity,
      avgResponseTime,
    ] = await Promise.all([
      this.prisma.incident.count({ where: { deletedAt: null } }),
      this.prisma.alert.count(),
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.report.count({ where: { deletedAt: null } }),
      this.prisma.incident.groupBy({ by: ['status'], _count: true, where: { deletedAt: null } }),
      this.prisma.incident.groupBy({ by: ['severity'], _count: true, where: { deletedAt: null } }),
      this.prisma.alert.groupBy({ by: ['severity'], _count: true }),
      this.getAverageResponseTime(),
    ]);

    const result = {
      totalIncidents,
      totalAlerts,
      totalUsers,
      totalReports,
      incidentsByStatus,
      incidentsBySeverity,
      alertsBySeverity,
      avgResponseTime,
    };

    await this.cache.set(cacheKey, result, 300);
    return result;
  }

  async getTimeline(days = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const incidents = await this.prisma.incident.findMany({
      where: { deletedAt: null, createdAt: { gte: startDate } },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true, status: true, severity: true, id: true },
    });

    const grouped = new Map<string, { date: string; total: number; byStatus: Record<string, number>; bySeverity: Record<string, number> }>();

    for (const incident of incidents) {
      const dateKey = incident.createdAt.toISOString().split('T')[0];
      if (!grouped.has(dateKey)) {
        grouped.set(dateKey, { date: dateKey, total: 0, byStatus: {}, bySeverity: {} });
      }
      const entry = grouped.get(dateKey)!;
      entry.total++;
      entry.byStatus[incident.status] = (entry.byStatus[incident.status] || 0) + 1;
      entry.bySeverity[incident.severity] = (entry.bySeverity[incident.severity] || 0) + 1;
    }

    return Array.from(grouped.values());
  }

  async getRegions() {
    const incidents = await this.prisma.incident.groupBy({
      by: ['region'],
      _count: true,
      where: { deletedAt: null, region: { not: null } },
    });

    const alerts = await this.prisma.alert.groupBy({
      by: ['region'],
      _count: true,
      where: { region: { not: null } },
    });

    return { incidents, alerts };
  }

  async getSources() {
    const incidents = await this.prisma.incident.groupBy({
      by: ['source'],
      _count: true,
      where: { deletedAt: null, source: { not: null } },
    });

    const bySourceType = await this.prisma.incident.groupBy({
      by: ['sourceType'],
      _count: true,
      where: { deletedAt: null, sourceType: { not: null } },
    });

    const byReliability = await this.prisma.incident.groupBy({
      by: ['sourceReliability'],
      _count: true,
      where: { deletedAt: null, sourceReliability: { not: null } },
    });

    return { incidents, bySourceType, byReliability };
  }

  async getTags() {
    const incidents = await this.prisma.incident.findMany({
      where: { deletedAt: null, tags: { isEmpty: false } },
      select: { tags: true },
    });

    const tagCount = new Map<string, number>();
    for (const incident of incidents) {
      for (const tag of incident.tags) {
        tagCount.set(tag, (tagCount.get(tag) || 0) + 1);
      }
    }

    const topTags = Array.from(tagCount.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    return topTags;
  }

  async getHeatmap() {
    const incidents = await this.prisma.incident.findMany({
      where: { deletedAt: null, latitude: { not: null }, longitude: { not: null } },
      select: { id: true, latitude: true, longitude: true, severity: true, title: true, incidentDate: true },
    });

    return incidents.map((i) => ({
      id: i.id,
      lat: i.latitude,
      lng: i.longitude,
      severity: i.severity,
      title: i.title,
      date: i.incidentDate,
    }));
  }

  async getUserActivity(days = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [incidents, alerts, reports] = await Promise.all([
      this.prisma.incident.groupBy({
        by: ['reportedById'],
        _count: true,
        where: { deletedAt: null, createdAt: { gte: startDate } },
      }),
      this.prisma.alert.groupBy({
        by: ['userId'],
        _count: true,
        where: { createdAt: { gte: startDate } },
      }),
      this.prisma.report.groupBy({
        by: ['authorId'],
        _count: true,
        where: { deletedAt: null, createdAt: { gte: startDate } },
      }),
    ]);

    return { incidents, alerts, reports };
  }

  private async getAverageResponseTime(): Promise<number | null> {
    const result = await this.prisma.$queryRaw<Array<{ avg: number | null }>>(
      Prisma.sql`
        SELECT AVG(
          EXTRACT(EPOCH FROM (
            COALESCE("verifiedAt", "updatedAt") - "createdAt"
          ))
        ) as avg
        FROM "Incident"
        WHERE "deletedAt" IS NULL
          AND ("verifiedAt" IS NOT NULL OR "status" IN ('VERIFIED', 'CONFIRMED', 'ACTIONED'))
      `,
    );

    return result[0]?.avg ?? null;
  }
}
