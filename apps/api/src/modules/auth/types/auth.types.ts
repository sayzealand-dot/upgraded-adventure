export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  permissions: string[];
  mfaVerified?: boolean;
  sessionId?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    username: string;
    firstName: string;
    lastName: string;
    role: string;
    avatarUrl?: string;
    mfaRequired?: boolean;
  };
  tokens: AuthTokens;
}

export interface SsoProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  provider: string;
}

export interface SessionInfo {
  id: string;
  userId: string;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
  expiresAt: Date;
  isValid: boolean;
}

export interface DeviceInfo {
  id: string;
  userId: string;
  deviceName: string;
  deviceType: string;
  deviceId: string;
  isTrusted: boolean;
  lastUsedAt: Date;
}

export const PERMISSIONS = {
  USERS_CREATE: 'users:create',
  USERS_READ: 'users:read',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',
  USERS_LIST: 'users:list',

  ROLES_CREATE: 'roles:create',
  ROLES_READ: 'roles:read',
  ROLES_UPDATE: 'roles:update',
  ROLES_DELETE: 'roles:delete',
  ROLES_LIST: 'roles:list',

  INCIDENTS_CREATE: 'incidents:create',
  INCIDENTS_READ: 'incidents:read',
  INCIDENTS_UPDATE: 'incidents:update',
  INCIDENTS_DELETE: 'incidents:delete',
  INCIDENTS_LIST: 'incidents:list',
  INCIDENTS_ANALYZE: 'incidents:analyze',

  REPORTS_CREATE: 'reports:create',
  REPORTS_READ: 'reports:read',
  REPORTS_UPDATE: 'reports:update',
  REPORTS_DELETE: 'reports:delete',
  REPORTS_EXPORT: 'reports:export',

  ALERTS_CREATE: 'alerts:create',
  ALERTS_READ: 'alerts:read',
  ALERTS_UPDATE: 'alerts:update',
  ALERTS_DELETE: 'alerts:delete',

  SETTINGS_READ: 'settings:read',
  SETTINGS_UPDATE: 'settings:update',

  AUDIT_READ: 'audit:read',
  AUDIT_EXPORT: 'audit:export',

  ADMIN_SYSTEM: 'admin:system',
  ADMIN_SECURITY: 'admin:security',
  ADMIN_USERS: 'admin:users',
} as const;

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  ANALYST: 'ANALYST',
  VIEWER: 'VIEWER',
  AUDITOR: 'AUDITOR',
} as const;
