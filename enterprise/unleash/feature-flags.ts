import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface FeatureToggle {
  name: string;
  enabled: boolean;
  strategies?: FeatureStrategy[];
  variants?: FeatureVariant[];
}

interface FeatureStrategy {
  name: string;
  parameters: Record<string, any>;
  constraints?: FeatureConstraint[];
}

interface FeatureConstraint {
  contextName: string;
  operator: string;
  values: string[];
}

interface FeatureVariant {
  name: string;
  weight: number;
  payload?: any;
}

@Injectable()
export class FeatureFlagsService implements OnModuleInit {
  private readonly logger = new Logger(FeatureFlagsService.name);
  private flags: Map<string, FeatureToggle> = new Map();
  private unleashClient: any;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const unleashUrl = this.configService.get<string>('UNLEASH_URL', 'http://unleash:4242');
    const unleashToken = this.configService.get<string>('UNLEASH_API_TOKEN', 'safetrack-admin-token');

    try {
      const { default: Unleash } = await import('unleash-client');
      this.unleashClient = new Unleash({
        url: unleashUrl,
        appName: 'safetrack-enterprise',
        instanceId: 'safetrack-api',
        customHeaders: { Authorization: unleashToken },
        refreshInterval: 15000,
        metricsInterval: 30000,
      });

      this.unleashClient.on('ready', () => {
        this.logger.log('Unleash feature flags initialized');
      });

      this.unleashClient.on('error', (error: Error) => {
        this.logger.error('Unleash error', error.message);
      });
    } catch (error) {
      this.logger.warn(`Unleash client unavailable, using fallback flags: ${error.message}`);
      this.initializeFallbackFlags();
    }
  }

  private initializeFallbackFlags(): void {
    const defaultFlags: FeatureToggle[] = [
      { name: 'ai-analysis', enabled: true },
      { name: 'social-media-collection', enabled: true },
      { name: 'satellite-imagery', enabled: false },
      { name: 'predictive-analytics', enabled: false },
      { name: 'advanced-reporting', enabled: true },
      { name: 'real-time-alerts', enabled: true },
      { name: 'multi-region-replication', enabled: false },
      { name: 'sso-google', enabled: true },
      { name: 'saml-authentication', enabled: false },
      { name: 'mfa-required', enabled: false },
      { name: 'audit-logging-extended', enabled: true },
      { name: 'export-pdf', enabled: true },
      { name: 'export-csv', enabled: true },
      { name: 'bulk-operations', enabled: false },
      { name: 'api-rate-limiting', enabled: true },
      { name: 'webhook-integrations', enabled: true },
      { name: 'osint-automation', enabled: true },
      { name: 'threat-intel-feeds', enabled: true },
      { name: 'custom-dashboards', enabled: true },
      { name: 'notification-slack', enabled: true },
      { name: 'notification-email', enabled: true },
      { name: 'notification-sms', enabled: false },
      { name: 'data-retention-policy', enabled: true },
      { name: 'field-agent-mobile', enabled: false },
    ];

    defaultFlags.forEach((flag) => this.flags.set(flag.name, flag));
    this.logger.log(`Initialized ${defaultFlags.length} fallback feature flags`);
  }

  isEnabled(flagName: string, context?: Record<string, any>): boolean {
    if (this.unleashClient) {
      try {
        return this.unleashClient.isEnabled(flagName, context);
      } catch {
        return this.getFallbackFlag(flagName);
      }
    }
    return this.getFallbackFlag(flagName);
  }

  getVariant(flagName: string, context?: Record<string, any>): string {
    if (this.unleashClient) {
      try {
        const variant = this.unleashClient.getVariant(flagName, context);
        return variant?.name || 'disabled';
      } catch {
        return 'disabled';
      }
    }
    return 'disabled';
  }

  getAllFlags(): FeatureToggle[] {
    return Array.from(this.flags.values());
  }

  private getFallbackFlag(flagName: string): boolean {
    const flag = this.flags.get(flagName);
    return flag?.enabled ?? false;
  }

  isUserInTargetGroup(userId: string, group: string): boolean {
    const flag = this.flags.get(group);
    if (!flag?.strategies) return false;

    return flag.strategies.some((strategy) => {
      if (strategy.name === 'userWithId') {
        return strategy.parameters?.userIds?.includes(userId);
      }
      return false;
    });
  }
}
