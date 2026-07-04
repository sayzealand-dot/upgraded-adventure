import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { AiAnalysisRequestDto, BatchAnalyzeDto } from './dto/ai.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('ai')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('analyze/:incidentId')
  @ApiOperation({ summary: 'Analyze a single incident with AI' })
  analyzeIncident(@Param('incidentId') incidentId: string) {
    return this.aiService.analyzeIncident(incidentId);
  }

  @Post('batch-analyze')
  @ApiOperation({ summary: 'Batch analyze multiple incidents' })
  batchAnalyze(@Body() dto: BatchAnalyzeDto) {
    return this.aiService.batchAnalyze(dto.incidentIds);
  }

  @Get('analysis/:incidentId')
  @ApiOperation({ summary: 'Get AI analysis for an incident' })
  getAnalysis(@Param('incidentId') incidentId: string) {
    return this.aiService.getAnalysis(incidentId);
  }

  @Get('recommendations/:incidentId')
  @ApiOperation({ summary: 'Get AI-generated recommendations for an incident' })
  getRecommendations(@Param('incidentId') incidentId: string) {
    return this.aiService.getRecommendations(incidentId);
  }
}
