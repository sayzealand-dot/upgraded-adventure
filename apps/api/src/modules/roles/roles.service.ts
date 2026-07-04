import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto';

@Injectable()
export class RolesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async findAll() {
    const roles = await this.prisma.role.findMany({
      include: {
        _count: { select: { users: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return { data: roles };
  }

  async findById(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true } },
        users: { select: { id: true, firstName: true, lastName: true, email: true, isActive: true } },
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  async create(dto: CreateRoleDto, userId: string) {
    const role = await this.prisma.role.create({
      data: {
        name: dto.name,
        description: dto.description,
        permissions: dto.permissions ?? [],
      },
    });

    await this.auditService.log({
      action: 'CREATE',
      entity: 'Role',
      entityId: role.id,
      userId,
      metadata: { name: role.name },
    });

    return role;
  }

  async update(id: string, dto: UpdateRoleDto, userId: string) {
    const existing = await this.prisma.role.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Role not found');
    }

    const role = await this.prisma.role.update({
      where: { id },
      data: {
        ...dto,
        permissions: dto.permissions ?? undefined,
      },
    });

    await this.auditService.log({
      action: 'UPDATE',
      entity: 'Role',
      entityId: id,
      userId,
      metadata: { changes: Object.keys(dto) },
    });

    return role;
  }

  async remove(id: string, userId: string) {
    const existing = await this.prisma.role.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });

    if (!existing) {
      throw new NotFoundException('Role not found');
    }

    if (existing._count.users > 0) {
      throw new NotFoundException('Cannot delete role with assigned users');
    }

    await this.prisma.role.delete({ where: { id } });

    await this.auditService.log({
      action: 'DELETE',
      entity: 'Role',
      entityId: id,
      userId,
      metadata: { name: existing.name },
    });
  }
}
