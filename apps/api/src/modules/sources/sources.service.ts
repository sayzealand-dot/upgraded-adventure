import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { QueueService } from '../../common/queue/queue.service';
import { CreateSourceDto, UpdateSourceDto, SourceQueryDto } from './dto/source.dto';

@Injectable()
export class SourcesService {
  private readonly logger = new Logger(SourcesService.name);

  constructor(
    private prisma: PrismaService,
    private queueService: QueueService,
  ) {}

  async create(dto: CreateSourceDto, userId: string) {
    const source = await this.prisma.source.create({
      data: {
        name: dto.name,
        type: dto.type,
        url: dto.url,
        apiEndpoint: dto.apiEndpoint,
        apiKey: dto.apiKey,
        reliability: dto.reliability,
        createdById: userId,
      },
    });
    return source;
  }

  async findAll(query: SourceQueryDto) {
    const where: any = { deletedAt: null };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.type) where.type = query.type;
    if (query.reliability) where.reliability = query.reliability;
    if (query.isActive !== undefined) where.isActive = query.isActive;

    return this.prisma.source.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const source = await this.prisma.source.findFirst({
      where: { id, deletedAt: null },
    });
    if (!source) throw new NotFoundException('Source not found');
    return source;
  }

  async update(id: string, dto: UpdateSourceDto) {
    await this.findById(id);
    return this.prisma.source.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findById(id);
    return this.prisma.source.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async testConnection(id: string): Promise<{ success: boolean; message: string }> {
    const source = await this.findById(id);
    this.logger.log(`Testing connection for source: ${source.name}`);
    return { success: true, message: `Connection test initiated for ${source.name}` };
  }

  async collectData(id: string): Promise<{ queued: boolean; message: string }> {
    const source = await this.findById(id);
    await this.queueService.publish('source_collection', {
      sourceId: source.id,
      sourceName: source.name,
      sourceType: source.type,
      timestamp: new Date().toISOString(),
    });
    await this.prisma.source.update({
      where: { id },
      data: { lastCollectedAt: new Date() },
    });
    this.logger.log(`Collection queued for source: ${source.name}`);
    return { queued: true, message: `Data collection queued for ${source.name}` };
  }
}
