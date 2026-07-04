import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { alertsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Plus, Search, ChevronLeft, ChevronRight, AlertTriangle,
  CheckCircle, Eye, Trash2, Bell,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { Alert, PaginatedResponse } from '@/types';

const SEVERITY_OPTIONS = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const STATUS_OPTIONS = ['', 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED', 'EXPIRED'];

export default function AlertsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<Alert>['meta'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const buildParams = useCallback(() => {
    const params: Record<string, any> = { page, limit: 10 };
    if (severity) params.severity = severity;
    if (status) params.status = status;
    if (search) params.search = search;
    return params;
  }, [severity, status, search, page]);

  useEffect(() => {
    let cancelled = false;
    async function fetchAlerts() {
      setLoading(true);
      setError('');
      try {
        const response = await alertsApi.getAll(buildParams());
        const data = response.data as any;
        if (!cancelled) {
          setAlerts(data.data || []);
          setMeta(data.meta || null);
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Failed to load alerts');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchAlerts();
    return () => { cancelled = true; };
  }, [buildParams]);

  const handleFilterChange = () => setPage(1);

  const handleAcknowledge = async (id: string) => {
    setActionLoading(id);
    try {
      await alertsApi.acknowledge(id);
      setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, status: 'ACKNOWLEDGED' as Alert['status'], acknowledgedAt: new Date().toISOString() } : a));
    } catch { alert('Failed to acknowledge alert'); }
    finally { setActionLoading(null); }
  };

  const handleResolve = async (id: string) => {
    setActionLoading(id);
    try {
      await alertsApi.resolve(id);
      setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, status: 'RESOLVED' as Alert['status'], resolvedAt: new Date().toISOString() } : a));
    } catch { alert('Failed to resolve alert'); }
    finally { setActionLoading(null); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this alert?')) return;
    try {
      await alertsApi.delete(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch { alert('Failed to delete alert'); }
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-critical/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-critical" />
          </div>
          <p className="text-white text-lg font-semibold">Failed to load alerts</p>
          <p className="text-white/40 text-sm mt-1">{error}</p>
          <Button variant="primary" className="mt-6" onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Alerts Centre</h1>
          <p className="text-white/40 text-sm mt-1">Monitor and manage security alerts</p>
        </div>
        <Button variant="primary" onClick={() => navigate('/alerts/new')}>
          <Plus className="w-4 h-4" />
          Create Alert
        </Button>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="card-premium p-5">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Severity</label>
            <select value={severity} onChange={(e) => { setSeverity(e.target.value); handleFilterChange(); }} className="input text-sm">
              {SEVERITY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt || 'All Severities'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Status</label>
            <select value={status} onChange={(e) => { setStatus(e.target.value); handleFilterChange(); }} className="input text-sm">
              {STATUS_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt || 'All Statuses'}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); handleFilterChange(); }} placeholder="Search alerts..." className="input text-sm pl-9 w-full" />
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }} className="card-premium-lg overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-12 w-full rounded-xl" />)}
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Bell className="w-12 h-12 text-white/10 mb-3" />
              <p className="text-lg font-medium text-white/50">No alerts found</p>
              <p className="text-white/30 text-sm mt-1">Try adjusting your filters or create a new alert.</p>
            </div>
          ) : (
            <table className="table-premium">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Region</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((alert, i) => (
                  <motion.tr key={alert.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.03 }}>
                    <td><Badge variant="severity" value={alert.severity} /></td>
                    <td><span className="text-white font-medium text-sm">{alert.title}</span></td>
                    <td><Badge variant="status" value={alert.status} /></td>
                    <td><span className="text-sm text-white/50">{alert.region || '-'}</span></td>
                    <td><span className="text-sm text-white/40 whitespace-nowrap">{format(new Date(alert.createdAt), 'MMM dd, yyyy')}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        {alert.status === 'ACTIVE' && (
                          <button onClick={() => handleAcknowledge(alert.id)} disabled={actionLoading === alert.id} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-safetrack-400 transition-all disabled:opacity-50" title="Acknowledge">
                            {actionLoading === alert.id ? <div className="w-4 h-4 border-2 border-safetrack-400/30 border-t-safetrack-400 rounded-full animate-spin" /> : <Eye className="w-4 h-4" />}
                          </button>
                        )}
                        {(alert.status === 'ACTIVE' || alert.status === 'ACKNOWLEDGED') && (
                          <button onClick={() => handleResolve(alert.id)} disabled={actionLoading === alert.id} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-success transition-all disabled:opacity-50" title="Resolve">
                            {actionLoading === alert.id ? <div className="w-4 h-4 border-2 border-success/30 border-t-success rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                          </button>
                        )}
                        <button onClick={() => handleDelete(alert.id)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-critical transition-all" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-white/40">Page {meta.page} of {meta.totalPages} ({meta.total} total)</p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>
            {Array.from({ length: meta.totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === meta.totalPages || Math.abs(p - meta.page) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="flex items-center gap-1">
                  {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-white/20 px-1">...</span>}
                  <button onClick={() => setPage(p)} className={clsx('w-8 h-8 rounded-lg text-sm font-medium transition-colors', p === meta.page ? 'bg-safetrack-500 text-white' : 'text-white/40 hover:bg-white/5')}>{p}</button>
                </span>
              ))}
            <Button variant="secondary" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}>
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  );
}