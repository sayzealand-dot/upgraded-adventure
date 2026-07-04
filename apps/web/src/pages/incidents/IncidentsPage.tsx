import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { incidentsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Plus, Search, ChevronLeft, ChevronRight, AlertTriangle, Trash2, Activity } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { Incident, PaginatedResponse } from '@/types';

const SEVERITY_OPTIONS = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL'];
const STATUS_OPTIONS = ['', 'REPORTED', 'VERIFIED', 'INVESTIGATING', 'CONFIRMED', 'DISMISSED', 'ACTIONED'];
const CATEGORY_OPTIONS = [
  '', 'SECURITY_BREACH', 'TERRORIST_ATTACK', 'KIDNAPPING', 'ROBBERY', 'ASSAULT',
  'VEHICLE_HIJACKING', 'BOMB_THREAT', 'IED', 'ARMED_CONFLICT', 'CIVIL_UNREST',
  'NATURAL_DISASTER', 'HUMANITARIAN_CRISIS', 'CYBER_ATTACK', 'SURVEILLANCE',
  'SUSPICIOUS_ACTIVITY', 'OTHER',
];

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<Incident>['meta'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [category, setCategory] = useState('');
  const [region, setRegion] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const buildParams = useCallback(() => {
    const params: Record<string, any> = { page, limit: 10 };
    if (status) params.status = status;
    if (severity) params.severity = severity;
    if (category) params.category = category;
    if (region) params.region = region;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (search) params.search = search;
    return params;
  }, [status, severity, category, region, dateFrom, dateTo, search, page]);

  useEffect(() => {
    let cancelled = false;
    async function fetchIncidents() {
      setLoading(true); setError('');
      try {
        const response = await incidentsApi.getAll(buildParams());
        const data = response.data as any;
        if (!cancelled) { setIncidents(data.data || []); setMeta(data.meta || null); }
      } catch (err: any) { if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Failed to load incidents'); }
      finally { if (!cancelled) setLoading(false); }
    }
    fetchIncidents();
    return () => { cancelled = true; };
  }, [buildParams]);

  const handleFilterChange = () => setPage(1);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!confirm('Are you sure you want to delete this incident?')) return;
    try { await incidentsApi.delete(id); setIncidents((prev) => prev.filter((i) => i.id !== id)); }
    catch { alert('Failed to delete incident'); }
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-critical/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-critical" />
          </div>
          <p className="text-white text-lg font-semibold">Failed to load incidents</p>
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
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white tracking-tight">Live Incidents</h1>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/10 border border-success/15">
              <span className="live-dot" />
              <span className="text-[10px] font-semibold text-success tracking-wider uppercase">Live</span>
            </div>
          </div>
          <p className="text-white/40 text-sm mt-1">Monitor and manage security incidents</p>
        </div>
        <Link to="/incidents/new">
          <Button variant="primary"><Plus className="w-4 h-4" /> New Incident</Button>
        </Link>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="card-premium p-5">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Status</label>
            <select value={status} onChange={(e) => { setStatus(e.target.value); handleFilterChange(); }} className="input text-sm">
              {STATUS_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt || 'All Statuses'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Severity</label>
            <select value={severity} onChange={(e) => { setSeverity(e.target.value); handleFilterChange(); }} className="input text-sm">
              {SEVERITY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt || 'All Severities'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Category</label>
            <select value={category} onChange={(e) => { setCategory(e.target.value); handleFilterChange(); }} className="input text-sm">
              {CATEGORY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt ? opt.replace(/_/g, ' ') : 'All Categories'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Region</label>
            <input type="text" value={region} onChange={(e) => { setRegion(e.target.value); handleFilterChange(); }} placeholder="Filter by region" className="input text-sm" />
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">From</label>
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); handleFilterChange(); }} className="input text-sm" />
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 font-medium">To</label>
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); handleFilterChange(); }} className="input text-sm" />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); handleFilterChange(); }} placeholder="Search incidents..." className="input text-sm pl-9 w-full" />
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
          ) : incidents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Activity className="w-12 h-12 text-white/10 mb-3" />
              <p className="text-lg font-medium text-white/50">No incidents found</p>
              <p className="text-white/30 text-sm mt-1">Try adjusting your filters or create a new incident.</p>
            </div>
          ) : (
            <table className="table-premium">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Category</th>
                  <th>Region</th>
                  <th>Date</th>
                  <th>Reported By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((incident, i) => (
                  <motion.tr key={incident.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.02 }} onClick={() => navigate(`/incidents/${incident.id}`)} className="cursor-pointer">
                    <td><span className="text-white font-medium text-sm">{incident.title}</span></td>
                    <td><Badge variant="severity" value={incident.severity} /></td>
                    <td><Badge variant="status" value={incident.status} /></td>
                    <td><span className="text-sm text-white/50">{incident.category?.replace(/_/g, ' ')}</span></td>
                    <td><span className="text-sm text-white/50">{incident.region || '-'}</span></td>
                    <td><span className="text-sm text-white/40 whitespace-nowrap">{format(new Date(incident.createdAt), 'MMM dd, yyyy')}</span></td>
                    <td><span className="text-sm text-white/50">{incident.reportedBy?.firstName} {incident.reportedBy?.lastName}</span></td>
                    <td>
                      <button onClick={(e) => handleDelete(incident.id, e)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-critical transition-all" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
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