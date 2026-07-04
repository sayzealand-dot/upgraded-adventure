import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/database/prisma.service';

@Injectable()
export class SamlStrategy extends PassportStrategy(SamlStrategy, 'saml') {
  private readonly logger = new Logger(SamlStrategy.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      path: configService.get<string>('SAML_CALLBACK_PATH', '/api/v1/auth/saml/callback'),
      entryPoint: configService.get<string>('SAML_ENTRY_POINT'),
      issuer: configService.get<string>('SAML_ISSUER', 'safetrack-enterprise'),
      cert: configService.get<string>('SAML_CERT'),
      privateCert: configService.get<string>('SAML_PRIVATE_CERT'),
      signatureAlgorithm: 'sha256',
      digestAlgorithm: 'sha256',
    });
  }

  async validate(profile: any, done: any) {
    const { nameID, email, givenName, surname } = profile;

    let user = await this.prisma.user.findUnique({ where: { email }, include: { role: true } });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          username: email.split('@')[0],
          firstName: givenName,
          lastName: surname,
          isVerified: true,
          oauthProvider: 'saml',
          oauthId: nameID,
          passwordHash: '',
          roleId: (await this.prisma.role.findUnique({ where: { name: 'VIEWER' } })).id,
        },
        include: { role: true },
      });
    }

    done(null, user);
  }
}
