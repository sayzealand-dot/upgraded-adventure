import { Module } from '@nestjs/common';
import { AuthModule } from './auth.module';
import { MfaService } from './mfa.service';
import { SessionService } from './session.service';
import { AccountLockoutService } from './account-lockout.service';
import { PasswordPolicyService } from './password-policy.service';
import { RbacService } from './rbac.service';
import { AbacService } from './abac.service';
import { RefreshTokenRotationService } from './refresh-token-rotation.service';

@Module({
  imports: [AuthModule],
  providers: [
    MfaService,
    SessionService,
    AccountLockoutService,
    PasswordPolicyService,
    RbacService,
    AbacService,
    RefreshTokenRotationService,
  ],
  exports: [
    MfaService,
    SessionService,
    AccountLockoutService,
    PasswordPolicyService,
    RbacService,
    AbacService,
    RefreshTokenRotationService,
  ],
})
export class EnterpriseAuthModule {}
