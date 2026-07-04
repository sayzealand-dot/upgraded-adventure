import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../../common/cache/cache.service';
import { SearchService } from '../search/search.service';
import { RealtimeGateway } from '../../common/realtime/realtime.gateway';
import { CreateReportDto, ReportQueryDto } from './dto/report.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ReportsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private cache: CacheService,
    private searchService: SearchService,
    private realtimeGateway: RealtimeGateway,
  ) {}

  async create(dto: CreateReportDto, userId: string) {
    const report = await this.prisma.report.create({
      data: {
        title: dto.title,
        type: dto.type,
        description: dto.description,
        incidentId: dto.incidentId,
        authorId: userId,
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true } },
        incident: { select: { id: true, title: true } },
      },
    });

    await this.auditService.log({
      action: 'CREATE',
      entity: 'Report',
      entityId: report.id,
      userId,
      metadata: { title: report.title, type: report.type },
    });

    this.searchService.indexReport(report.id).catch(() => {});
    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitToAll('report:created', report);

    return report;
  }

  async findAll(query: ReportQueryDto) {
    const { page = 1, limit = 20, type, status, search } = query;

    const where: Prisma.ReportWhereInput = { deletedAt: null };

    if (type) where.type = type;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        include: {
          author: { select: { id: true, firstName: true, lastName: true, email: true } },
          incident: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.report.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    const report = await this.prisma.report.findFirst({
      where: { id, deletedAt: null },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
        incident: true,
      },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return report;
  }

  async update(id: string, dto: Partial<CreateReportDto>, userId: string) {
    const report = await this.prisma.report.findFirst({ where: { id, deletedAt: null } });
    if (!report) {
      throw new NotFoundException('Report not found');
    }

    const updated = await this.prisma.report.update({
      where: { id },
      data: dto,
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true } },
        incident: { select: { id: true, title: true } },
      },
    });

    await this.auditService.log({
      action: 'UPDATE',
      entity: 'Report',
      entityId: id,
      userId,
      metadata: { changes: Object.keys(dto) },
    });

    this.searchService.indexReport(id).catch(() => {});
    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitToAll('report:updated', updated);

    return updated;
  }

  async remove(id: string, userId: string) {
    const report = await this.prisma.report.findFirst({ where: { id, deletedAt: null } });
    if (!report) {
      throw new NotFoundException('Report not found');
    }

    await this.prisma.report.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.auditService.log({
      action: 'DELETE',
      entity: 'Report',
      entityId: id,
      userId,
    });

    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');
  }

  async generateReport(id: string, userId: string) {
    const report = await this.prisma.report.findFirst({ where: { id, deletedAt: null } });
    if (!report) {
      throw new NotFoundException('Report not found');
    }

    const updated = await this.prisma.report.update({
      where: { id },
      data: {
        status: 'GENERATING',
        generatedAt: new Date(),
      },
    });

    await this.auditService.log({
      action: 'UPDATE',
      entity: 'Report',
      entityId: id,
      userId,
      metadata: { action: 'generate_report' },
    });

    return updated;
  }
}
