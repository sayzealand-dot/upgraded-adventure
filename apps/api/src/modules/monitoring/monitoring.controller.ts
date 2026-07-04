import { Controller, Get, Logger, Res } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { register, Counter, Histogram, Gauge } from 'prom-client';

@ApiTags('monitoring')
@Controller('metrics')
export class MonitoringController {
  private readonly logger = new Logger(MonitoringController.name);

  constructor() {
    if (!register.getSingleMetric('http_requests_total')) {
      new Counter({
        name: 'http_requests_total',
        help: 'Total HTTP requests',
        labelNames: ['method', 'path', 'status'],
      });

      new Histogram({
        name: 'http_request_duration_seconds',
        help: 'HTTP request duration in seconds',
        labelNames: ['method', 'path'],
        buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
      });

      new Gauge({
        name: 'active_users',
        help: 'Number of active users',
      });
    }
  }

  @Get()
  @ApiOperation({ summary: 'Prometheus metrics endpoint' })
  async getMetrics(@Res() res: Response) {
    res.set('Content-Type', register.contentType);
    res.send(await register.metrics());
  }
}
