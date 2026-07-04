import { Module, forwardRef } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthModule } from './jwt-auth.module';
import { AuditModule } from '../audit/audit.module';
import { MfaService } from './mfa.service';
import { SessionService } from './session.service';
import { AccountLockoutService } from './account-lockout.service';
import { PasswordPolicyService } from './password-policy.service';
import { RbacService } from './rbac.service';
import { AbacService } from './abac.service';
import { RefreshTokenRotationService } from './refresh-token-rotation.service';

@Module({
  imports: [JwtAuthModule, AuditModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    MfaService,
    SessionService,
    AccountLockoutService,
    PasswordPolicyService,
    RbacService,
    AbacService,
    RefreshTokenRotationService,
  ],
  exports: [
    AuthService,
    JwtAuthModule,
    MfaService,
    SessionService,
    AccountLockoutService,
    PasswordPolicyService,
    RbacService,
    AbacService,
    RefreshTokenRotationService,
  ],
})
export class AuthModule {}
