import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardApi } from '@/api/endpoints';
import { Badge } from '@/components/ui/Badge';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line, AreaChart, Area,
} from 'recharts';
import {
  AlertTriangle,
  Bell,
  Users,
  FileText,
  Shield,
  Clock,
  TrendingUp,
  MapPin,
  CheckCircle2,
  ExternalLink,
  UserCheck,
  Archive,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Target,
  Eye,
  MoreHorizontal,
  ChevronRight,
  Radio,
  Globe,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { DashboardStats, Incident, AnalyticsData } from '@/types';

const severityColors: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#f59e0b',
  LOW: '#22c55e',
  INFORMATIONAL: '#3b82f6',
};

const severityOrder = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL'];

function AnimatedNumber({ value, duration = 2 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<number>(0);

  useEffect(() => {
    let start = 0;
    const increment = value / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [value, duration]);

  return <span>{display.toLocaleString()}</span>;
}

function MiniTrendChart({ data, color }: { data: { date: string; count: number }[]; color: string }) {
  if (!data?.length) return null;
  const chartData = data.slice(-7);
  return (
    <ResponsiveContainer width="100%" height={40}>
      <AreaChart data={chartData}>
        <defs>
          <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="count" stroke={color} strokeWidth={2} fill={`url(#gradient-${color.replace('#', '')})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function StatusPieTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const { severity, _count } = payload[0].payload;
  return (
    <div className="bg-surface-850 border border-white/10 rounded-xl px-3 py-2 text-sm shadow-xl backdrop-blur-xl">
      <p className="text-white/60">{severity}</p>
      <p className="text-white font-semibold">{_count} incidents</p>
    </div>
  );
}

const kpiCards = [
  { key: 'totalIncidents', label: 'Total Incidents', icon: AlertTriangle, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', change: '+12.5%', trend: 'up' },
  { key: 'criticalCount', label: 'Critical Incidents', icon: Shield, color: '#ef4444', bg: 'rgba(239,68,68,0.1)', change: '-3.2%', trend: 'down' },
  { key: 'verifiedReports', label: 'Verified Reports', icon: CheckCircle2, color: '#22c55e', bg: 'rgba(34,197,94,0.1)', change: '+8.1%', trend: 'up' },
  { key: 'totalAlerts', label: 'Active Alerts', icon: Bell, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', change: '+5.7%', trend: 'up' },
  { key: 'avgResponseTime', label: 'Avg Response Time', icon: Clock, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', change: '-12.3%', trend: 'down' },
  { key: 'confidenceScore', label: 'Confidence Score', icon: Target, color: '#06b6d4', bg: 'rgba(6,182,212,0.1)', change: '+2.1%', trend: 'up' },
  { key: 'highRiskRegions', label: 'High Risk Regions', icon: MapPin, color: '#f97316', bg: 'rgba(249,115,22,0.1)', change: '+1', trend: 'up' },
  { key: 'pendingReviews', label: 'Pending Reviews', icon: Eye, color: '#94a3b8', bg: 'rgba(148,163,184,0.1)', change: '-5', trend: 'down' },
];

const liveFeedData: Incident[] = [];

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function fetchStats() {
      try {
        const response = await dashboardApi.getStats();
        const data = response.data as any;
        const result: DashboardStats = data.data || data;
        if (!cancelled) setStats(result);
      } catch (err: any) {
        if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Failed to load dashboard data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchStats();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="skeleton h-8 w-64" />
            <div className="skeleton h-4 w-48" />
          </div>
          <div className="skeleton h-8 w-32 rounded-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton h-[120px] rounded-[18px]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="skeleton lg:col-span-2 h-[400px] rounded-[18px]" />
          <div className="skeleton h-[400px] rounded-[18px]" />
        </div>
        <div className="skeleton h-[320px] rounded-[18px]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-critical/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-critical" />
          </div>
          <p className="text-white text-lg font-semibold">Failed to load dashboard</p>
          <p className="text-white/40 text-sm mt-1">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 btn-primary inline-flex items-center gap-2"
          >
            <Activity className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const derivedStats = {
    criticalCount: stats.incidentsBySeverity?.find(s => s.severity === 'CRITICAL')?._count ?? 0,
    verifiedReports: stats.incidentsByStatus?.find(s => s.status === 'VERIFIED')?._count ?? 0,
    avgResponseTime: '4.2m',
    confidenceScore: stats.incidentTrend?.length ? 94 : 0,
    highRiskRegions: stats.incidentsBySeverity?.filter(s => s.severity === 'CRITICAL' || s.severity === 'HIGH').reduce((a, b) => a + b._count, 0) ?? 0,
    pendingReviews: stats.incidentsByStatus?.find(s => s.status === 'REPORTED')?._count ?? 0,
  };

  const getKpiValue = (key: string): number | string => {
    if (key === 'criticalCount') return derivedStats.criticalCount;
    if (key === 'verifiedReports') return derivedStats.verifiedReports;
    if (key === 'avgResponseTime') return derivedStats.avgResponseTime;
    if (key === 'confidenceScore') return `${derivedStats.confidenceScore}%`;
    if (key === 'highRiskRegions') return stats.incidentsBySeverity?.length ?? 0;
    if (key === 'pendingReviews') return derivedStats.pendingReviews;
    return (stats as any)[key] ?? 0;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {getGreeting()}, {user?.firstName || 'Analyst'}
            </h1>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/10 border border-success/15">
              <span className="live-dot" />
              <span className="text-[10px] font-semibold text-success tracking-wider uppercase">Live</span>
            </div>
          </div>
          <p className="text-white/40 text-sm">Security Intelligence Overview · {format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary inline-flex items-center gap-2 text-xs px-4 py-2">
            <Globe className="w-3.5 h-3.5" />
            Last 30 days
          </button>
          <button className="btn-primary inline-flex items-center gap-2 text-xs px-4 py-2">
            <Activity className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, index) => (
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
            className="card-premium p-5"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: card.bg }}>
                <card.icon className="w-5 h-5" style={{ color: card.color }} />
              </div>
              <div className={clsx(
                'flex items-center gap-0.5 text-xs font-medium px-2 py-0.5 rounded-full',
                card.trend === 'up' ? 'text-success bg-success/10' : 'text-critical bg-critical/10'
              )}>
                {card.trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {card.change}
              </div>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-2xl font-bold text-white">
                  {typeof getKpiValue(card.key) === 'number' ? (
                    <AnimatedNumber value={getKpiValue(card.key) as number} />
                  ) : (
                    getKpiValue(card.key)
                  )}
                </p>
                <p className="text-xs text-white/40 mt-0.5">{card.label}</p>
              </div>
            </div>
            {stats.incidentTrend && (
              <div className="mt-2 opacity-50">
                <MiniTrendChart data={stats.incidentTrend} color={card.color} />
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="lg:col-span-2 card-premium-lg p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-white">Incident Trends</h3>
              <p className="text-xs text-white/40 mt-0.5">Monthly incident reports over time</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-white/40">
                <div className="w-2.5 h-2.5 rounded-full bg-safetrack-500" />
                Incidents
              </div>
              <button className="text-xs text-safetrack-400 hover:text-safetrack-300 font-medium">View all</button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={stats.incidentTrend}>
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                tickLine={false}
                dy={8}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: 'rgba(21,37,54,0.95)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '12px',
                  fontSize: '13px',
                  backdropFilter: 'blur(16px)',
                }}
                labelStyle={{ color: '#94a3b8' }}
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              />
              <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} fill="url(#trendGradient)" dot={{ fill: '#3b82f6', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: '#3b82f6', stroke: '#07111f', strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="card-premium-lg p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-white">Severity Distribution</h3>
              <p className="text-xs text-white/40 mt-0.5">Incidents by severity level</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={stats.incidentsBySeverity}
                dataKey="_count"
                nameKey="severity"
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={4}
                cornerRadius={6}
              >
                {stats.incidentsBySeverity.map((entry) => (
                  <Cell key={entry.severity} fill={severityColors[entry.severity] || '#3b82f6'} />
                ))}
              </Pie>
              <Tooltip content={<StatusPieTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {severityOrder.map((severity) => {
              const entry = stats.incidentsBySeverity.find(s => s.severity === severity);
              const total = stats.incidentsBySeverity.reduce((a, b) => a + b._count, 0);
              const pct = total > 0 ? ((entry?._count ?? 0) / total) * 100 : 0;
              if (!entry || entry._count === 0) return null;
              return (
                <div key={severity} className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: severityColors[severity] }} />
                  <span className="text-white/60 flex-1">{severity}</span>
                  <span className="text-white font-medium">{pct.toFixed(0)}%</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="card-premium-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">Incidents by Status</h3>
              <p className="text-xs text-white/40 mt-0.5">Distribution across statuses</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats.incidentsByStatus}>
              <XAxis
                dataKey="status"
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                tickLine={false}
                dy={8}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: 'rgba(21,37,54,0.95)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '12px',
                  fontSize: '13px',
                  backdropFilter: 'blur(16px)',
                }}
                labelStyle={{ color: '#94a3b8' }}
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              />
              <Bar dataKey="_count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="card-premium-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">Alerts by Severity</h3>
              <p className="text-xs text-white/40 mt-0.5">Active alert distribution</p>
            </div>
          </div>
          <div className="space-y-4">
            {severityOrder.map((severity) => {
              const entry = stats.alertsBySeverity?.find((a) => a.severity === severity);
              const count = entry?._count ?? 0;
              const maxCount = Math.max(...(stats.alertsBySeverity?.map((a) => a._count) ?? [1]), 1);
              const pct = (count / maxCount) * 100;
              return (
                <div key={severity}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-white/60">{severity}</span>
                    <span className="text-white font-semibold">{count}</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.max(pct, count > 0 ? 4 : 0)}%`,
                        backgroundColor: severityColors[severity] || '#3b82f6',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="card-premium-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">Access Severity</h3>
              <p className="text-xs text-white/40 mt-0.5">Regional risk overview</p>
            </div>
            <button className="text-xs text-safetrack-400 hover:text-safetrack-300 font-medium">Details</button>
          </div>
          <div className="space-y-3">
            {[
              { region: 'Mogadishu', severity: 'CRITICAL', risk: 94, trend: '+2.5%', population: '2.5M' },
              { region: 'Kismayo', severity: 'HIGH', risk: 78, trend: '-1.2%', population: '1.2M' },
              { region: 'Baidoa', severity: 'HIGH', risk: 72, trend: '+0.8%', population: '800K' },
              { region: 'Hargeisa', severity: 'MEDIUM', risk: 55, trend: '-3.1%', population: '1.1M' },
              { region: 'Galkayo', severity: 'MEDIUM', risk: 48, trend: '+4.2%', population: '600K' },
              { region: 'Beledweyne', severity: 'LOW', risk: 32, trend: '-0.5%', population: '400K' },
            ].map((region) => (
              <div key={region.region} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.02] transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: severityColors[region.severity] }} />
                  <div>
                    <p className="text-sm font-medium text-white/80">{region.region}</p>
                    <p className="text-[10px] text-white/30">Pop: {region.population}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1.5">
                    <div className="w-16 h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full bg-safetrack-500 transition-all" style={{ width: `${region.risk}%` }} />
                    </div>
                    <span className="text-xs font-semibold text-white/80">{region.risk}%</span>
                  </div>
                  <span className={clsx('text-[10px]', region.trend.startsWith('+') ? 'text-critical' : 'text-success')}>
                    {region.trend}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.45 }}
        className="card-premium-lg overflow-hidden"
      >
        <div className="p-6 pb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Live Incident Feed</h3>
            <p className="text-xs text-white/40 mt-0.5">Real-time security incidents requiring attention</p>
          </div>
          <Link
            to="/incidents"
            className="flex items-center gap-1 text-xs text-safetrack-400 hover:text-safetrack-300 font-medium transition-colors"
          >
            View all incidents
            <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table-premium">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Confidence</th>
                <th>Location</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentIncidents.slice(0, 5).map((incident, i) => (
                <motion.tr
                  key={incident.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                >
                  <td>
                    <Link to={`/incidents/${incident.id}`} className="text-white hover:text-safetrack-400 font-medium text-sm transition-colors">
                      {incident.title}
                    </Link>
                  </td>
                  <td>
                    <Badge variant="severity" value={incident.severity} />
                  </td>
                  <td>
                    <Badge variant="status" value={incident.status} />
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${incident.confidenceScore || 85}%`,
                            backgroundColor: (incident.confidenceScore || 85) >= 80 ? '#22c55e' : (incident.confidenceScore || 85) >= 50 ? '#f59e0b' : '#ef4444',
                          }}
                        />
                      </div>
                      <span className="text-xs text-white/60">{incident.confidenceScore || 85}%</span>
                    </div>
                  </td>
                  <td>
                    <span className="text-xs text-white/60">{incident.location || incident.region || '—'}</span>
                  </td>
                  <td>
                    <span className="text-xs text-white/50">{format(new Date(incident.createdAt), 'MMM dd, HH:mm')}</span>
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button className="p-1.5 rounded-lg hover:bg-white/5 text-white/30 hover:text-safetrack-400 transition-all" title="Open">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1.5 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60 transition-all" title="Assign">
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1.5 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60 transition-all" title="Archive">
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1.5 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60 transition-all" title="More">
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
              {stats.recentIncidents.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <Activity className="w-8 h-8 text-white/10 mx-auto mb-2" />
                    <p className="text-sm text-white/30">No recent incidents</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}