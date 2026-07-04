import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/database/prisma.service';
import * as zxcvbn from 'zxcvbn';

@Injectable()
export class PasswordPolicyService {
  private readonly logger = new Logger(PasswordPolicyService.name);

  private readonly MIN_LENGTH = 12;
  private readonly REQUIRE_UPPERCASE = true;
  private readonly REQUIRE_LOWERCASE = true;
  private readonly REQUIRE_NUMBER = true;
  private readonly REQUIRE_SPECIAL = true;
  private readonly MIN_STRENGTH = 3;
  private readonly PASSWORD_HISTORY = 5;
  private readonly EXPIRY_DAYS = 90;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  validatePassword(password: string, userContext?: { email?: string; username?: string }): void {
    const errors: string[] = [];

    if (password.length < this.MIN_LENGTH) {
      errors.push(`Password must be at least ${this.MIN_LENGTH} characters long`);
    }

    if (this.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (this.REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (this.REQUIRE_NUMBER && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (this.REQUIRE_SPECIAL && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    if (/(.)\1{2,}/.test(password)) {
      errors.push('Password must not contain repeated characters (3+ times)');
    }

    const common = ['password', '123456', 'qwerty', 'admin', 'letmein', 'safetrack'];
    if (common.some((w) => password.toLowerCase().includes(w))) {
      errors.push('Password contains a common or easily guessed word');
    }

    const result = zxcvbn(password, userContext ? [userContext.email, userContext.username].filter(Boolean) : []);
    if (result.score < this.MIN_STRENGTH) {
      errors.push('Password is too weak. Try adding more variety or making it longer.');
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors.join('; '));
    }
  }

  async checkPasswordHistory(userId: string, newPassword: string): Promise<void> {
    const history = await this.prisma.passwordHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: this.PASSWORD_HISTORY,
    });

    for (const entry of history) {
      const isMatch = await require('bcryptjs').compare(newPassword, entry.passwordHash);
      if (isMatch) {
        throw new BadRequestException('Cannot reuse a recent password');
      }
    }
  }

  async addToHistory(userId: string, passwordHash: string): Promise<void> {
    const count = await this.prisma.passwordHistory.count({ where: { userId } });
    if (count >= this.PASSWORD_HISTORY) {
      const oldest = await this.prisma.passwordHistory.findFirst({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });
      if (oldest) {
        await this.prisma.passwordHistory.delete({ where: { id: oldest.id } });
      }
    }

    await this.prisma.passwordHistory.create({
      data: { userId, passwordHash },
    });
  }

  async isPasswordExpired(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.passwordChangedAt) {
      return true;
    }
    const expiryDate = new Date(user.passwordChangedAt);
    expiryDate.setDate(expiryDate.getDate() + this.EXPIRY_DAYS);
    return new Date() > expiryDate;
  }
}
