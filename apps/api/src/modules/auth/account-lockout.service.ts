import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/database/prisma.service';
import { CacheService } from '../../../common/cache/cache.service';

@Injectable()
export class AccountLockoutService {
  private readonly logger = new Logger(AccountLockoutService.name);
  private readonly MAX_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION = 15 * 60 * 1000;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private cacheService: CacheService,
  ) {}

  async recordFailedAttempt(userId: string, ipAddress: string): Promise<void> {
    const key = `lockout:${userId}`;
    const attempts = await this.cacheService.get<number>(key) || 0;
    const newAttempts = attempts + 1;

    await this.cacheService.set(key, newAttempts, this.LOCKOUT_DURATION / 1000);

    await this.prisma.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: newAttempts },
    });

    this.logger.warn(`Failed login attempt ${newAttempts}/${this.MAX_ATTEMPTS} for user ${userId} from ${ipAddress}`);

    if (newAttempts >= this.MAX_ATTEMPTS) {
      await this.lockAccount(userId);
    }
  }

  async isAccountLocked(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return false;
    }

    const key = `lockout:${userId}`;
    const attempts = await this.cacheService.get<number>(key);

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return true;
    }

    if (user.lockedUntil && user.lockedUntil <= new Date()) {
      await this.unlockAccount(userId);
      return false;
    }

    if (attempts && attempts >= this.MAX_ATTEMPTS) {
      return true;
    }

    return false;
  }

  private async lockAccount(userId: string): Promise<void> {
    const lockedUntil = new Date(Date.now() + this.LOCKOUT_DURATION);
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        lockedUntil,
        isLocked: true,
      },
    });
    this.logger.warn(`Account ${userId} locked until ${lockedUntil.toISOString()}`);
  }

  async unlockAccount(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        lockedUntil: null,
        isLocked: false,
        failedLoginAttempts: 0,
      },
    });
    await this.cacheService.del(`lockout:${userId}`);
    this.logger.log(`Account ${userId} unlocked`);
  }

  async checkAccountStatus(userId: string): Promise<void> {
    if (await this.isAccountLocked(userId)) {
      throw new UnauthorizedException('Account is temporarily locked. Please try again later.');
    }
  }
}
