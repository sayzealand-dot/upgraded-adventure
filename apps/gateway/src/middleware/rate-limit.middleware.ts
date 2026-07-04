import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const ROUTE_LIMITS: Record<string, number> = {
  '/api/v1/auth': 5,
  '/api/v1/incidents': 100,
  '/api/v1/alerts': 60,
  '/api/v1/search': 30,
  '/api/v1/analytics': 60,
  '/api/v1/dashboard': 60,
};

const WINDOW_MS = 60000;
const DEFAULT_LIMIT = 100;

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RateLimitMiddleware.name);
  private readonly store = new Map<string, RateLimitEntry>();

  use(req: Request, res: Response, next: NextFunction): void {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const matchedRoute = Object.keys(ROUTE_LIMITS).find(route => req.path.startsWith(route));
    const limit = matchedRoute ? ROUTE_LIMITS[matchedRoute] : DEFAULT_LIMIT;

    const key = `${ip}:${matchedRoute || 'default'}`;
    const now = Date.now();
    let entry = this.store.get(key);

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + WINDOW_MS };
      this.store.set(key, entry);
    }

    entry.count++;

    const remaining = Math.max(0, limit - entry.count);
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

    res.setHeader('X-RateLimit-Limit', limit);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetSeconds);

    if (entry.count > limit) {
      this.logger.warn(`Rate limit exceeded for IP ${ip} on route ${matchedRoute || 'default'}`);

      if (!res.headersSent) {
        res.status(429).json({
          statusCode: 429,
          message: 'Too many requests',
          error: 'Rate limit exceeded',
          retryAfter: resetSeconds,
        });
      }
      return;
    }

    next();
  }
}
