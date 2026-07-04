import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { incidentsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  ArrowLeft, MapPin, Calendar, User, MessageCircle, Clock, Paperclip,
  AlertTriangle, Shield, CheckCircle, XCircle, Activity,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { Incident } from '@/types';

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchIncident() {
      if (!id) return;
      setLoading(true); setError('');
      try {
        const response = await incidentsApi.getById(id);
        const data = response.data as any;
        const result: Incident = data.data || data;
        if (!cancelled) setIncident(result);
      } catch (err: any) { if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Failed to load incident'); }
      finally { if (!cancelled) setLoading(false); }
    }
    fetchIncident();
    return () => { cancelled = true; };
  }, [id]);

  const handleVerify = async () => {
    if (!id || !incident) return;
    try {
      const response = await incidentsApi.verify(id);
      const data = response.data as any;
      setIncident(data.data || data);
    } catch { alert('Failed to verify incident'); }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !commentText.trim()) return;
    setSubmitting(true);
    try {
      await incidentsApi.addComment(id, commentText.trim());
      const response = await incidentsApi.getById(id);
      const data = response.data as any;
      setIncident(data.data || data);
      setCommentText('');
    } catch { alert('Failed to add comment'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this incident?')) return;
    try { await incidentsApi.delete(id); navigate('/incidents'); }
    catch { alert('Failed to delete incident'); }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-24 rounded-lg" />
        <div className="skeleton h-8 w-96 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="skeleton h-48 rounded-[18px]" />
            <div className="skeleton h-32 rounded-[18px]" />
            <div className="skeleton h-64 rounded-[18px]" />
          </div>
          <div className="space-y-4">
            <div className="skeleton h-48 rounded-[18px]" />
            <div className="skeleton h-48 rounded-[18px]" />
          </div>
        </div>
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
          <p className="text-white text-lg font-semibold">Failed to load incident</p>
          <p className="text-white/40 text-sm mt-1">{error}</p>
          <Button variant="primary" className="mt-6" onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  if (!incident) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/incidents" className="p-2 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-all">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-white tracking-tight">{incident.title}</h1>
            <Badge variant="severity" value={incident.severity} />
            <Badge variant="status" value={incident.status} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {incident.status === 'REPORTED' && (
          <Button variant="primary" size="sm" onClick={handleVerify}>
            <CheckCircle className="w-4 h-4" /> Verify
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={() => alert('Assign modal')}>
          <User className="w-4 h-4" /> Assign
        </Button>
        <Button variant="secondary" size="sm" onClick={() => alert('Edit modal')}>Edit</Button>
        <Button variant="danger" size="sm" onClick={handleDelete}>
          <XCircle className="w-4 h-4" /> Delete
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card-premium p-6">
            <h3 className="text-base font-semibold text-white mb-3">Description</h3>
            <p className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap">{incident.description}</p>
          </div>

          {incident.aiAnalysis && (
            <div className="card-premium p-6">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-5 h-5 text-safetrack-400" />
                <h3 className="text-base font-semibold text-white">AI Analysis Summary</h3>
              </div>
              <div className="space-y-3">
                <p className="text-sm text-white/70">{incident.aiAnalysis.summary}</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  {incident.aiAnalysis.threatScore !== undefined && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5">
                      <span className="text-white/40">Threat Score:</span>
                      <span className="text-white font-semibold">{incident.aiAnalysis.threatScore}</span>
                    </div>
                  )}
                  {incident.aiAnalysis.confidenceScore !== undefined && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5">
                      <span className="text-white/40">Confidence:</span>
                      <span className="text-white font-semibold">{incident.aiAnalysis.confidenceScore}%</span>
                    </div>
                  )}
                  {incident.aiAnalysis.classification && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5">
                      <span className="text-white/40">Classification:</span>
                      <span className="text-white font-semibold">{incident.aiAnalysis.classification}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="card-premium p-6">
            <div className="flex items-center gap-2 mb-4">
              <MessageCircle className="w-5 h-5 text-safetrack-400" />
              <h3 className="text-base font-semibold text-white">Comments ({incident.comments?.length || 0})</h3>
            </div>
            <div className="space-y-4">
              {incident.comments && incident.comments.length > 0 ? (
                incident.comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3 pb-4 border-b border-white/5 last:border-0">
                    <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-white/40" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white/80">{comment.user?.firstName} {comment.user?.lastName}</span>
                        <span className="text-xs text-white/30">{format(new Date(comment.createdAt), 'MMM dd, yyyy HH:mm')}</span>
                      </div>
                      <p className="text-sm text-white/60 mt-1">{comment.content}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-white/30">No comments yet.</p>
              )}
              <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
                <input type="text" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Add a comment..." className="input text-sm flex-1" />
                <Button type="submit" variant="primary" size="sm" isLoading={submitting} disabled={!commentText.trim()}>Send</Button>
              </form>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card-premium p-5">
            <h3 className="text-base font-semibold text-white mb-4">Incident Details</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-white/30 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider">Date</p>
                  <p className="text-sm text-white">{format(new Date(incident.incidentDate), 'MMM dd, yyyy HH:mm')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-white/30 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider">Location</p>
                  <p className="text-sm text-white">{incident.location || 'N/A'}</p>
                  {incident.address && <p className="text-xs text-white/40">{incident.address}</p>}
                  {incident.city && incident.region && <p className="text-xs text-white/40">{incident.city}, {incident.region}</p>}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <User className="w-4 h-4 text-white/30 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider">Assigned To</p>
                  {incident.assignedTo ? (
                    <p className="text-sm text-white">{incident.assignedTo.firstName} {incident.assignedTo.lastName}</p>
                  ) : <p className="text-sm text-white/40 italic">Unassigned</p>}
                </div>
              </div>
              <div>
                <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider mb-0.5">Category</p>
                <p className="text-sm text-white">{incident.category?.replace(/_/g, ' ')}</p>
              </div>
              <div>
                <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider mb-0.5">Source</p>
                <p className="text-sm text-white">{incident.source || 'N/A'}</p>
                {incident.sourceType && <p className="text-xs text-white/40">{incident.sourceType.replace(/_/g, ' ')}</p>}
              </div>
              {incident.confidenceScore !== undefined && (
                <div>
                  <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider mb-0.5">Confidence Score</p>
                  <p className="text-sm text-white font-semibold">{incident.confidenceScore}%</p>
                </div>
              )}
              {incident.region && (
                <div>
                  <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider mb-0.5">Region</p>
                  <p className="text-sm text-white">{incident.region}</p>
                </div>
              )}
              {incident.tags && incident.tags.length > 0 && (
                <div>
                  <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider mb-1">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {incident.tags.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 bg-white/5 text-white/50 text-xs rounded-md border border-white/5">{tag}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card-premium p-5">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-safetrack-400" />
              <h3 className="text-base font-semibold text-white">Timeline</h3>
            </div>
            {incident.timeline && incident.timeline.length > 0 ? (
              <div className="space-y-0">
                {incident.timeline.map((entry, index) => (
                  <div key={entry.id} className="relative pl-6 pb-4 last:pb-0">
                    {index < incident.timeline.length - 1 && <div className="absolute left-[7px] top-3 bottom-0 w-0.5 bg-white/5" />}
                    <div className="absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-safetrack-500 bg-surface-950" />
                    <div>
                      <p className="text-sm font-medium text-white/80">{entry.action.replace(/_/g, ' ')}</p>
                      {entry.description && <p className="text-xs text-white/40 mt-0.5">{entry.description}</p>}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] text-white/30">{format(new Date(entry.createdAt), 'MMM dd, HH:mm')}</span>
                        {entry.user && <span className="text-[11px] text-white/30">by {entry.user.firstName} {entry.user.lastName}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-white/30">No timeline events.</p>}
          </div>

          <div className="card-premium p-5">
            <div className="flex items-center gap-2 mb-4">
              <Paperclip className="w-5 h-5 text-safetrack-400" />
              <h3 className="text-base font-semibold text-white">Attachments ({incident.attachments?.length || 0})</h3>
            </div>
            {incident.attachments && incident.attachments.length > 0 ? (
              <div className="space-y-2">
                {incident.attachments.map((file: any) => (
                  <div key={file.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <Paperclip className="w-4 h-4 text-white/30 shrink-0" />
                    <span className="text-sm text-white/60 truncate">{file.name || file.filename || 'File'}</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-white/30">No attachments.</p>}
          </div>

          <div className="card-premium p-5">
            <h3 className="text-base font-semibold text-white mb-4">Related Alerts ({incident.alerts?.length || 0})</h3>
            {incident.alerts && incident.alerts.length > 0 ? (
              <div className="space-y-2">
                {incident.alerts.map((alert) => (
                  <div key={alert.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <div className="min-w-0">
                      <p className="text-sm text-white/80 truncate">{alert.title}</p>
                      <p className="text-xs text-white/40">{alert.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-white/30">No related alerts.</p>}
          </div>
        </div>
      </div>
    </motion.div>
  );
}