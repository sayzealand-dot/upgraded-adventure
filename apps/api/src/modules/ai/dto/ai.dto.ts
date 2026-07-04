import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsArray } from 'class-validator';

export class AiAnalysisRequestDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  incidentId: string;
}

export class BatchAnalyzeDto {
  @ApiProperty({ type: [String], example: ['uuid-1', 'uuid-2'] })
  @IsArray()
  @IsUUID('4', { each: true })
  incidentIds: string[];
}

export class AiAnalysisResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  incidentId: string;

  @ApiProperty()
  summary: string;

  @ApiProperty()
  threatScore: number;

  @ApiProperty()
  confidenceScore: number;

  @ApiPropertyOptional()
  classification?: string;

  @ApiPropertyOptional()
  sentiment?: string;

  @ApiPropertyOptional()
  modelVersion?: string;

  @ApiPropertyOptional()
  processingTimeMs?: number;

  @ApiProperty()
  processedAt: Date;

  @ApiPropertyOptional()
  createdAt?: Date;

  @ApiPropertyOptional()
  updatedAt?: Date;
}

export class RecommendationDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  incidentId: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  priority: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  createdAt: Date;
}
