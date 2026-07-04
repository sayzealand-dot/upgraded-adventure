import { INestApplication, Logger } from '@nestjs/common';
import { createProxyMiddleware } from 'http-proxy-middleware';
import * as http from 'http';
import { routes } from './proxy-routes';

const logger = new Logger('ProxyBootstrap');

interface CircuitState {
  failures: number;
  lastFailureTime: number;
  open: boolean;
}

const circuitBreakers = new Map<string, CircuitState>();
const THRESHOLD = 5;
const RESET_MS = 60000;

function recordSuccess(path: string) {
  const state = circuitBreakers.get(path);
  if (state && state.failures > 0) {
    state.failures = 0;
    state.open = false;
  }
}

function recordFailure(path: string) {
  const now = Date.now();
  let state = circuitBreakers.get(path);
  if (!state) {
    state = { failures: 0, lastFailureTime: now, open: false };
    circuitBreakers.set(path, state);
  }
  state.failures++;
  state.lastFailureTime = now;
  if (state.failures >= THRESHOLD) {
    state.open = true;
    logger.warn(`Circuit breaker opened for ${path}`);
  }
}

function isCircuitOpen(path: string): boolean {
  const state = circuitBreakers.get(path);
  if (!state || !state.open) return false;
  if (Date.now() - state.lastFailureTime > RESET_MS) {
    state.open = false;
    state.failures = 0;
    logger.log(`Circuit breaker reset for ${path}`);
    return false;
  }
  return true;
}

export function bootstrapProxies(app: INestApplication) {
  for (const route of routes) {
    const proxy = createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      ws: route.ws || false,
      pathRewrite: { '^/api/v1': '' },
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
        },
        proxyRes: (_proxyRes, req, _res) => {
          recordSuccess(route.path);
          logger.log(`Proxy ${req.method} ${req.url} -> ${route.target} [${_proxyRes.statusCode}]`);
        },
        error: (err, req, res) => {
          recordFailure(route.path);
          if (isCircuitOpen(route.path)) {
            if (!(res as http.ServerResponse).headersSent) {
              (res as http.ServerResponse).writeHead(503, { 'Content-Type': 'application/json' });
              (res as http.ServerResponse).end(JSON.stringify({
                statusCode: 503, message: 'Service temporarily unavailable', error: 'Circuit Breaker Open',
              }));
            }
            return;
          }
          logger.error(`Proxy error for ${req.url}: ${err.message}`);
          if (!(res as http.ServerResponse).headersSent) {
            (res as http.ServerResponse).writeHead(502, { 'Content-Type': 'application/json' });
            (res as http.ServerResponse).end(JSON.stringify({
              statusCode: 502, message: 'Bad Gateway', error: 'Upstream service unavailable',
            }));
          }
        },
      },
    });
    app.use(route.path, proxy);
    logger.log(`Proxy mounted: ${route.path} -> ${route.target}`);
  }
}
