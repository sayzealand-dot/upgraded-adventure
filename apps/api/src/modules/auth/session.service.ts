import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/database/prisma.service';
import { CacheService } from '../../../common/cache/cache.service';

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private cacheService: CacheService,
  ) {}

  async createSession(userId: string, ipAddress: string, userAgent: string): Promise<string> {
    const sessionId = require('uuid').v4();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId,
        ipAddress,
        userAgent,
        expiresAt,
        isValid: true,
      },
    });

    await this.cacheService.set(
      `session:${sessionId}`,
      { userId, ipAddress, userAgent },
      86400,
    );

    return sessionId;
  }

  async validateSession(sessionId: string): Promise<boolean> {
    const cached = await this.cacheService.get(`session:${sessionId}`);
    if (cached) {
      return true;
    }

    const session = await this.prisma.session.findUnique({ where: { id: sessionId } });
    if (!session || !session.isValid || session.expiresAt < new Date()) {
      return false;
    }

    await this.cacheService.set(`session:${sessionId}`, { userId: session.userId }, 3600);
    return true;
  }

  async invalidateSession(sessionId: string): Promise<void> {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { isValid: false, revokedAt: new Date() },
    });
    await this.cacheService.del(`session:${sessionId}`);
  }

  async invalidateAllUserSessions(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, isValid: true },
      data: { isValid: false, revokedAt: new Date() },
    });

    const sessions = await this.prisma.session.findMany({
      where: { userId },
      select: { id: true },
    });

    for (const session of sessions) {
      await this.cacheService.del(`session:${session.id}`);
    }
  }

  async getUserSessions(userId: string): Promise<any[]> {
    return this.prisma.session.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
