import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BlogsService } from './blogs.service';
import { CreateBlogPostDto, UpdateBlogPostDto, BlogQueryDto } from './dto/blog.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/types/auth.types';

@ApiTags('blogs')
@Controller('blogs')
export class BlogsController {
  constructor(private blogsService: BlogsService) {}

  @Get()
  @ApiOperation({ summary: 'Get published blog posts (public)' })
  findAllPublic(@Query() query: BlogQueryDto) {
    return this.blogsService.findAll({ ...query, published: true });
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get published blog post by slug (public)' })
  findBySlug(@Param('slug') slug: string) {
    return this.blogsService.findBySlug(slug);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a blog post' })
  create(@Body() dto: CreateBlogPostDto, @CurrentUser() user: JwtPayload) {
    return this.blogsService.create(dto, user.sub);
  }

  @Get('admin/all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all blog posts (admin)' })
  findAllAdmin(@Query() query: BlogQueryDto) {
    return this.blogsService.findAll(query);
  }

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get blog post by ID (admin)' })
  findById(@Param('id') id: string) {
    return this.blogsService.findById(id);
  }

  @Put('admin/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a blog post' })
  update(@Param('id') id: string, @Body() dto: UpdateBlogPostDto) {
    return this.blogsService.update(id, dto);
  }

  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft delete a blog post' })
  remove(@Param('id') id: string) {
    return this.blogsService.remove(id);
  }

  @Post('admin/:id/publish')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish a blog post' })
  publish(@Param('id') id: string) {
    return this.blogsService.publish(id);
  }

  @Post('admin/:id/unpublish')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unpublish a blog post' })
  unpublish(@Param('id') id: string) {
    return this.blogsService.unpublish(id);
  }
}
