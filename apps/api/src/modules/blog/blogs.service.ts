import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { CreateBlogPostDto, UpdateBlogPostDto, BlogQueryDto } from './dto/blog.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class BlogsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateBlogPostDto, authorId: string) {
    const slug = this.generateSlug(dto.title);

    return this.prisma.blogPost.create({
      data: {
        title: dto.title,
        slug,
        content: dto.content,
        excerpt: dto.excerpt,
        coverImage: dto.coverImage,
        tags: dto.tags || [],
        authorId,
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
      },
    });
  }

  async findAll(query: BlogQueryDto) {
    const { page = 1, limit = 20, search, published, authorId, tag, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const where: Prisma.BlogPostWhereInput = { deletedAt: null };

    if (published !== undefined) where.published = published;
    if (authorId) where.authorId = authorId;
    if (tag) where.tags = { has: tag };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { excerpt: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }

    const orderBy: Prisma.BlogPostOrderByWithRelationInput = {};
    const validSortFields = ['createdAt', 'updatedAt', 'publishedAt', 'title'];
    const field = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    orderBy[field as keyof Prisma.BlogPostOrderByWithRelationInput] = sortOrder;

    const [data, total] = await Promise.all([
      this.prisma.blogPost.findMany({
        where,
        include: {
          author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.blogPost.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    const post = await this.prisma.blogPost.findFirst({
      where: { id, deletedAt: null },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
      },
    });

    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    return post;
  }

  async findBySlug(slug: string) {
    const post = await this.prisma.blogPost.findFirst({
      where: { slug, deletedAt: null, published: true },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
      },
    });

    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    return post;
  }

  async update(id: string, dto: UpdateBlogPostDto) {
    const post = await this.prisma.blogPost.findFirst({ where: { id, deletedAt: null } });
    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    const data: any = { ...dto };
    if (dto.title) {
      data.slug = this.generateSlug(dto.title);
    }

    return this.prisma.blogPost.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
      },
    });
  }

  async remove(id: string) {
    const post = await this.prisma.blogPost.findFirst({ where: { id, deletedAt: null } });
    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    await this.prisma.blogPost.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async publish(id: string) {
    const post = await this.prisma.blogPost.findFirst({ where: { id, deletedAt: null } });
    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    return this.prisma.blogPost.update({
      where: { id },
      data: { published: true, publishedAt: post.publishedAt || new Date() },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
      },
    });
  }

  async unpublish(id: string) {
    const post = await this.prisma.blogPost.findFirst({ where: { id, deletedAt: null } });
    if (!post) {
      throw new NotFoundException('Blog post not found');
    }

    return this.prisma.blogPost.update({
      where: { id },
      data: { published: false },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
      },
    });
  }

  private generateSlug(title: string): string {
    const base = title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 100);

    const suffix = Math.random().toString(36).substring(2, 6);
    return `${base}-${suffix}`;
  }
}
