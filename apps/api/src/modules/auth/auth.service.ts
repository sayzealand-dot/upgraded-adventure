import { Injectable, UnauthorizedException, ConflictException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../common/database/prisma.service';
import { CacheService } from '../../common/cache/cache.service';
import { RegisterDto, LoginDto, ChangePasswordDto, AccountRecoveryDto } from './dto/auth.dto';
import { JwtPayload, AuthTokens, LoginResponse } from './types/auth.types';
import { AuditService } from '../audit/audit.service';
import { MfaService } from './mfa.service';
import { SessionService } from './session.service';
import { AccountLockoutService } from './account-lockout.service';
import { PasswordPolicyService } from './password-policy.service';
import { RefreshTokenRotationService } from './refresh-token-rotation.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private cacheService: CacheService,
    private auditService: AuditService,
    private mfaService: MfaService,
    private sessionService: SessionService,
    private accountLockoutService: AccountLockoutService,
    private passwordPolicyService: PasswordPolicyService,
    private refreshTokenRotationService: RefreshTokenRotationService,
  ) {}

  async register(dto: RegisterDto): Promise<LoginResponse> {
    this.passwordPolicyService.validatePassword(dto.password, { email: dto.email, username: dto.username });

    const existingEmail = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existingEmail) {
      throw new ConflictException('Email already registered');
    }

    const existingUsername = await this.prisma.user.findUnique({ where: { username: dto.username } });
    if (existingUsername) {
      throw new ConflictException('Username already taken');
    }

    const viewerRole = await this.prisma.role.findUnique({ where: { name: 'VIEWER' } });
    if (!viewerRole) {
      throw new Error('Default role not found. Seed the database first.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    await this.passwordPolicyService.addToHistory('pending', passwordHash);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        username: dto.username,
        firstName: dto.firstName,
        lastName: dto.lastName,
        passwordHash,
        title: dto.title,
        organization: dto.organization,
        phone: dto.phone,
        roleId: viewerRole.id,
        passwordChangedAt: new Date(),
      },
      include: { role: true },
    });

    await this.passwordPolicyService.addToHistory(user.id, passwordHash);

    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role.name,
      permissions: (user.role as any).permissions as string[],
    });

    await this.auditService.log({
      action: 'CREATE',
      entity: 'User',
      entityId: user.id,
      userId: user.id,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        avatarUrl: user.avatarUrl,
      },
      tokens,
    };
  }

  async login(dto: LoginDto, ipAddress: string, userAgent: string): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { role: true },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    if (user.isLocked && user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException(
        `Account is locked until ${user.lockedUntil.toISOString()}. Please try again later.`,
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      await this.accountLockoutService.recordFailedAttempt(user.id, ipAddress);
      await this.auditService.log({
        action: 'LOGIN_FAILED',
        entity: 'User',
        entityId: user.id,
        userId: user.id,
        metadata: { ipAddress, reason: 'Invalid password' },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.accountLockoutService.unlockAccount(user.id);

    if (user.mfaEnabled) {
      if (dto.backupCode) {
        const valid = await this.mfaService.validateBackupCode(user.id, dto.backupCode);
        if (!valid) {
          throw new UnauthorizedException('Invalid backup code');
        }
      } else if (dto.mfaToken) {
        const valid = await this.mfaService.validateMFA(user.id, dto.mfaToken);
        if (!valid) {
          throw new UnauthorizedException('Invalid MFA token');
        }
      } else {
        return {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role.name,
            avatarUrl: user.avatarUrl,
            mfaRequired: true,
          },
          tokens: null,
        };
      }
    }

    const isExpired = await this.passwordPolicyService.isPasswordExpired(user.id);
    if (isExpired) {
      throw new UnauthorizedException('Password has expired. Please reset your password.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const sessionId = await this.sessionService.createSession(user.id, ipAddress, userAgent);

    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role.name,
      permissions: (user.role as any).permissions as string[],
      sessionId,
    });

    await this.auditService.log({
      action: 'LOGIN',
      entity: 'User',
      entityId: user.id,
      userId: user.id,
      metadata: { ipAddress, userAgent, sessionId },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        avatarUrl: user.avatarUrl,
      },
      tokens,
    };
  }

  async ssoLogin(provider: string, code: string): Promise<LoginResponse> {
    const ssoUser = await this.handleSsoCallback(provider, code);
    const tokens = await this.generateTokens({
      sub: ssoUser.id,
      email: ssoUser.email,
      role: ssoUser.role.name,
      permissions: (ssoUser.role as any).permissions as string[],
    });

    await this.auditService.log({
      action: 'SSO_LOGIN',
      entity: 'User',
      entityId: ssoUser.id,
      userId: ssoUser.id,
      metadata: { provider },
    });

    return {
      user: {
        id: ssoUser.id,
        email: ssoUser.email,
        username: ssoUser.username,
        firstName: ssoUser.firstName,
        lastName: ssoUser.lastName,
        role: ssoUser.role.name,
        avatarUrl: ssoUser.avatarUrl,
      },
      tokens,
    };
  }

  async samlLogin(samlResponse: string): Promise<LoginResponse> {
    return this.ssoLogin('saml', samlResponse);
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      return await this.refreshTokenRotationService.rotateRefreshToken(refreshToken);
    } catch (error) {
      throw new UnauthorizedException(error.message);
    }
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      const stored = await this.prisma.refreshToken.findUnique({ where: { token: refreshToken } });
      if (stored) {
        await this.prisma.refreshToken.update({
          where: { id: stored.id },
          data: { revokedAt: new Date() },
        });
      }
    }

    await this.prisma.session.updateMany({
      where: { userId, isValid: true },
      data: { isValid: false, revokedAt: new Date() },
    });

    await this.cacheService.del(`session:${userId}`);

    await this.auditService.log({
      action: 'LOGOUT',
      entity: 'User',
      entityId: userId,
      userId,
    });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.sessionService.invalidateAllUserSessions(userId);

    await this.auditService.log({
      action: 'LOGOUT_ALL',
      entity: 'User',
      entityId: userId,
      userId,
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    this.passwordPolicyService.validatePassword(dto.newPassword, { email: user.email, username: user.username });
    await this.passwordPolicyService.checkPasswordHistory(userId, dto.newPassword);

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, passwordChangedAt: new Date() },
    });

    await this.passwordPolicyService.addToHistory(userId, passwordHash);
    await this.sessionService.invalidateAllUserSessions(userId);

    await this.auditService.log({
      action: 'PASSWORD_CHANGE',
      entity: 'User',
      entityId: userId,
      userId,
    });
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      return;
    }

    const resetToken = uuidv4();
    await this.cacheService.set(`password_reset:${resetToken}`, { userId: user.id, email: user.email }, 3600);
    this.logger.log(`Password reset requested for ${email}, token: ${resetToken}`);
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const data = await this.cacheService.get<{ userId: string; email: string }>(`password_reset:${token}`);
    if (!data) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }

    this.passwordPolicyService.validatePassword(password);
    await this.passwordPolicyService.checkPasswordHistory(data.userId, password);

    const passwordHash = await bcrypt.hash(password, 12);
    await this.prisma.user.update({
      where: { id: data.userId },
      data: { passwordHash, passwordChangedAt: new Date() },
    });

    await this.passwordPolicyService.addToHistory(data.userId, passwordHash);
    await this.cacheService.del(`password_reset:${token}`);
    await this.prisma.refreshToken.updateMany({
      where: { userId: data.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async recoverAccount(dto: AccountRecoveryDto): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { role: true },
    });

    if (!user) {
      throw new UnauthorizedException('Account not found');
    }

    const valid = await this.mfaService.validateBackupCode(user.id, dto.recoveryCode);
    if (!valid) {
      throw new UnauthorizedException('Invalid recovery code');
    }

    await this.accountLockoutService.unlockAccount(user.id);

    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role.name,
      permissions: (user.role as any).permissions as string[],
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        avatarUrl: user.avatarUrl,
      },
      tokens,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const { passwordHash, mfaSecret, mfaBackupCodes, ...profile } = user;
    return profile;
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const { passwordHash, mfaSecret, mfaBackupCodes, ...safe } = user;
    return {
      id: safe.id,
      email: safe.email,
      username: safe.username,
      firstName: safe.firstName,
      lastName: safe.lastName,
      title: safe.title,
      organization: safe.organization,
      phone: safe.phone,
      avatarUrl: safe.avatarUrl,
      isActive: safe.isActive,
      isVerified: safe.isVerified,
      isLocked: safe.isLocked,
      lockedUntil: safe.lockedUntil,
      mfaEnabled: safe.mfaEnabled,
      role: safe.role,
      lastLoginAt: safe.lastLoginAt,
      createdAt: safe.createdAt,
      updatedAt: safe.updatedAt,
    };
  }

  async getMfaStatus(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { mfaEnabled: true } });
    return { mfaEnabled: user?.mfaEnabled || false };
  }

  private async generateTokens(payload: JwtPayload): Promise<AuthTokens> {
    const accessToken = this.jwtService.sign(payload);
    const refreshTokenValue = uuidv4();

    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');
    const expiresInMs = this.parseExpiry(refreshExpiresIn);

    await this.prisma.refreshToken.create({
      data: {
        token: refreshTokenValue,
        userId: payload.sub,
        expiresAt: new Date(Date.now() + expiresInMs),
        familyId: uuidv4(),
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      expiresIn: expiresInMs,
    };
  }

  private async handleSsoCallback(provider: string, code: string): Promise<any> {
    const user = await this.prisma.user.findFirst({
      where: { oauthProvider: provider, oauthId: code },
      include: { role: true },
    });

    if (!user) {
      throw new UnauthorizedException(`SSO user not found for provider: ${provider}`);
    }

    return user;
  }

  private parseExpiry(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;
    const value = parseInt(match[1]);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60000,
      h: 3600000,
      d: 86400000,
    };
    return value * (multipliers[unit] || 86400000);
  }
}
