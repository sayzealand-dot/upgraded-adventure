import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

type ContentCategory = 'static' | 'api' | 'file' | 'image' | 'document';

const STATIC_EXTENSIONS = new Set([
  '.js', '.css', '.html', '.woff', '.woff2', '.ttf', '.eot',
  '.ico', '.svg', '.json', '.map',
]);

const IMAGE_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif',
]);

const DOCUMENT_EXTENSIONS = new Set([
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
]);

const CACHE_CONTROLS: Record<ContentCategory, string> = {
  static: 'public, max-age=31536000, immutable',
  api: 'private, no-cache, no-store, must-revalidate',
  file: 'private, max-age=3600',
  image: 'public, max-age=31536000, immutable',
  document: 'private, max-age=86400',
};

@Injectable()
export class CDNHeadersMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const originalSend = res.send.bind(res);
    const originalJson = res.json.bind(res);

    res.send = (body: any): Response => {
      this.applyHeaders(req, res);
      return originalSend(body);
    };

    res.json = (body: any): Response => {
      this.applyHeaders(req, res);
      return originalJson(body);
    };

    res.on('finish', () => {
      this.applyHeaders(req, res);
    });

    next();
  }

  private applyHeaders(req: Request, res: Response): void {
    if (res.headersSent) return;

    const category = this.categorizeContent(req.path, res.statusCode);
    const cacheControl = this.getCacheControl(category, res.statusCode);

    res.setHeader('Cache-Control', cacheControl);
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('CDN-Cache-Status', this.determineCacheStatus(category));

    if (category === 'api') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }

    if (category === 'static' || category === 'image') {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Timing-Allow-Origin', '*');
    }
  }

  private categorizeContent(path: string, statusCode: number): ContentCategory {
    const ext = this.getExtension(path);

    if (path.startsWith('/api/')) return 'api';
    if (path.startsWith('/files/') && ext) {
      if (IMAGE_EXTENSIONS.has(ext)) return 'image';
      if (DOCUMENT_EXTENSIONS.has(ext)) return 'document';
      return 'file';
    }
    if (STATIC_EXTENSIONS.has(ext)) return 'static';
    if (IMAGE_EXTENSIONS.has(ext)) return 'image';
    if (path.startsWith('/assets/') || path.startsWith('/build/')) return 'static';

    return statusCode >= 400 ? 'api' : 'static';
  }

  private getExtension(path: string): string {
    const match = path.toLowerCase().match(/\.[a-z0-9]+(?:\?.*)?$/);
    return match ? match[0].replace(/\?.*$/, '') : '';
  }

  private getCacheControl(category: ContentCategory, statusCode: number): string {
    if (statusCode >= 400) {
      return 'private, no-cache, no-store, must-revalidate';
    }
    return CACHE_CONTROLS[category];
  }

  private determineCacheStatus(category: ContentCategory): string {
    switch (category) {
      case 'static':
      case 'image':
        return 'HIT';
      case 'api':
        return 'BYPASS';
      default:
        return 'DYNAMIC';
    }
  }
}
