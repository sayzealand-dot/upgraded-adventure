import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { analyticsApi } from '@/api/endpoints';
import { AlertTriangle, Clock, TrendingUp, Activity, BarChart3, MapPin, Tag } from 'lucide-react';
import clsx from 'clsx';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

interface TimelineEntry { date: string; count: number }
interface RegionEntry { region: string; count: number }
interface SourceEntry { source: string; count: number }
interface TagEntry { tag: string; count: number }
interface OverviewData {
  totalIncidents: number;
  avgResponseTime: number;
  responseTimeChange: number;
  activeAlerts: number;
  totalReports: number;
}

const COLORS = ['#3b82f6', '#ef4444', '#f97316', '#22c55e', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b'];

function PieTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const { source, count } = payload[0].payload;
  return (
    <div className="bg-surface-850 border border-white/10 rounded-xl px-3 py-2 text-sm shadow-xl backdrop-blur-xl">
      <p className="text-white/60">{source?.replace(/_/g, ' ')}</p>
      <p className="text-white font-semibold">{count} incidents</p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-8 w-64" />
      <div className="skeleton h-4 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-[120px] rounded-[18px]" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="skeleton h-[380px] rounded-[18px]" />
        <div className="skeleton h-[380px] rounded-[18px]" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="skeleton h-[400px] rounded-[18px]" />
        <div className="skeleton h-[400px] rounded-[18px]" />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [regions, setRegions] = useState<RegionEntry[]>([]);
  const [sources, setSources] = useState<SourceEntry[]>([]);
  const [tags, setTags] = useState<TagEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function fetchAll() {
      setLoading(true);
      setError('');
      try {
        const [overviewRes, timelineRes, regionsRes, sourcesRes, tagsRes] = await Promise.all([
          analyticsApi.getOverview(),
          analyticsApi.getTimeline(),
          analyticsApi.getRegions(),
          analyticsApi.getSources(),
          analyticsApi.getTags(),
        ]);
        if (cancelled) return;
        const unwrap = (res: any) => { const d = res.data; return d.data || d; };
        setOverview(unwrap(overviewRes));
        setTimeline(unwrap(timelineRes));
        setRegions(unwrap(regionsRes));
        setSources(unwrap(sourcesRes));
        setTags(unwrap(tagsRes));
      } catch (err: any) {
        if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Failed to load analytics data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchAll();
    return () => { cancelled = true; };
  }, []);

  if (loading) return <LoadingSkeleton />;

  if (error) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-critical/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-critical" />
          </div>
          <p className="text-white text-lg font-semibold">Failed to load analytics</p>
          <p className="text-white/40 text-sm mt-1">{error}</p>
          <button onClick={() => window.location.reload()} className="mt-6 btn-primary">Retry</button>
        </div>
      </div>
    );
  }

  const maxTagCount = Math.max(...tags.map((t) => t.count), 1);

  const statCards = [
    { key: 'totalIncidents', label: 'Total Incidents', value: overview?.totalIncidents ?? 0, icon: Activity, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    { key: 'activeAlerts', label: 'Active Alerts', value: overview?.activeAlerts ?? 0, icon: AlertTriangle, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
    { key: 'totalReports', label: 'Reports Generated', value: overview?.totalReports ?? 0, icon: TrendingUp, color: '#22c55e', bg: 'rgba(34,197,94,0.1)' },
    { key: 'avgResponseTime', label: 'Avg Response Time', value: overview?.avgResponseTime ? `${overview.avgResponseTime.toFixed(1)}h` : 'N/A', icon: Clock, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <h1 className="text-2xl font-bold text-white tracking-tight">Analytics & Intelligence</h1>
        <p className="text-white/40 text-sm mt-1">Data-driven insights and security trends</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div key={card.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05 }} className="card-premium p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: card.bg }}>
                <card.icon className="w-5 h-5" style={{ color: card.color }} />
              </div>
            </div>
            <p className="text-2xl font-bold text-white">{card.value}</p>
            <p className="text-xs text-white/40 mt-0.5">{card.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }} className="card-premium-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-white">Incidents Over Time</h3>
              <p className="text-xs text-white/40 mt-0.5">Daily incident reports</p>
            </div>
            <BarChart3 className="w-5 h-5 text-white/20" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeline}>
              <defs>
                <linearGradient id="analyticsTimeline" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} tickLine={false} dy={8} tickFormatter={(val) => { try { return format(new Date(val), 'MMM dd'); } catch { return val; }}} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ background: 'rgba(21,37,54,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', fontSize: '13px', backdropFilter: 'blur(16px)' }} labelStyle={{ color: '#94a3b8' }} labelFormatter={(val) => { try { return format(new Date(val), 'MMM dd, yyyy'); } catch { return val; }}} />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: '#3b82f6', stroke: '#07111f', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }} className="card-premium-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-white">Incidents by Source</h3>
              <p className="text-xs text-white/40 mt-0.5">Distribution across intelligence sources</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={sources} dataKey="count" nameKey="source" cx="50%" cy="50%" innerRadius={60} outerRadius={110} paddingAngle={3} cornerRadius={4}>
                {sources.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
              </Pie>
              <Tooltip content={<PieTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-1.5 mt-4">
            {sources.map((s, idx) => (
              <div key={s.source} className="flex items-center gap-2 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span className="text-white/60 flex-1 truncate">{s.source.replace(/_/g, ' ')}</span>
                <span className="text-white font-medium">{s.count}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 }} className="card-premium-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-white">Incidents by Region</h3>
              <p className="text-xs text-white/40 mt-0.5">Geographic distribution of incidents</p>
            </div>
            <MapPin className="w-5 h-5 text-white/20" />
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={regions} layout="vertical">
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="region" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} tickLine={false} width={140} />
              <Tooltip contentStyle={{ background: 'rgba(21,37,54,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', fontSize: '13px', backdropFilter: 'blur(16px)' }} labelStyle={{ color: '#94a3b8' }} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }} className="card-premium-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-white">Top Tags</h3>
              <p className="text-xs text-white/40 mt-0.5">Frequently used incident tags</p>
            </div>
            <Tag className="w-5 h-5 text-white/20" />
          </div>
          {tags.length === 0 ? (
            <p className="text-white/30 text-sm text-center py-12">No tags available</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => {
                const pct = tag.count / maxTagCount;
                const size = Math.max(0.75, Math.min(1.5, 0.75 + pct * 0.75));
                return (
                  <span key={tag.tag} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/5 text-white/70 hover:bg-white/[0.06] hover:border-safetrack-500/30 transition-all" style={{ fontSize: `${size}rem` }}>
                    <Tag className="w-3 h-3" />
                    {tag.tag}
                    <span className="text-white/30 text-xs ml-0.5">({tag.count})</span>
                  </span>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}