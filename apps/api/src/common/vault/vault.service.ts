import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as vault from 'node-vault';

@Injectable()
export class VaultService implements OnModuleInit {
  private readonly logger = new Logger(VaultService.name);
  private client: any;
  private initialized = false;
  private tokenRenewalInterval: NodeJS.Timeout;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const vaultAddr = this.configService.get<string>('VAULT_ADDR', 'http://vault:8200');
    const vaultToken = this.configService.get<string>('VAULT_TOKEN');
    const vaultRoleId = this.configService.get<string>('VAULT_ROLE_ID');
    const vaultSecretId = this.configService.get<string>('VAULT_SECRET_ID');

    this.client = vault({
      endpoint: vaultAddr,
      token: vaultToken,
    });

    if (vaultRoleId && vaultSecretId && !vaultToken) {
      await this.authenticateWithAppRole(vaultRoleId, vaultSecretId);
    }

    if (vaultToken) {
      this.initialized = true;
      this.startTokenRenewal();
    }

    this.logger.log(`Vault initialized at ${vaultAddr}`);
  }

  private async authenticateWithAppRole(roleId: string, secretId: string): Promise<void> {
    try {
      const result = await this.client.approleLogin({ role_id: roleId, secret_id: secretId });
      this.client.token = result.auth.client_token;
      this.initialized = true;
      this.startTokenRenewal();
      this.logger.log('Vault AppRole authentication successful');
    } catch (error) {
      this.logger.error('Vault AppRole authentication failed', error.message);
    }
  }

  private startTokenRenewal(): void {
    this.tokenRenewalInterval = setInterval(async () => {
      try {
        await this.client.tokenRenewSelf({ increment: 3600 });
        this.logger.debug('Vault token renewed');
      } catch (error) {
        this.logger.error('Vault token renewal failed', error.message);
      }
    }, 30 * 60 * 1000);
  }

  async getSecret(path: string, key?: string): Promise<any> {
    if (!this.initialized) {
      return this.getFallbackSecret(key);
    }

    try {
      const result = await this.client.read(path);
      const data = result.data.data;
      return key ? data[key] : data;
    } catch (error) {
      this.logger.warn(`Failed to read secret from Vault path=${path}, using fallback: ${error.message}`);
      return this.getFallbackSecret(key);
    }
  }

  async setSecret(path: string, data: Record<string, any>): Promise<void> {
    if (!this.initialized) {
      this.logger.warn(`Vault not initialized, cannot write secret to ${path}`);
      return;
    }

    try {
      await this.client.write(path, { data });
      this.logger.log(`Secret written to ${path}`);
    } catch (error) {
      this.logger.error(`Failed to write secret to Vault: ${error.message}`);
    }
  }

  async createDynamicSecret(role: string, mountPoint: string = 'database'): Promise<any> {
    try {
      const result = await this.client.read(`${mountPoint}/creds/${role}`);
      return result.data;
    } catch (error) {
      this.logger.error(`Failed to create dynamic secret: ${error.message}`);
      throw error;
    }
  }

  async generatePkiCertificate(role: string, commonName: string, ttl: string = '24h'): Promise<any> {
    try {
      const result = await this.client.write('pki/issue/' + role, {
        common_name: commonName,
        ttl,
      });
      return result.data;
    } catch (error) {
      this.logger.error(`Failed to generate PKI certificate: ${error.message}`);
      throw error;
    }
  }

  async rotateSecret(path: string): Promise<void> {
    try {
      await this.client.write(`${path}/rotate`, {});
      this.logger.log(`Secret rotated at ${path}`);
    } catch (error) {
      this.logger.error(`Failed to rotate secret: ${error.message}`);
    }
  }

  async encryptData(plaintext: string, keyName: string): Promise<string> {
    try {
      const result = await this.client.write('transit/encrypt/' + keyName, {
        plaintext: Buffer.from(plaintext).toString('base64'),
      });
      return result.data.ciphertext;
    } catch (error) {
      this.logger.error(`Encryption failed: ${error.message}`);
      throw error;
    }
  }

  async decryptData(ciphertext: string, keyName: string): Promise<string> {
    try {
      const result = await this.client.write('transit/decrypt/' + keyName, {
        ciphertext,
      });
      return Buffer.from(result.data.plaintext, 'base64').toString();
    } catch (error) {
      this.logger.error(`Decryption failed: ${error.message}`);
      throw error;
    }
  }

  private getFallbackSecret(key?: string): any {
    if (!key) return {};
    return this.configService.get<string>(key);
  }
}
