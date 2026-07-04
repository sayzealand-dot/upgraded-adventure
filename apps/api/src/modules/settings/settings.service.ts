import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { UpdateSettingDto } from './dto/setting.dto';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async get(key: string) {
    const setting = await this.prisma.setting.findUnique({
      where: { key },
    });

    if (!setting) {
      throw new NotFoundException(`Setting '${key}' not found`);
    }

    return setting;
  }

  async set(key: string, value: any, category = 'general', description?: string) {
    return this.prisma.setting.upsert({
      where: { key },
      update: { value, category, description },
      create: { key, value, category, description },
    });
  }

  async getAll(category?: string) {
    const where = category ? { category } : {};
    return this.prisma.setting.findMany({
      where,
      orderBy: { key: 'asc' },
    });
  }

  async update(key: string, dto: UpdateSettingDto) {
    const existing = await this.prisma.setting.findUnique({
      where: { key },
    });

    if (!existing) {
      throw new NotFoundException(`Setting '${key}' not found`);
    }

    const data: any = { value: dto.value };
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.description !== undefined) data.description = dto.description;

    return this.prisma.setting.update({
      where: { key },
      data,
    });
  }
}
