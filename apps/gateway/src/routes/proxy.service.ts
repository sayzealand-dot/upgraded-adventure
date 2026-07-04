import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createProxyMiddleware, RequestHandler } from 'http-proxy-middleware';
import * as http from 'http';
import { ProxyRoute } from './proxy-routes';

interface CircuitBreakerState {
  failures: number;
  lastFailureTime: number;
  open: boolean;
}

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);
  private readonly circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private readonly CIRCUIT_BREAKER_THRESHOLD = 5;
  private readonly CIRCUIT_BREAKER_RESET_MS = 60000;

  constructor(private readonly configService: ConfigService) {}

  createProxyForRoute(route: ProxyRoute): RequestHandler {
    const proxy = createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      ws: route.ws || false,
      timeout: 30000,
      proxyTimeout: 30000,

      on: {
        proxyReq: (proxyReq, req, _res) => {
          const user = (req as any).user;
          if (user) {
            proxyReq.setHeader('X-User-Id', user.sub || user.id);
            proxyReq.setHeader('X-User-Roles', JSON.stringify(user.roles || []));
          }
          const token = (req as any).token || req.headers.authorization;
          if (token) {
            proxyReq.setHeader('Authorization', typeof token === 'string' ? token : token[0]);
          }

          this.logger.log(`Proxying ${req.method} ${req.url} -> ${route.target}`);
        },

        proxyRes: (proxyRes, req, _res) => {
          this.recordSuccess(route.path);
          this.logger.log(`Proxy response ${proxyRes.statusCode} for ${req.method} ${req.url}`);
        },

        error: (err, req, res) => {
          this.recordFailure(route.path);

          if (this.isCircuitOpen(route.path)) {
            this.logger.warn(`Circuit breaker open for ${route.path}, rejecting request`);
            if ((res as http.ServerResponse).headersSent) {
              return;
            }
            (res as http.ServerResponse).writeHead(503, { 'Content-Type': 'application/json' });
            (res as http.ServerResponse).end(JSON.stringify({
              statusCode: 503,
              message: 'Service temporarily unavailable',
              error: 'Circuit Breaker Open',
            }));
            return;
          }

          this.logger.error(`Proxy error for ${req.url}: ${err.message}`, err.stack);

          if ((res as http.ServerResponse).headersSent) {
            return;
          }
          (res as http.ServerResponse).writeHead(502, { 'Content-Type': 'application/json' });
          (res as http.ServerResponse).end(JSON.stringify({
            statusCode: 502,
            message: 'Bad Gateway',
            error: 'Upstream service unavailable',
          }));
        },
      },
    });

    return proxy;
  }

  private recordSuccess(routePath: string): void {
    const state = this.circuitBreakers.get(routePath);
    if (state && state.failures > 0) {
      state.failures = 0;
      state.open = false;
    }
  }

  private recordFailure(routePath: string): void {
    const now = Date.now();
    let state = this.circuitBreakers.get(routePath);

    if (!state) {
      state = { failures: 0, lastFailureTime: now, open: false };
      this.circuitBreakers.set(routePath, state);
    }

    state.failures++;
    state.lastFailureTime = now;

    if (state.failures >= this.CIRCUIT_BREAKER_THRESHOLD) {
      state.open = true;
      this.logger.warn(`Circuit breaker opened for ${routePath} after ${state.failures} failures`);
    }
  }

  private isCircuitOpen(routePath: string): boolean {
    const state = this.circuitBreakers.get(routePath);
    if (!state || !state.open) {
      return false;
    }

    if (Date.now() - state.lastFailureTime > this.CIRCUIT_BREAKER_RESET_MS) {
      state.open = false;
      state.failures = 0;
      this.logger.log(`Circuit breaker reset for ${routePath}`);
      return false;
    }

    return true;
  }
}
