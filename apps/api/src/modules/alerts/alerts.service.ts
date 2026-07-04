import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../../common/cache/cache.service';
import { SearchService } from '../search/search.service';
import { RealtimeGateway } from '../../common/realtime/realtime.gateway';
import { CreateAlertDto, UpdateAlertDto, AlertQueryDto } from './dto/alert.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class AlertsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private cache: CacheService,
    private searchService: SearchService,
    private realtimeGateway: RealtimeGateway,
  ) {}

  async create(dto: CreateAlertDto, userId: string) {
    const alert = await this.prisma.alert.create({
      data: {
        title: dto.title,
        description: dto.description,
        severity: dto.severity,
        userId,
      },
    });

    await this.auditService.log({
      action: 'CREATE',
      entity: 'Alert',
      entityId: alert.id,
      userId,
      metadata: { title: alert.title, severity: alert.severity },
    });

    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitNewAlert(alert);

    return alert;
  }

  async findAll(query: AlertQueryDto) {
    const { page = 1, limit = 20, severity, status, search } = query;

    const where: Prisma.AlertWhereInput = {};

    if (severity) where.severity = severity;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.alert.findMany({
        where,
        include: {
          incident: { select: { id: true, title: true } },
          user: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.alert.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    const alert = await this.prisma.alert.findUnique({
      where: { id },
      include: {
        incident: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    return alert;
  }

  async update(id: string, dto: UpdateAlertDto, userId: string) {
    const alert = await this.prisma.alert.findUnique({ where: { id } });
    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    const updated = await this.prisma.alert.update({
      where: { id },
      data: dto,
    });

    await this.auditService.log({
      action: 'UPDATE',
      entity: 'Alert',
      entityId: id,
      userId,
      metadata: { changes: Object.keys(dto) },
    });

    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitNewAlert(updated);

    return updated;
  }

  async remove(id: string, userId: string) {
    const alert = await this.prisma.alert.findUnique({ where: { id } });
    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    await this.prisma.alert.delete({ where: { id } });

    await this.auditService.log({
      action: 'DELETE',
      entity: 'Alert',
      entityId: id,
      userId,
    });

    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');
  }

  async acknowledge(id: string, userId: string) {
    const alert = await this.prisma.alert.findUnique({ where: { id } });
    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    const updated = await this.prisma.alert.update({
      where: { id },
      data: {
        status: 'ACKNOWLEDGED',
        acknowledgedAt: new Date(),
        assignedToId: userId,
      },
    });

    await this.auditService.log({
      action: 'UPDATE',
      entity: 'Alert',
      entityId: id,
      userId,
      metadata: { action: 'acknowledge' },
    });

    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitNewAlert(updated);

    return updated;
  }

  async resolve(id: string, userId: string) {
    const alert = await this.prisma.alert.findUnique({ where: { id } });
    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    const updated = await this.prisma.alert.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
      },
    });

    await this.auditService.log({
      action: 'UPDATE',
      entity: 'Alert',
      entityId: id,
      userId,
      metadata: { action: 'resolve' },
    });

    await this.cache.delPattern('dashboard:*');
    await this.cache.delPattern('analytics:*');

    this.realtimeGateway.emitNewAlert(updated);

    return updated;
  }
}
