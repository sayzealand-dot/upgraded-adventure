import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Patch,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SourcesService } from './sources.service';
import { CreateSourceDto, UpdateSourceDto, SourceQueryDto } from './dto/source.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/types/auth.types';

@ApiTags('sources')
@Controller('sources')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SourcesController {
  constructor(private sourcesService: SourcesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new intelligence source' })
  create(@Body() dto: CreateSourceDto, @CurrentUser() user: JwtPayload) {
    return this.sourcesService.create(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List all sources' })
  findAll(@Query() query: SourceQueryDto) {
    return this.sourcesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get source by ID' })
  findById(@Param('id') id: string) {
    return this.sourcesService.findById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a source' })
  update(@Param('id') id: string, @Body() dto: UpdateSourceDto) {
    return this.sourcesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a source' })
  async remove(@Param('id') id: string) {
    await this.sourcesService.remove(id);
  }

  @Post(':id/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test source connection' })
  testConnection(@Param('id') id: string) {
    return this.sourcesService.testConnection(id);
  }

  @Post(':id/collect')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Trigger data collection from source' })
  collectData(@Param('id') id: string) {
    return this.sourcesService.collectData(id);
  }
}
