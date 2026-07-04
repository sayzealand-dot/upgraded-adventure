import { useState, useEffect, useCallback } from 'react';
import { sourcesApi } from '@/api/endpoints';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Plus, AlertTriangle, Database, Globe, Newspaper, Radio,
  Satellite, Smartphone, Users, Shield, Activity, Wifi,
  Link, ExternalLink, Trash2, Edit3, RefreshCw, X,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { Source } from '@/types';

const typeIcons: Record<string, typeof Database> = {
  OSINT: Globe, SOCIAL_MEDIA: Smartphone, NEWS: Newspaper,
  GOVERNMENT: Shield, NGO_REPORT: Users, FIELD_REPORT: Activity,
  SATELLITE: Satellite, SIGNALS: Wifi, HUMAN_INTELLIGENCE: Users, PARTNER_SHARED: Link,
};

const SOURCE_TYPES = ['OSINT', 'SOCIAL_MEDIA', 'NEWS', 'GOVERNMENT', 'NGO_REPORT', 'FIELD_REPORT', 'SATELLITE', 'SIGNALS', 'HUMAN_INTELLIGENCE', 'PARTNER_SHARED'];
const RELIABILITY_LEVELS = ['A', 'B', 'C', 'D', 'E'];

const initialForm = { name: '', type: 'OSINT' as string, url: '', apiEndpoint: '', reliability: 'C' };

export default function SourcesPage() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchSources = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await sourcesApi.getAll();
      const data = response.data as any;
      setSources(data.data || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load sources');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSources(); }, [fetchSources]);

  const openAddModal = () => { setEditingId(null); setForm(initialForm); setShowModal(true); };
  const openEditModal = (source: Source) => {
    setEditingId(source.id);
    setForm({ name: source.name, type: source.type, url: source.url || '', apiEndpoint: source.apiEndpoint || '', reliability: source.reliability || 'C' });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        const response = await sourcesApi.update(editingId, form);
        const updated = (response.data as any).data || response.data;
        setSources((prev) => prev.map((s) => (s.id === editingId ? { ...s, ...updated } : s)));
      } else {
        const response = await sourcesApi.create(form);
        const created = (response.data as any).data || response.data;
        setSources((prev) => [...prev, created]);
      }
      setShowModal(false);
    } catch (err: any) { alert(err?.response?.data?.message || 'Failed to save source'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this source?')) return;
    setActionLoading(id);
    try { await sourcesApi.delete(id); setSources((prev) => prev.filter((s) => s.id !== id)); }
    catch { alert('Failed to delete source'); }
    finally { setActionLoading(null); }
  };

  const handleTestConnection = async (id: string) => {
    setActionLoading(id);
    try { await sourcesApi.test(id); alert('Connection successful'); }
    catch { alert('Connection failed'); }
    finally { setActionLoading(null); }
  };

  const handleCollectData = async (id: string) => {
    setActionLoading(id);
    try { await sourcesApi.collect(id); alert('Data collection initiated'); }
    catch { alert('Data collection failed'); }
    finally { setActionLoading(null); }
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-critical/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-critical" />
          </div>
          <p className="text-white text-lg font-semibold">Failed to load sources</p>
          <p className="text-white/40 text-sm mt-1">{error}</p>
          <Button variant="primary" className="mt-6" onClick={fetchSources}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Data Sources</h1>
          <p className="text-white/40 text-sm mt-1">Manage intelligence collection sources</p>
        </div>
        <Button variant="primary" onClick={openAddModal}><Plus className="w-4 h-4" /> Add Source</Button>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card-premium p-5 space-y-3">
              <div className="skeleton h-5 w-3/4 rounded-lg" />
              <div className="skeleton h-4 w-1/2 rounded-lg" />
              <div className="skeleton h-4 w-2/3 rounded-lg" />
            </div>
          ))}
        </div>
      ) : sources.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Database className="w-12 h-12 text-white/10 mb-3" />
          <p className="text-lg font-medium text-white/50">No data sources found</p>
          <p className="text-white/30 text-sm mt-1">Add your first data source to get started.</p>
          <Button variant="primary" className="mt-4" onClick={openAddModal}><Plus className="w-4 h-4" /> Add Source</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sources.map((source, i) => {
            const TypeIcon = typeIcons[source.type] || Database;
            return (
              <motion.div key={source.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }} className="card-premium p-5 flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center">
                      <TypeIcon className="w-5 h-5 text-safetrack-400" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{source.name}</p>
                      <span className="text-xs text-white/40">{source.type?.replace(/_/g, ' ')}</span>
                    </div>
                  </div>
                  {source.reliability && (
                    <Badge value={`Reliability: ${source.reliability}`} />
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-white/40 mb-4">
                  <Badge variant="status" value={source.status} />
                  {source.lastCollectedAt && (
                    <span>Collected {format(new Date(source.lastCollectedAt), 'MMM dd, yyyy')}</span>
                  )}
                </div>

                <div className="flex items-center gap-1 mt-auto pt-3 border-t border-white/5">
                  <button onClick={() => handleTestConnection(source.id)} disabled={actionLoading === source.id} className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-safetrack-400 transition-all disabled:opacity-50" title="Test Connection">
                    {actionLoading === source.id ? <div className="w-4 h-4 border-2 border-white/20 border-t-white/40 rounded-full animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                  </button>
                  <button onClick={() => handleCollectData(source.id)} disabled={actionLoading === source.id} className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-success transition-all disabled:opacity-50" title="Collect Data">
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button onClick={() => openEditModal(source)} className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/70 transition-all" title="Edit">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(source.id)} disabled={actionLoading === source.id} className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-critical transition-all disabled:opacity-50" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowModal(false)}>
          <div className="bg-surface-850 border border-white/10 rounded-2xl shadow-2xl shadow-black/40 w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white">{editingId ? 'Edit Source' : 'Add Source'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Name</label>
                <input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="input w-full" required placeholder="Source name" />
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Type</label>
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="input w-full" required>
                  {SOURCE_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">URL</label>
                <input type="url" value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} className="input w-full" placeholder="https://example.com" />
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">API Endpoint</label>
                <input type="text" value={form.apiEndpoint} onChange={(e) => setForm((f) => ({ ...f, apiEndpoint: e.target.value }))} className="input w-full" placeholder="/api/v1/data" />
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Reliability</label>
                <select value={form.reliability} onChange={(e) => setForm((f) => ({ ...f, reliability: e.target.value }))} className="input w-full">
                  {RELIABILITY_LEVELS.map((level) => <option key={level} value={level}>Level {level}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button variant="primary" type="submit" isLoading={submitting}>{editingId ? 'Update' : 'Add'} Source</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}