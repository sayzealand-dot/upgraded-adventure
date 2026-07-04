import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { FilesService } from './files.service';
import { FileUploadDto } from './dto/file.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/types/auth.types';

@ApiTags('files')
@Controller('files')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FilesController {
  constructor(private filesService: FilesService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a file' })
  upload(
    @UploadedFile() file: any,
    @Body() dto: FileUploadDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.filesService.uploadFile(file, user.sub, {
      incidentId: dto.incidentId,
      reportId: dto.reportId,
      isPublic: dto.isPublic,
      extra: dto.metadata,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get file by ID' })
  getFile(@Param('id') id: string) {
    return this.filesService.getFile(id);
  }

  @Get('incident/:incidentId')
  @ApiOperation({ summary: 'Get files by incident' })
  getFilesByIncident(@Param('incidentId') incidentId: string) {
    return this.filesService.getFilesByIncident(incidentId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a file' })
  async remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    await this.filesService.deleteFile(id, user.sub);
  }
}
