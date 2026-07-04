import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class AuditMiddleware implements NestMiddleware {
  private readonly logger = new Logger('Audit');

  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();

    res.on('finish', () => {
      const responseTime = Date.now() - start;
      const user = (req as any).user;
      const userId = user?.sub || user?.id || 'anonymous';

      const auditLog = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl || req.url,
        status: res.statusCode,
        ip: req.ip || req.socket.remoteAddress || 'unknown',
        userAgent: req.headers['user-agent'] || 'unknown',
        userId,
        responseTime: `${responseTime}ms`,
        referrer: req.headers.referer || req.headers.referrer || '',
      };

      if (res.statusCode >= 400) {
        this.logger.warn(`Audit: ${JSON.stringify(auditLog)}`);
      } else {
        this.logger.log(`Audit: ${JSON.stringify(auditLog)}`);
      }
    });

    next();
  }
}
