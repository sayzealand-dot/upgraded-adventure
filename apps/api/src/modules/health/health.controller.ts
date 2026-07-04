import { Controller, Get, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../../common/database/prisma.service';
import { CacheService } from '../../common/cache/cache.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    private prisma: PrismaService,
    private cache: CacheService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Health check endpoint for K8s probes' })
  async check() {
    const status: Record<string, string> = {};

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      status.database = 'healthy';
    } catch {
      status.database = 'unhealthy';
    }

    status.redis = (await this.cache.exists('health:ping')) ? 'healthy' : 'degraded';

    const allHealthy = Object.values(status).every((s) => s === 'healthy' || s === 'degraded');

    return {
      status: allHealthy ? 'healthy' : 'degraded',
      service: 'safetrack-api',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      checks: status,
    };
  }
}
