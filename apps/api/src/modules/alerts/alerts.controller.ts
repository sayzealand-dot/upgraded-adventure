import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';
import { CreateAlertDto, UpdateAlertDto, AlertQueryDto } from './dto/alert.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/types/auth.types';

@ApiTags('alerts')
@Controller('alerts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AlertsController {
  constructor(private alertsService: AlertsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new alert' })
  create(@Body() dto: CreateAlertDto, @CurrentUser() user: JwtPayload) {
    return this.alertsService.create(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'Get all alerts with pagination and filters' })
  findAll(@Query() query: AlertQueryDto) {
    return this.alertsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get alert by ID' })
  findById(@Param('id') id: string) {
    return this.alertsService.findById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update alert' })
  update(@Param('id') id: string, @Body() dto: UpdateAlertDto, @CurrentUser() user: JwtPayload) {
    return this.alertsService.update(id, dto, user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete alert' })
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.alertsService.remove(id, user.sub);
  }

  @Post(':id/acknowledge')
  @ApiOperation({ summary: 'Acknowledge alert' })
  acknowledge(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.alertsService.acknowledge(id, user.sub);
  }

  @Post(':id/resolve')
  @ApiOperation({ summary: 'Resolve alert' })
  resolve(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.alertsService.resolve(id, user.sub);
  }
}
