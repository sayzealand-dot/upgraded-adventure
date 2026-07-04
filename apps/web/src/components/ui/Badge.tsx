import clsx from 'clsx';
import type { IncidentSeverity, IncidentStatus, AlertSeverity, AlertStatus } from '@/types';

const severityStyles: Record<string, string> = {
  CRITICAL: 'badge-critical',
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
  INFORMATIONAL: 'badge-info',
};

const statusStyles: Record<string, string> = {
  ACTIVE: 'badge-critical',
  ACKNOWLEDGED: 'badge-high',
  RESOLVED: 'badge-low',
  EXPIRED: 'badge-info',
  REPORTED: 'badge-high',
  VERIFIED: 'badge-medium',
  INVESTIGATING: 'badge-info',
  CONFIRMED: 'badge-critical',
  DISMISSED: 'badge-low',
  ACTIONED: 'badge-low',
};

interface BadgeProps {
  variant?: 'severity' | 'status' | 'default';
  value: string;
  className?: string;
}

export function Badge({ variant = 'default', value, className }: BadgeProps) {
  const styleClass = variant === 'severity'
    ? severityStyles[value]
    : variant === 'status'
      ? statusStyles[value]
      : 'badge bg-surface-800 text-surface-300 border border-surface-600';

  return (
    <span className={clsx(styleClass, className)}>
      {value.replace(/_/g, ' ')}
    </span>
  );
}
