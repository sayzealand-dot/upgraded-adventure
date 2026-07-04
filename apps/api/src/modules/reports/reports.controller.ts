import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { CreateReportDto, ReportQueryDto } from './dto/report.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/types/auth.types';

@ApiTags('reports')
@Controller('reports')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new report' })
  create(@Body() dto: CreateReportDto, @CurrentUser() user: JwtPayload) {
    return this.reportsService.create(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'Get all reports with pagination and filters' })
  findAll(@Query() query: ReportQueryDto) {
    return this.reportsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get report by ID' })
  findById(@Param('id') id: string) {
    return this.reportsService.findById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update report' })
  update(@Param('id') id: string, @Body() dto: Partial<CreateReportDto>, @CurrentUser() user: JwtPayload) {
    return this.reportsService.update(id, dto, user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete report' })
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.reportsService.remove(id, user.sub);
  }

  @Post(':id/generate')
  @ApiOperation({ summary: 'Generate report (PDF placeholder)' })
  generateReport(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.reportsService.generateReport(id, user.sub);
  }
}
