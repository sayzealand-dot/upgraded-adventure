import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/database/prisma.service';
import { CacheService } from '../../../common/cache/cache.service';
import * as crypto from 'crypto';

@Injectable()
export class MfaService {
  private readonly logger = new Logger(MfaService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private cacheService: CacheService,
  ) {}

  async generateTOTPSecret(userId: string): Promise<{ secret: string; qrCodeUrl: string }> {
    const secret = crypto.randomBytes(20).toString('base64url');

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaSecret: secret },
    });

    const issuer = this.configService.get<string>('APP_NAME', 'SafeTrack Enterprise');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const qrCodeUrl = `otpauth://totp/${issuer}:${user.email}?secret=${secret}&issuer=${issuer}`;

    return { secret, qrCodeUrl };
  }

  verifyTOTP(secret: string, token: string): boolean {
    const timeWindow = Math.floor(Date.now() / 30000);
    for (let offset = -1; offset <= 1; offset++) {
      const expected = this.generateTOTPToken(secret, timeWindow + offset);
      if (expected === token) {
        return true;
      }
    }
    return false;
  }

  private generateTOTPToken(secret: string, timeWindow: number): string {
    const buffer = Buffer.alloc(8);
    for (let i = 7; i >= 0; i--) {
      buffer[i] = timeWindow & 0xff;
      timeWindow >>= 8;
    }
    const hmac = crypto.createHmac('sha1', Buffer.from(secret, 'base64url')).update(buffer).digest();
    const offset = hmac[hmac.length - 1] & 0xf;
    const code = ((hmac[offset] & 0x7f) << 24 | (hmac[offset + 1] & 0xff) << 16 | (hmac[offset + 2] & 0xff) << 8 | (hmac[offset + 3] & 0xff)) % 1000000;
    return code.toString().padStart(6, '0');
  }

  async enableMFA(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true },
    });
    this.logger.log(`MFA enabled for user ${userId}`);
  }

  async disableMFA(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: false, mfaSecret: null },
    });
    this.logger.log(`MFA disabled for user ${userId}`);
  }

  async validateMFA(userId: string, token: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.mfaSecret) {
      return false;
    }
    return this.verifyTOTP(user.mfaSecret, token);
  }

  async generateBackupCodes(userId: string): Promise<string[]> {
    const codes: string[] = [];
    const hashedCodes: string[] = [];

    for (let i = 0; i < 10; i++) {
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      codes.push(code);
      hashedCodes.push(crypto.createHash('sha256').update(code).digest('hex'));
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaBackupCodes: hashedCodes },
    });

    return codes;
  }

  async validateBackupCode(userId: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.mfaBackupCodes || !Array.isArray(user.mfaBackupCodes)) {
      return false;
    }

    const hashedInput = crypto.createHash('sha256').update(code).digest('hex');
    const idx = (user.mfaBackupCodes as string[]).indexOf(hashedInput);

    if (idx === -1) {
      return false;
    }

    const codes = [...(user.mfaBackupCodes as string[])];
    codes.splice(idx, 1);

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaBackupCodes: codes },
    });

    return true;
  }

  async registerDevice(userId: string, deviceName: string, deviceType: string): Promise<any> {
    const device = await this.prisma.userDevice.create({
      data: {
        userId,
        deviceName,
        deviceType,
        deviceId: crypto.randomUUID(),
        isTrusted: false,
        lastUsedAt: new Date(),
      },
    });
    return device;
  }

  async trustDevice(userId: string, deviceId: string): Promise<void> {
    await this.prisma.userDevice.updateMany({
      where: { userId, deviceId },
      data: { isTrusted: true },
    });
  }

  async getUserDevices(userId: string): Promise<any[]> {
    return this.prisma.userDevice.findMany({
      where: { userId },
      orderBy: { lastUsedAt: 'desc' },
    });
  }

  async removeDevice(deviceId: string): Promise<void> {
    await this.prisma.userDevice.delete({ where: { id: deviceId } });
  }
}
