import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IncidentsService } from './incidents.service';
import { CreateIncidentDto, UpdateIncidentDto, IncidentQueryDto } from './dto/incident.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/types/auth.types';

@ApiTags('incidents')
@Controller('incidents')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class IncidentsController {
  constructor(private incidentsService: IncidentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new incident report' })
  create(@Body() dto: CreateIncidentDto, @CurrentUser() user: JwtPayload) {
    return this.incidentsService.create(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'Get all incidents with pagination and filters' })
  findAll(@Query() query: IncidentQueryDto) {
    return this.incidentsService.findAll(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get incident statistics' })
  getStats() {
    return this.incidentsService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get incident by ID' })
  findById(@Param('id') id: string) {
    return this.incidentsService.findById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update incident' })
  update(@Param('id') id: string, @Body() dto: UpdateIncidentDto, @CurrentUser() user: JwtPayload) {
    return this.incidentsService.update(id, dto, user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete incident' })
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.incidentsService.remove(id, user.sub);
  }

  @Post(':id/verify')
  @ApiOperation({ summary: 'Verify incident' })
  verify(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.incidentsService.verifyIncident(id, user.sub);
  }

  @Get(':id/timeline')
  @ApiOperation({ summary: 'Get incident timeline' })
  getTimeline(@Param('id') id: string) {
    return this.incidentsService.getTimeline(id);
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Add comment to incident' })
  addComment(@Param('id') id: string, @Body('content') content: string, @CurrentUser() user: JwtPayload) {
    return this.incidentsService.addComment(id, content, user.sub);
  }
}
