import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private client: Redis | null = null;
  private enabled = false;

  constructor() {
    if (process.env.REDIS_DISABLED === 'true') {
      this.logger.warn('Redis is disabled via REDIS_DISABLED=true');
      return;
    }
    try {
      this.client = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
        retryStrategy: (times) => {
          if (times > 3) {
            this.logger.warn('Redis unavailable after 3 retries, disabling cache');
            this.enabled = false;
            return null;
          }
          return Math.min(times * 200, 2000);
        },
        maxRetriesPerRequest: 3,
        connectTimeout: 4000,
        lazyConnect: true,
      });

      this.client.on('connect', () => {
        this.enabled = true;
        this.logger.log('Redis connected');
      });
      this.client.on('error', (err) => {
        this.enabled = false;
        this.logger.error('Redis error', err.message);
      });
    } catch (err) {
      this.logger.warn(`Redis init failed: ${(err as Error).message}`);
    }
  }

  private isAvailable(): boolean {
    return this.enabled && this.client !== null;
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.isAvailable()) return null;
    try {
      const value = await this.client!.get(key);
      return value ? JSON.parse(value) : null;
    } catch { return null; }
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    if (!this.isAvailable()) return;
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client!.setex(key, ttlSeconds, serialized);
      } else {
        await this.client!.set(key, serialized);
      }
    } catch { /* ignore */ }
  }

  async del(key: string): Promise<void> {
    if (!this.isAvailable()) return;
    try { await this.client!.del(key); } catch { /* ignore */ }
  }

  async delPattern(pattern: string): Promise<void> {
    if (!this.isAvailable()) return;
    try {
      const keys = await this.client!.keys(pattern);
      if (keys.length > 0) {
        await this.client!.del(...keys);
      }
    } catch { /* ignore */ }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.isAvailable()) return false;
    try {
      const result = await this.client!.exists(key);
      return result === 1;
    } catch { return false; }
  }

  async ttl(key: string): Promise<number> {
    if (!this.isAvailable()) return -2;
    try { return this.client!.ttl(key); } catch { return -2; }
  }

  async incr(key: string): Promise<number> {
    if (!this.isAvailable()) return 0;
    try { return this.client!.incr(key); } catch { return 0; }
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    if (!this.isAvailable()) return 0;
    try { return this.client!.sadd(key, ...members); } catch { return 0; }
  }

  async smembers(key: string): Promise<string[]> {
    if (!this.isAvailable()) return [];
    try { return this.client!.smembers(key); } catch { return []; }
  }

  async expire(key: string, seconds: number): Promise<void> {
    if (!this.isAvailable()) return;
    try { await this.client!.expire(key, seconds); } catch { /* ignore */ }
  }
}
