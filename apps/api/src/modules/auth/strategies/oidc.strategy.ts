import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { verify } from 'passport-openidconnect';
import { PrismaService } from '../../../common/database/prisma.service';

@Injectable()
export class OidcStrategy extends PassportStrategy(OidcStrategy, 'oidc') {
  private readonly logger = new Logger(OidcStrategy.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      issuer: configService.get<string>('OIDC_ISSUER'),
      authorizationURL: configService.get<string>('OIDC_AUTHORIZATION_URL'),
      tokenURL: configService.get<string>('OIDC_TOKEN_URL'),
      userInfoURL: configService.get<string>('OIDC_USERINFO_URL'),
      clientID: configService.get<string>('OIDC_CLIENT_ID'),
      clientSecret: configService.get<string>('OIDC_CLIENT_SECRET'),
      callbackURL: configService.get<string>('OIDC_CALLBACK_URL'),
      scope: ['openid', 'profile', 'email'],
    });
  }

  async validate(issuer: string, profile: any, done: any) {
    const { sub, email, given_name, family_name, picture } = profile;

    let user = await this.prisma.user.findUnique({ where: { email }, include: { role: true } });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          username: `${given_name?.toLowerCase()}.${family_name?.toLowerCase()}`,
          firstName: given_name,
          lastName: family_name,
          avatarUrl: picture,
          isVerified: true,
          oauthProvider: 'oidc',
          oauthId: sub,
          passwordHash: '',
          roleId: (await this.prisma.role.findUnique({ where: { name: 'VIEWER' } })).id,
        },
        include: { role: true },
      });
    }

    done(null, user);
  }
}
