import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/database/prisma.service';
import { CacheService } from '../../../common/cache/cache.service';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class RefreshTokenRotationService {
  private readonly logger = new Logger(RefreshTokenRotationService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private cacheService: CacheService,
    private jwtService: JwtService,
  ) {}

  async rotateRefreshToken(oldToken: string): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: oldToken },
      include: { user: { include: { role: true } } },
    });

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (stored.revokedAt) {
      await this.revokeTokenFamily(stored.userId);
      throw new UnauthorizedException('Refresh token has been revoked. All sessions invalidated due to possible token theft.');
    }

    if (stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const accessToken = this.jwtService.sign({
      sub: stored.user.id,
      email: stored.user.email,
      role: stored.user.role.name,
      permissions: (stored.user.role as any).permissions as string[],
    });

    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');
    const expiresInMs = this.parseExpiry(refreshExpiresIn);

    const newRefreshToken = require('uuid').v4();
    await this.prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: stored.user.id,
        expiresAt: new Date(Date.now() + expiresInMs),
        familyId: stored.familyId || stored.id,
      },
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: expiresInMs,
    };
  }

  private async revokeTokenFamily(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    this.logger.warn(`All tokens revoked for user ${userId} due to token reuse detection`);
  }

  private parseExpiry(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;
    const value = parseInt(match[1]);
    const unit = match[2];
    const multipliers: Record<string, number> = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
    return value * (multipliers[unit] || 86400000);
  }
}
