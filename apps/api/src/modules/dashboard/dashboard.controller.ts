import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/types/auth.types';

@ApiTags('dashboard')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get dashboard aggregated statistics' })
  getStats() {
    return this.dashboardService.getStats();
  }

  @Get('widgets')
  @ApiOperation({ summary: 'Get user dashboard widgets' })
  getWidgets(@CurrentUser() user: JwtPayload) {
    return this.dashboardService.getWidgets(user.sub);
  }

  @Post('widgets')
  @ApiOperation({ summary: 'Save a new dashboard widget' })
  saveWidget(
    @Body() body: { type: string; title: string; config?: any; position?: number },
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dashboardService.saveWidget(user.sub, body);
  }
}
