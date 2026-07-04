import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CollectionService } from './collection.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('collection')
@Controller('collection')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CollectionController {
  constructor(private collectionService: CollectionService) {}

  @Post('ingest')
  @ApiOperation({ summary: 'Manually ingest raw data for processing' })
  ingest(@Body() data: any) {
    return this.collectionService.ingestData(data);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get collection system status' })
  getStatus() {
    return this.collectionService.getStatus();
  }
}
