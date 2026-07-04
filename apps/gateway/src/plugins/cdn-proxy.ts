import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { createHash, randomBytes } from 'crypto';
import * as Minio from 'minio';

interface CDNProxyOptions {
  minioEndpoint: string;
  minioPort: number;
  minioAccessKey: string;
  minioSecretKey: string;
  cdnBaseUrl: string;
  signingKey: string;
  defaultBucket: string;
}

interface ImageOptimizationParams {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'avif' | 'jpeg' | 'png';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.mp4': 'video/mp4',
  '.zip': 'application/zip',
};

const CACHE_DURATIONS: Record<string, number> = {
  image: 31536000,
  document: 86400,
  video: 604800,
  default: 3600,
};

@Injectable()
export class CDNProxyMiddleware implements NestMiddleware {
  private minioClient: Minio.Client;
  private cache: Map<string, { url: string; expiry: number }> = new Map();

  constructor(private options: CDNProxyOptions) {
    this.minioClient = new Minio.Client({
      endPoint: options.minioEndpoint,
      port: options.minioPort,
      useSSL: true,
      accessKey: options.minioAccessKey,
      secretKey: options.minioSecretKey,
    });
  }

  async use(req: Request, res: Response, next: NextFunction) {
    if (!req.path.startsWith('/files/')) {
      return next();
    }

    try {
      const filePath = req.path.replace('/files/', '');
      const cacheKey = this.getCacheKey(req);
      const cached = this.getFromCache(cacheKey);

      if (cached) {
        return this.redirectToCDN(res, cached, req);
      }

      const fileExists = await this.checkFileExists(filePath);
      if (!fileExists) {
        return res.status(404).json({ error: 'File not found' });
      }

      const fileExt = this.getFileExtension(filePath);
      const fileType = this.getFileType(fileExt);
      const cacheDuration = this.getCacheDuration(fileType);

      const signedUrl = await this.generateSignedUrl(filePath, 3600);
      const cdnUrl = this.buildCDNUrl(signedUrl, req);

      this.addToCache(cacheKey, cdnUrl, cacheDuration);

      const optimizationParams = this.parseImageOptimizationParams(req);
      const optimizedUrl = this.applyImageOptimization(cdnUrl, optimizationParams, fileExt);

      res.setHeader('Cache-Control', `public, max-age=${cacheDuration}`);
      res.setHeader('CDN-Cache-Status', 'MISS');
      res.setHeader('X-Cache-Duration', cacheDuration.toString());

      if (this.isImageRedirect(fileType, optimizationParams)) {
        return this.redirectToCDN(res, optimizedUrl, req);
      }

      const stream = await this.minioClient.getObject(this.options.defaultBucket, filePath);
      res.setHeader('Content-Type', MIME_TYPES[fileExt] || 'application/octet-stream');
      stream.pipe(res);
    } catch (error) {
      console.error('CDN Proxy Error:', error);
      return next(error);
    }
  }

  private getCacheKey(req: Request): string {
    const base = req.originalUrl;
    const accept = req.headers['accept'] || '';
    return createHash('md5').update(`${base}:${accept}`).digest('hex');
  }

  private getFromCache(key: string): string | null {
    const entry = this.cache.get(key);
    if (entry && entry.expiry > Date.now()) {
      return entry.url;
    }
    this.cache.delete(key);
    return null;
  }

  private addToCache(key: string, url: string, ttl: number): void {
    if (this.cache.size > 10000) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }
    this.cache.set(key, { url, expiry: Date.now() + ttl * 1000 });
  }

  private async checkFileExists(filePath: string): Promise<boolean> {
    try {
      await this.minioClient.statObject(this.options.defaultBucket, filePath);
      return true;
    } catch {
      return false;
    }
  }

  private async generateSignedUrl(filePath: string, expirySeconds: number): Promise<string> {
    const expiry = Math.floor(Date.now() / 1000) + expirySeconds;
    const data = `${filePath}:${expiry}`;
    const signature = createHash('sha256').update(data + this.options.signingKey).digest('hex');

    const params = new URLSearchParams({
      expires: expiry.toString(),
      sig: signature,
    });

    return `${filePath}?${params.toString()}`;
  }

  private buildCDNUrl(signedPath: string, req: Request): string {
    const cdnUrl = new URL(signedPath, this.options.cdnBaseUrl);
    cdnUrl.protocol = 'https';
    return cdnUrl.toString();
  }

  private getFileExtension(filePath: string): string {
    const ext = filePath.toLowerCase().match(/\.[a-z0-9]+$/);
    return ext ? ext[0] : '';
  }

  private getFileType(ext: string): string {
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif', '.svg'].includes(ext)) return 'image';
    if (['.pdf', '.doc', '.docx'].includes(ext)) return 'document';
    if (['.mp4', '.avi', '.mkv'].includes(ext)) return 'video';
    return 'default';
  }

  private getCacheDuration(fileType: string): number {
    return CACHE_DURATIONS[fileType] || CACHE_DURATIONS.default;
  }

  private parseImageOptimizationParams(req: Request): ImageOptimizationParams | null {
    const query = req.query;
    const accept = req.headers['accept'] || '';

    const params: ImageOptimizationParams = {};

    if (query.w || query.width) params.width = parseInt(query.w as string || query.width as string);
    if (query.h || query.height) params.height = parseInt(query.h as string || query.height as string);
    if (query.q || query.quality) params.quality = parseInt(query.q as string || query.quality as string);
    if (query.fit) params.fit = query.fit as ImageOptimizationParams['fit'];

    if (accept.includes('image/webp')) params.format = 'webp';
    if (accept.includes('image/avif')) params.format = 'avif';

    return Object.keys(params).length > 0 ? params : null;
  }

  private applyImageOptimization(url: string, params: ImageOptimizationParams | null, ext: string): string {
    if (!params) return url;

    const urlObj = new URL(url);
    const imageFormats = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif'];

    if (!imageFormats.includes(ext)) return url;

    if (params.width) urlObj.searchParams.set('w', params.width.toString());
    if (params.height) urlObj.searchParams.set('h', params.height.toString());
    if (params.quality) urlObj.searchParams.set('q', params.quality.toString());
    if (params.format) urlObj.searchParams.set('format', params.format);
    if (params.fit) urlObj.searchParams.set('fit', params.fit);

    return urlObj.toString();
  }

  private isImageRedirect(fileType: string, params: ImageOptimizationParams | null): boolean {
    return fileType === 'image';
  }

  private redirectToCDN(res: Response, url: string, req: Request): void {
    res.setHeader('Cache-Control', `public, max-age=3600`);
    res.setHeader('CDN-Cache-Status', 'HIT');
    res.setHeader('Location', url);
    res.status(302).json({ redirect: url });
  }
}
