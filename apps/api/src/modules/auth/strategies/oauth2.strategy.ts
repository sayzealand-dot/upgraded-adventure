import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/database/prisma.service';

@Injectable()
export class GoogleOAuth2Strategy extends PassportStrategy(GoogleOAuth2Strategy, 'google') {
  private readonly logger = new Logger(GoogleOAuth2Strategy.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      clientID: configService.get<string>('OAUTH2_GOOGLE_CLIENT_ID'),
      clientSecret: configService.get<string>('OAUTH2_GOOGLE_CLIENT_SECRET'),
      callbackURL: configService.get<string>('OAUTH2_GOOGLE_CALLBACK_URL'),
      scope: ['email', 'profile'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: Profile, done: VerifyCallback) {
    const { id, name, emails, photos } = profile;
    const email = emails?.[0]?.value;

    let user = await this.prisma.user.findUnique({ where: { email }, include: { role: true } });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          username: `${name?.givenName?.toLowerCase()}.${name?.familyName?.toLowerCase()}`,
          firstName: name?.givenName,
          lastName: name?.familyName,
          avatarUrl: photos?.[0]?.value,
          isVerified: true,
          oauthProvider: 'google',
          oauthId: id,
          passwordHash: '',
          roleId: (await this.prisma.role.findUnique({ where: { name: 'VIEWER' } })).id,
        },
        include: { role: true },
      });
    }

    done(null, { ...user, accessToken });
  }
}
