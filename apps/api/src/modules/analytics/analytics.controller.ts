import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('analytics')
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('overview')
  @Roles('ANALYST', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get analytics overview' })
  getOverview() {
    return this.analyticsService.getOverview();
  }

  @Get('timeline')
  @Roles('ANALYST', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get incident timeline analytics' })
  @ApiQuery({ name: 'days', required: false, type: Number })
  getTimeline(@Query('days') days?: number) {
    return this.analyticsService.getTimeline(days || 30);
  }

  @Get('regions')
  @Roles('ANALYST', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get incidents and alerts by region' })
  getRegions() {
    return this.analyticsService.getRegions();
  }

  @Get('sources')
  @Roles('ANALYST', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get incidents by source' })
  getSources() {
    return this.analyticsService.getSources();
  }

  @Get('tags')
  @Roles('ANALYST', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get top incident tags' })
  getTags() {
    return this.analyticsService.getTags();
  }

  @Get('heatmap')
  @Roles('ANALYST', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get threat heatmap data' })
  getHeatmap() {
    return this.analyticsService.getHeatmap();
  }
}
