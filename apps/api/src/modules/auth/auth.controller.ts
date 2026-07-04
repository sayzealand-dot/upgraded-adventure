import {
  Controller, Post, Body, HttpCode, HttpStatus, UseGuards, Get, Req, Param, Delete, Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  RegisterDto, LoginDto, RefreshTokenDto, ChangePasswordDto, ForgotPasswordDto,
  ResetPasswordDto, EnableMfaDto, VerifyMfaDto, RegisterDeviceDto, TrustDeviceDto,
  SsoLoginDto, LogoutDto, AccountRecoveryDto,
} from './dto/auth.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { JwtPayload } from './types/auth.types';
import { MfaService } from './mfa.service';
import { SessionService } from './session.service';
import { AccountLockoutService } from './account-lockout.service';
import { PasswordPolicyService } from './password-policy.service';
import { Request } from 'express';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private mfaService: MfaService,
    private sessionService: SessionService,
    private accountLockoutService: AccountLockoutService,
    private passwordPolicyService: PasswordPolicyService,
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with credentials (supports MFA)' })
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    const ipAddress = req.ip || req.socket?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return this.authService.login(dto, ipAddress, userAgent);
  }

  @Public()
  @Post('sso/:provider')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'SSO login via OAuth2/OIDC provider (google, oidc)' })
  async ssoLogin(@Param('provider') provider: string, @Body() dto: SsoLoginDto) {
    return this.authService.ssoLogin(provider, dto.code);
  }

  @Public()
  @Post('saml')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'SAML 2.0 login' })
  async samlLogin(@Body() dto: any) {
    return this.authService.samlLogin(dto.samlResponse);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token with rotation' })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and invalidate tokens' })
  async logout(@CurrentUser() user: JwtPayload, @Body() dto: LogoutDto) {
    if (dto?.allDevices) {
      return this.authService.logoutAll(user.sub);
    }
    return this.authService.logout(user.sub, dto?.refreshToken);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password with policy validation' })
  async changePassword(@CurrentUser() user: JwtPayload, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(user.sub, dto);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password with token' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.password);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser() user: JwtPayload) {
    return this.authService.getProfile(user.sub);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  async getMe(@CurrentUser() user: JwtPayload) {
    return this.authService.getMe(user.sub);
  }

  @Post('mfa/enable')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enable MFA and get TOTP secret' })
  async enableMfa(@CurrentUser() user: JwtPayload) {
    const { secret, qrCodeUrl } = await this.mfaService.generateTOTPSecret(user.sub);
    const backupCodes = await this.mfaService.generateBackupCodes(user.sub);
    return { secret, qrCodeUrl, backupCodes };
  }

  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify and activate MFA with TOTP token' })
  async verifyMfa(@CurrentUser() user: JwtPayload, @Body() dto: VerifyMfaDto) {
    const valid = await this.mfaService.validateMFA(user.sub, dto.token);
    if (!valid) {
      return { verified: false, message: 'Invalid TOTP token' };
    }
    await this.mfaService.enableMFA(user.sub);
    return { verified: true, message: 'MFA enabled successfully' };
  }

  @Post('mfa/disable')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Disable MFA' })
  async disableMfa(@CurrentUser() user: JwtPayload, @Body() dto: VerifyMfaDto) {
    const valid = await this.mfaService.validateMFA(user.sub, dto.token);
    if (!valid) {
      return { disabled: false, message: 'Invalid TOTP token' };
    }
    await this.mfaService.disableMFA(user.sub);
    return { disabled: true, message: 'MFA disabled successfully' };
  }

  @Get('mfa/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get MFA status' })
  async getMfaStatus(@CurrentUser() user: JwtPayload) {
    return this.authService.getMfaStatus(user.sub);
  }

  @Post('mfa/backup-codes')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Regenerate backup recovery codes' })
  async regenerateBackupCodes(@CurrentUser() user: JwtPayload) {
    const codes = await this.mfaService.generateBackupCodes(user.sub);
    return { backupCodes: codes };
  }

  @Post('mfa/verify-backup')
  @HttpCode(HttpStatus.OK)
  @Public()
  @ApiOperation({ summary: 'Verify backup recovery code' })
  async verifyBackupCode(@Body() dto: { userId: string; code: string }) {
    const valid = await this.mfaService.validateBackupCode(dto.userId, dto.code);
    return { valid };
  }

  @Post('devices')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register a trusted device' })
  async registerDevice(@CurrentUser() user: JwtPayload, @Body() dto: RegisterDeviceDto) {
    const device = await this.mfaService.registerDevice(user.sub, dto.deviceName, dto.deviceType);
    return device;
  }

  @Get('devices')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List registered devices' })
  async listDevices(@CurrentUser() user: JwtPayload) {
    return this.mfaService.getUserDevices(user.sub);
  }

  @Post('devices/trust')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trust a device' })
  async trustDevice(@CurrentUser() user: JwtPayload, @Body() dto: TrustDeviceDto) {
    await this.mfaService.trustDevice(user.sub, dto.deviceId);
    return { trusted: true };
  }

  @Delete('devices/:deviceId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a trusted device' })
  async removeDevice(@Param('deviceId') deviceId: string) {
    await this.mfaService.removeDevice(deviceId);
    return { removed: true };
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List active sessions' })
  async listSessions(@CurrentUser() user: JwtPayload) {
    return this.sessionService.getUserSessions(user.sub);
  }

  @Delete('sessions/:sessionId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Invalidate a specific session' })
  async invalidateSession(@Param('sessionId') sessionId: string) {
    await this.sessionService.invalidateSession(sessionId);
    return { invalidated: true };
  }

  @Post('sessions/invalidate-all')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Invalidate all active sessions' })
  async invalidateAllSessions(@CurrentUser() user: JwtPayload) {
    await this.sessionService.invalidateAllUserSessions(user.sub);
    return { invalidated: true };
  }

  @Post('recover')
  @HttpCode(HttpStatus.OK)
  @Public()
  @ApiOperation({ summary: 'Account recovery using recovery code' })
  async recoverAccount(@Body() dto: AccountRecoveryDto) {
    return this.authService.recoverAccount(dto);
  }
}
