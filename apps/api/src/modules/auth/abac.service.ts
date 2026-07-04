import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/database/prisma.service';
import { CacheService } from '../../../common/cache/cache.service';

interface AbacContext {
  user: {
    id: string;
    role: string;
    organization: string;
    department?: string;
    clearanceLevel?: string;
    region?: string;
  };
  resource: {
    type: string;
    ownerId?: string;
    organization?: string;
    classification?: string;
    region?: string;
  };
  action: string;
  environment?: {
    ipAddress?: string;
    timeOfDay?: number;
    dayOfWeek?: number;
    deviceType?: string;
    geoLocation?: string;
  };
}

interface AbacPolicy {
  effect: 'ALLOW' | 'DENY';
  condition: (ctx: AbacContext) => boolean;
  priority: number;
}

@Injectable()
export class AbacService {
  private readonly logger = new Logger(AbacService.name);
  private policies: AbacPolicy[] = [];

  constructor(
    private prisma: PrismaService,
    private cacheService: CacheService,
  ) {
    this.initializeDefaultPolicies();
  }

  private initializeDefaultPolicies(): void {
    this.policies.push(
      {
        effect: 'DENY',
        priority: 100,
        condition: (ctx) => ctx.resource.classification === 'TOP_SECRET' && ctx.user.clearanceLevel !== 'TS',
      },
      {
        effect: 'ALLOW',
        priority: 50,
        condition: (ctx) => ctx.resource.ownerId === ctx.user.id,
      },
      {
        effect: 'ALLOW',
        priority: 40,
        condition: (ctx) => ctx.resource.organization === ctx.user.organization && ctx.action === 'READ',
      },
      {
        effect: 'DENY',
        priority: 30,
        condition: (ctx) => {
          if (!ctx.environment?.timeOfDay) return false;
          const hour = new Date(ctx.environment.timeOfDay).getHours();
          return hour < 6 || hour > 22;
        },
      },
      {
        effect: 'DENY',
        priority: 20,
        condition: (ctx) => {
          if (!ctx.environment?.geoLocation) return false;
          const restrictedRegions = ['SANCTIONED_COUNTRY_A', 'SANCTIONED_COUNTRY_B'];
          return restrictedRegions.includes(ctx.environment.geoLocation);
        },
      },
    );
  }

  async authorize(ctx: AbacContext): Promise<boolean> {
    const sorted = [...this.policies].sort((a, b) => b.priority - a.priority);

    for (const policy of sorted) {
      try {
        if (policy.condition(ctx)) {
          return policy.effect === 'ALLOW';
        }
      } catch (error) {
        this.logger.warn(`ABAC policy evaluation error: ${error.message}`);
      }
    }

    return false;
  }

  addPolicy(policy: AbacPolicy): void {
    this.policies.push(policy);
  }

  async checkAccess(userId: string, resourceType: string, action: string, resourceCtx?: Partial<AbacContext['resource']>): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user) {
      return false;
    }

    const ctx: AbacContext = {
      user: {
        id: user.id,
        role: (user as any).role?.name || 'VIEWER',
        organization: user.organization || '',
        clearanceLevel: (user as any).clearanceLevel,
        region: (user as any).region,
      },
      resource: {
        type: resourceType,
        ...resourceCtx,
      },
      action,
    };

    return this.authorize(ctx);
  }
}
