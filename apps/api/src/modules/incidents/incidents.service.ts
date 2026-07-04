import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../../common/cache/cache.service';
import { SearchService } from '../search/search.service';
import { RealtimeGateway } from '../../common/realtime/realtime.gateway';
import { CreateIncidentDto, UpdateIncidentDto, IncidentQueryDto } from './dto/incident.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class IncidentsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private cache: CacheService,
    private searchService: SearchService,
    private realtimeGateway: RealtimeGateway,
  ) {}

  async create(dto: CreateIncidentDto, userId: string) {
    const incident = await this.prisma.incident.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        severity: dto.severity || 'MEDIUM',
        incidentDate: dto.incidentDate ? new Date(dto.incidentDate) : new Date(),
        location: dto.location,
        latitude: dto.latitude,
        longitude: dto.longitude,
        address: dto.address,
        city: dto.city,
        region: dto.region,
        source: dto.source,
        sourceType: dto.sourceType,
        sourceReliability: dto.sourceReliability,
        tags: dto.tags || [],
        reportedById: userId,
        assignedToId: dto.assignedToId,
      },
      include: {
        reportedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    await this.auditService.log({
      action: 'CREATE',
      entity: 'Incident',
      entityId: incident.id,
      userId,
      metadata: { title: incident.title, severity: incident.severity },
    });

    this.searchService.indexIncident(incident.id).catch(() => {});
    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitToAll('incident:created', incident);

    return incident;
  }

  async findAll(query: IncidentQueryDto) {
    const { page = 1, limit = 20, status, severity, category, search, region, startDate, endDate, sortBy = 'incidentDate', sortOrder = 'desc', assignedToId } = query;

    const where: Prisma.IncidentWhereInput = { deletedAt: null };

    if (status) where.status = status;
    if (severity) where.severity = severity;
    if (category) where.category = category;
    if (region) where.region = region;
    if (assignedToId) where.assignedToId = assignedToId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { tags: { has: search } },
      ];
    }
    if (startDate || endDate) {
      where.incidentDate = {};
      if (startDate) where.incidentDate.gte = new Date(startDate);
      if (endDate) where.incidentDate.lte = new Date(endDate);
    }

    const orderBy: Prisma.IncidentOrderByWithRelationInput = {};
    const validSortFields = ['incidentDate', 'createdAt', 'severity', 'title', 'status'];
    const field = validSortFields.includes(sortBy) ? sortBy : 'incidentDate';
    orderBy[field as keyof Prisma.IncidentOrderByWithRelationInput] = sortOrder;

    const [data, total] = await Promise.all([
      this.prisma.incident.findMany({
        where,
        include: {
          reportedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
          _count: { select: { attachments: true, alerts: true, reports: true } },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.incident.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { id, deletedAt: null },
      include: {
        reportedBy: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
        timeline: { include: { user: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } },
        comments: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } }, orderBy: { createdAt: 'desc' } },
        aiAnalysis: true,
        attachments: { where: { deletedAt: null } },
        alerts: true,
        reports: { where: { deletedAt: null } },
        _count: { select: { attachments: true, alerts: true, reports: true, comments: true } },
      },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return incident;
  }

  async update(id: string, dto: UpdateIncidentDto, userId: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id, deletedAt: null } });
    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    const updated = await this.prisma.incident.update({
      where: { id },
      data: {
        ...dto,
        incidentDate: dto.incidentDate ? new Date(dto.incidentDate) : undefined,
      },
      include: {
        reportedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    await this.auditService.log({
      action: 'UPDATE',
      entity: 'Incident',
      entityId: id,
      userId,
      metadata: { changes: Object.keys(dto) },
    });

    this.searchService.indexIncident(id).catch(() => {});
    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitIncidentUpdate(id, updated);

    return updated;
  }

  async remove(id: string, userId: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id, deletedAt: null } });
    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    await this.prisma.incident.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.auditService.log({
      action: 'DELETE',
      entity: 'Incident',
      entityId: id,
      userId,
    });

    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitIncidentUpdate(id, { id, deletedAt: new Date() });
  }

  async verifyIncident(id: string, userId: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id, deletedAt: null } });
    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    const updated = await this.prisma.incident.update({
      where: { id },
      data: {
        isVerified: true,
        verifiedBy: userId,
        verifiedAt: new Date(),
        status: 'VERIFIED',
      },
    });

    await this.auditService.log({
      action: 'APPROVE',
      entity: 'Incident',
      entityId: id,
      userId,
    });

    this.searchService.indexIncident(id).catch(() => {});
    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitIncidentUpdate(id, updated);
    return updated;
  }

  async addComment(incidentId: string, content: string, userId: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id: incidentId, deletedAt: null } });
    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    const comment = await this.prisma.incidentComment.create({
      data: { incidentId, content, userId },
      include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });

    await this.prisma.incidentTimeline.create({
      data: { incidentId, action: 'COMMENT_ADDED', description: `Comment added by ${comment.user.firstName} ${comment.user.lastName}`, userId },
    });

    this.realtimeGateway.emitIncidentUpdate(incidentId, { type: 'new_comment', comment });
    return comment;
  }

  async getStats() {
    const [total, byStatus, bySeverity, byCategory, recentTrend] = await Promise.all([
      this.prisma.incident.count({ where: { deletedAt: null } }),
      this.prisma.incident.groupBy({ by: ['status'], _count: true, where: { deletedAt: null } }),
      this.prisma.incident.groupBy({ by: ['severity'], _count: true, where: { deletedAt: null } }),
      this.prisma.incident.groupBy({ by: ['category'], _count: true, where: { deletedAt: null } }),
      this.prisma.incident.findMany({
        where: { deletedAt: null, incidentDate: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        orderBy: { incidentDate: 'asc' },
        select: { incidentDate: true, severity: true, id: true },
      }),
    ]);

    return { total, byStatus, bySeverity, byCategory, recentTrend };
  }

  async getTimeline(incidentId: string) {
    return this.prisma.incidentTimeline.findMany({
      where: { incidentId },
      include: { user: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
