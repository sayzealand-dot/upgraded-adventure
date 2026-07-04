export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'ANALYST' | 'INTELLIGENCE_OFFICER' | 'FIELD_AGENT' | 'VIEWER';

export type IncidentStatus = 'REPORTED' | 'VERIFIED' | 'INVESTIGATING' | 'CONFIRMED' | 'DISMISSED' | 'ACTIONED';
export type IncidentSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL';
export type IncidentCategory =
  | 'SECURITY_BREACH' | 'TERRORIST_ATTACK' | 'KIDNAPPING' | 'ROBBERY' | 'ASSAULT'
  | 'VEHICLE_HIJACKING' | 'BOMB_THREAT' | 'IED' | 'ARMED_CONFLICT' | 'CIVIL_UNREST'
  | 'NATURAL_DISASTER' | 'HUMANITARIAN_CRISIS' | 'CYBER_ATTACK' | 'SURVEILLANCE'
  | 'SUSPICIOUS_ACTIVITY' | 'OTHER';

export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'EXPIRED';

export type SourceType =
  | 'OSINT' | 'SOCIAL_MEDIA' | 'NEWS' | 'GOVERNMENT' | 'NGO_REPORT'
  | 'FIELD_REPORT' | 'SATELLITE' | 'SIGNALS' | 'HUMAN_INTELLIGENCE' | 'PARTNER_SHARED';

export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  title?: string;
  organization?: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  isVerified: boolean;
  role: Role;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Role {
  id: string;
  name: UserRole;
  description?: string;
  permissions: string[];
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  category: IncidentCategory;
  incidentDate: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  city?: string;
  region?: string;
  country: string;
  source?: string;
  sourceType?: SourceType;
  sourceReliability?: string;
  confidenceScore?: number;
  tags: string[];
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  assignedTo?: Partial<User>;
  reportedBy: Partial<User>;
  aiAnalysis?: AiAnalysis;
  timeline: IncidentTimeline[];
  comments: IncidentComment[];
  attachments: File[];
  alerts: Alert[];
  _count: { attachments: number; alerts: number; reports: number; comments: number };
  createdAt: string;
  updatedAt: string;
}

export interface IncidentTimeline {
  id: string;
  action: string;
  description: string;
  user?: Partial<User>;
  createdAt: string;
}

export interface IncidentComment {
  id: string;
  content: string;
  user: Partial<User>;
  createdAt: string;
}

export interface AiAnalysis {
  id: string;
  summary: string;
  entities: any[];
  threatScore: number;
  confidenceScore: number;
  classification?: string;
  sentiment?: string;
  duplicates: string[];
  relatedIncidents: string[];
  processedAt: string;
  geolocation?: {
    latitude: number;
    longitude: number;
  };
  timeline?: Array<{
    timestamp: string;
    event_type: string;
    description: string;
    confidence: number;
    source?: string;
  }>;
  rawAnalysis?: unknown;
  modelVersion?: string;
  processingTimeMs?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  status: AlertStatus;
  incidentId?: string;
  incident?: Incident;
  region?: string;
  expiresAt?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  title: string;
  type: string;
  description: string;
  format: string;
  status: string;
  incidentId?: string;
  author: Partial<User>;
  fileUrl?: string;
  createdAt: string;
}

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  url?: string;
  apiEndpoint?: string;
  reliability?: string;
  status: 'ACTIVE' | 'INACTIVE';
  lastCollectedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  coverImage?: string;
  tags: string[];
  published: boolean;
  publishedAt?: string;
  author: Partial<User>;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: any;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface DashboardStats {
  totalIncidents: number;
  totalAlerts: number;
  totalUsers: number;
  totalReports: number;
  incidentsByStatus: { status: string; _count: number }[];
  incidentsBySeverity: { severity: string; _count: number }[];
  incidentsByCategory: { category: string; _count: number }[];
  alertsBySeverity: { severity: string; _count: number }[];
  recentIncidents: Incident[];
  incidentTrend: { date: string; count: number }[];
  alertsActive: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  timestamp: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface DashboardWidget {
  id: string;
  type: string;
  title: string;
  config: Record<string, unknown>;
  position: number;
  size: 'small' | 'medium' | 'large' | 'full';
  visible: boolean;
}

export interface AnalyticsData {
  totalIncidents: number;
  incidentsChange: number;
  totalAlerts: number;
  alertsChange: number;
  activeUsers: number;
  usersChange: number;
  avgResponseTime: number;
  avgResponseChange: number;
  incidentsByDay: { date: string; count: number }[];
  incidentsBySeverity: { severity: string; count: number }[];
  incidentsByCategory: { category: string; count: number }[];
  incidentsByRegion: { region: string; count: number }[];
  alertsByType: { type: string; count: number }[];
  sourceBreakdown: { source: string; count: number }[];
  topTags: { tag: string; count: number }[];
  heatmapData: { lat: number; lng: number; weight: number }[];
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
    role: UserRole;
    avatarUrl: string | null;
  };
  tokens: AuthTokens;
}
