import { IsEmail, IsString, MinLength, MaxLength, Matches, IsOptional, IsBoolean, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'johndoe' })
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, numbers, and underscores' })
  username: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @MinLength(1)
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @MinLength(1)
  lastName: string;

  @ApiProperty({ example: 'P@ssw0rd!2024' })
  @IsString()
  @MinLength(12)
  password: string;

  @ApiPropertyOptional({ example: 'Security Analyst' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'UN Somalia' })
  @IsOptional()
  @IsString()
  organization?: string;

  @ApiPropertyOptional({ example: '+252612345678' })
  @IsOptional()
  @IsString()
  phone?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  password: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mfaToken?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  backupCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deviceId?: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refreshToken: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword: string;

  @ApiProperty({ example: 'NewP@ssw0rd!2025' })
  @IsString()
  @MinLength(12)
  newPassword: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  token: string;

  @ApiProperty({ example: 'NewP@ssw0rd!2025' })
  @IsString()
  @MinLength(12)
  password: string;
}

export class EnableMfaDto {
  @ApiProperty()
  @IsString()
  token: string;
}

export class VerifyMfaDto {
  @ApiProperty()
  @IsString()
  token: string;
}

export class RegisterDeviceDto {
  @ApiProperty()
  @IsString()
  deviceName: string;

  @ApiProperty()
  @IsString()
  deviceType: string;
}

export class TrustDeviceDto {
  @ApiProperty()
  @IsUUID()
  deviceId: string;
}

export class SsoLoginDto {
  @ApiProperty()
  @IsString()
  provider: string;

  @ApiProperty()
  @IsString()
  code: string;
}

export class SamlLoginDto {
  @ApiProperty()
  @IsString()
  samlResponse: string;
}

export class LogoutDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  refreshToken?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  allDevices?: boolean;
}

export class AccountRecoveryDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  recoveryCode: string;
}
