import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { QueueService } from '../../common/queue/queue.service';
import { SourceType, SourceReliability } from '@prisma/client';

interface CollectedData {
  sourceId: string;
  sourceName: string;
  sourceType: SourceType;
  rawData?: any;
  incidents?: Array<{
    title: string;
    description: string;
    category: string;
    incidentDate: string;
    location?: string;
    latitude?: number;
    longitude?: number;
    country?: string;
    reliability?: SourceReliability;
  }>;
  timestamp: string;
}

@Injectable()
export class CollectionService implements OnModuleInit {
  private readonly logger = new Logger(CollectionService.name);

  constructor(
    private prisma: PrismaService,
    private queueService: QueueService,
  ) {}

  async onModuleInit() {
    await this.queueService.consume('source_collection', async (msg) => {
      const data: CollectedData = JSON.parse(msg.content.toString());
      await this.processCollectedData(data);
    });
    this.logger.log('Listening on source_collection queue');
  }

  private async processCollectedData(data: CollectedData) {
    this.logger.log(`Processing data from source: ${data.sourceName}`);

    if (!data.incidents || data.incidents.length === 0) {
      this.logger.warn(`No incidents in collected data from ${data.sourceName}`);
      return;
    }

    for (const incident of data.incidents) {
      const isDuplicate = await this.checkDuplicate(incident);
      if (isDuplicate) {
        this.logger.debug(`Skipping duplicate incident: ${incident.title}`);
        continue;
      }

      await this.prisma.incident.create({
        data: {
          title: incident.title,
          description: incident.description,
          category: incident.category as any,
          incidentDate: new Date(incident.incidentDate),
          location: incident.location,
          latitude: incident.latitude,
          longitude: incident.longitude,
          country: incident.country ?? 'Somalia',
          sourceType: data.sourceType,
          sourceReliability: incident.reliability ?? SourceReliability.UNKNOWN,
          source: data.sourceName,
          reportedById: data.sourceId,
        },
      });
    }

    this.logger.log(`Processed ${data.incidents.length} incidents from ${data.sourceName}`);
  }

  private async checkDuplicate(incident: any): Promise<boolean> {
    const existing = await this.prisma.incident.findFirst({
      where: {
        title: incident.title,
        incidentDate: new Date(incident.incidentDate),
      },
    });
    return !!existing;
  }

  async ingestData(data: CollectedData): Promise<{ processed: number }> {
    await this.processCollectedData(data);
    return { processed: data.incidents?.length ?? 0 };
  }

  async getStatus() {
    const totalSources = await this.prisma.source.count({ where: { deletedAt: null } });
    const activeSources = await this.prisma.source.count({ where: { isActive: true, deletedAt: null } });
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayCollected = await this.prisma.source.count({
      where: { lastCollectedAt: { gte: todayStart } },
    });
    return {
      totalSources,
      activeSources,
      todayCollected,
      queue: 'source_collection',
      status: 'operational',
    };
  }
}
