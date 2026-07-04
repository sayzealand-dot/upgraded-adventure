import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ElasticsearchService } from '@nestjs/elasticsearch';
import { PrismaService } from '../../common/database/prisma.service';

@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger(SearchService.name);
  private enabled = true;
  private readonly indexNames = {
    incidents: 'safetrack-incidents',
    reports: 'safetrack-reports',
    users: 'safetrack-users',
    blogs: 'safetrack-blogs',
  };

  constructor(
    private prisma: PrismaService,
    private elasticsearchService: ElasticsearchService,
  ) {}

  async onModuleInit() {
    if (process.env.ELASTICSEARCH_DISABLED === 'true') {
      this.enabled = false;
      this.logger.warn('Elasticsearch disabled via ELASTICSEARCH_DISABLED=true');
      return;
    }
    try {
      await Promise.race([
        this.elasticsearchService.ping(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000)),
      ]);
      this.logger.log('Elasticsearch connected');
    } catch {
      this.enabled = false;
      this.logger.warn('Elasticsearch not available, search/indexing disabled');
    }
  }

  async search(
    query: string,
    type: 'incidents' | 'reports' | 'users' | 'blogs' | 'all' = 'all',
    page = 1,
    limit = 20,
  ) {
    if (!this.enabled) return { data: [], meta: { total: 0, page, limit } };

    const indices = type === 'all'
      ? Object.values(this.indexNames)
      : [this.indexNames[type]];

    try {
      const result = await this.elasticsearchService.search({
        index: indices,
        query: {
          multi_match: {
            query,
            fields: ['title^3', 'description^2', 'content', 'firstName', 'lastName', 'email'],
            fuzziness: 'AUTO',
          },
        },
        from: (page - 1) * limit,
        size: limit,
        highlight: {
          fields: {
            title: {},
            description: {},
            content: {},
          },
        },
      });

      return {
        data: result.hits.hits.map((hit: any) => ({
          id: hit._id,
          index: hit._index,
          score: hit._score,
          source: hit._source,
          highlights: hit.highlight,
        })),
        meta: {
          total: typeof result.hits.total === 'number' ? result.hits.total : (result.hits.total as any)?.value ?? 0,
          page,
          limit,
        },
      };
    } catch (error: any) {
      this.logger.error(`Search failed: ${error.message}`);
      return { data: [], meta: { total: 0, page, limit } };
    }
  }

  async indexIncident(id: string) {
    if (!this.enabled) return;
    const incident = await this.prisma.incident.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        reportedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    if (!incident) return;

    await this.elasticsearchService.index({
      index: this.indexNames.incidents,
      id: incident.id,
      document: {
        title: incident.title,
        description: incident.description,
        status: incident.status,
        severity: incident.severity,
        category: incident.category,
        location: incident.location,
        tags: incident.tags,
        assignedTo: incident.assignedTo
          ? `${incident.assignedTo.firstName} ${incident.assignedTo.lastName}`
          : null,
        reportedBy: `${incident.reportedBy.firstName} ${incident.reportedBy.lastName}`,
        createdAt: incident.createdAt,
        updatedAt: incident.updatedAt,
      },
    });
  }

  async indexReport(id: string) {
    if (!this.enabled) return;
    const report = await this.prisma.report.findUnique({
      where: { id },
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });

    if (!report) return;

    await this.elasticsearchService.index({
      index: this.indexNames.reports,
      id: report.id,
      document: {
        title: report.title,
        description: report.description,
        type: report.type,
        status: report.status,
        author: `${report.author.firstName} ${report.author.lastName}`,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
      },
    });
  }

  async indexUser(id: string) {
    if (!this.enabled) return;
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: { select: { name: true } } },
    });

    if (!user) return;

    await this.elasticsearchService.index({
      index: this.indexNames.users,
      id: user.id,
      document: {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        role: user.role.name,
        isActive: user.isActive,
      },
    });
  }

  async indexBlogPost(id: string) {
    const post = await this.prisma.blogPost.findUnique({
      where: { id },
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });

    if (!post) return;

    await this.elasticsearchService.index({
      index: this.indexNames.blogs,
      id: post.id,
      document: {
        title: post.title,
        excerpt: post.excerpt,
        content: post.content,
        tags: post.tags,
        published: post.published,
        author: `${post.author.firstName} ${post.author.lastName}`,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
      },
    });
  }

  async reindexAll() {
    this.logger.log('Starting full reindex');

    const [incidents, reports, users, blogs] = await Promise.all([
      this.prisma.incident.findMany(),
      this.prisma.report.findMany({ where: { deletedAt: null } }),
      this.prisma.user.findMany({ where: { deletedAt: null } }),
      this.prisma.blogPost.findMany({ where: { deletedAt: null } }),
    ]);

    const operations = [
      ...incidents.map((i) => this.indexIncident(i.id)),
      ...reports.map((r) => this.indexReport(r.id)),
      ...users.map((u) => this.indexUser(u.id)),
      ...blogs.map((b) => this.indexBlogPost(b.id)),
    ];

    await Promise.all(operations);

    this.logger.log(`Reindexed ${operations.length} documents`);

    return {
      indexed: operations.length,
      entities: {
        incidents: incidents.length,
        reports: reports.length,
        users: users.length,
        blogs: blogs.length,
      },
    };
  }
}
