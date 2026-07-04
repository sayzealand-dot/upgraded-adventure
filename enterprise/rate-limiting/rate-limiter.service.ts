import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface RateLimitConfig {
  points: number;
  duration: number;
  blockDuration: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
}

@Injectable()
export class EnterpriseRateLimiterService {
  private readonly logger = new Logger(EnterpriseRateLimiterService.name);
  private redisClient: any;
  private initialized = false;

  private readonly defaultLimits: Record<string, RateLimitConfig> = {
    global: { points: 1000, duration: 60, blockDuration: 120 },
    user: { points: 100, duration: 60, blockDuration: 60 },
    ip: { points: 50, duration: 60, blockDuration: 120 },
    organization: { points: 500, duration: 60, blockDuration: 120 },
    endpoint: { points: 200, duration: 60, blockDuration: 60 },
  };

  private readonly premiumLimits: Record<string, RateLimitConfig> = {
    global: { points: 5000, duration: 60, blockDuration: 60 },
    user: { points: 500, duration: 60, blockDuration: 30 },
    ip: { points: 200, duration: 60, blockDuration: 60 },
    organization: { points: 2500, duration: 60, blockDuration: 60 },
    endpoint: { points: 1000, duration: 60, blockDuration: 30 },
  };

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    try {
      const { default: Redis } = await import('ioredis');
      this.redisClient = new Redis({
        host: this.configService.get<string>('REDIS_HOST', 'redis'),
        port: this.configService.get<number>('REDIS_PORT', 6379),
        password: this.configService.get<string>('REDIS_PASSWORD'),
        enableOfflineQueue: false,
        maxRetriesPerRequest: 3,
      });

      this.redisClient.on('connect', () => {
        this.initialized = true;
        this.logger.log('Rate limiter connected to Redis');
      });
    } catch (error) {
      this.logger.warn(`Redis unavailable for rate limiting, using in-memory fallback: ${error.message}`);
      this.initialized = false;
    }
  }

  async checkRateLimit(
    key: string,
    type: keyof typeof this.defaultLimits,
    isPremium: boolean = false,
    customPoints?: number,
  ): Promise<RateLimitResult> {
    const config = this.getConfig(type, isPremium, customPoints);
    const now = Math.floor(Date.now() / 1000);
    const windowKey = `ratelimit:${type}:${key}`;
    const blockKey = `ratelimit:blocked:${type}:${key}`;

    if (this.initialized && this.redisClient) {
      return this.checkRedis(windowKey, blockKey, config, now);
    }

    return this.checkInMemory(windowKey, blockKey, config, now);
  }

  private async checkRedis(
    windowKey: string,
    blockKey: string,
    config: RateLimitConfig,
    now: number,
  ): Promise<RateLimitResult> {
    const blocked = await this.redisClient.get(blockKey);
    if (blocked) {
      const ttl = await this.redisClient.ttl(blockKey);
      return {
        allowed: false,
        remaining: 0,
        resetTime: now + ttl,
        retryAfter: ttl,
      };
    }

    const current = await this.redisClient.incr(windowKey);
    if (current === 1) {
      await this.redisClient.expire(windowKey, config.duration);
    }

    if (current > config.points) {
      await this.redisClient.setex(blockKey, config.blockDuration, '1');
      return {
        allowed: false,
        remaining: 0,
        resetTime: now + config.blockDuration,
        retryAfter: config.blockDuration,
      };
    }

    const ttl = await this.redisClient.ttl(windowKey);
    return {
      allowed: true,
      remaining: Math.max(0, config.points - current),
      resetTime: now + Math.max(0, ttl),
    };
  }

  private inMemoryStore: Map<string, { count: number; resetAt: number; blockedUntil: number }> = new Map();

  private checkInMemory(
    windowKey: string,
    blockKey: string,
    config: RateLimitConfig,
    now: number,
  ): RateLimitResult {
    const blocked = this.inMemoryStore.get(blockKey);
    if (blocked && blocked.blockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: blocked.blockedUntil,
        retryAfter: blocked.blockedUntil - now,
      };
    }

    const entry = this.inMemoryStore.get(windowKey) || { count: 0, resetAt: now + config.duration, blockedUntil: 0 };

    if (entry.resetAt < now) {
      entry.count = 0;
      entry.resetAt = now + config.duration;
    }

    entry.count++;

    if (entry.count > config.points) {
      entry.blockedUntil = now + config.blockDuration;
      this.inMemoryStore.set(blockKey, entry);
      return {
        allowed: false,
        remaining: 0,
        resetTime: now + config.blockDuration,
        retryAfter: config.blockDuration,
      };
    }

    this.inMemoryStore.set(windowKey, entry);

    return {
      allowed: true,
      remaining: Math.max(0, config.points - entry.count),
      resetTime: entry.resetAt,
    };
  }

  private getConfig(type: keyof typeof this.defaultLimits, isPremium: boolean, customPoints?: number): RateLimitConfig {
    const limits = isPremium ? this.premiumLimits : this.defaultLimits;
    const config = { ...limits[type] || limits.global };

    if (customPoints) {
      config.points = customPoints;
    }

    return config;
  }

  async getUsageStats(): Promise<any> {
    if (!this.initialized || !this.redisClient) {
      return { status: 'in-memory', message: 'Rate limiter using fallback storage' };
    }

    const keys = await this.redisClient.keys('ratelimit:*');
    return {
      status: 'redis',
      activeKeys: keys.length,
      timestamp: new Date().toISOString(),
    };
  }
}
