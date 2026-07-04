import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { blogApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Plus, ChevronLeft, ChevronRight, AlertTriangle,
  Newspaper, Eye, EyeOff, Edit3, Trash2, X, Clock, Calendar, User,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { BlogPost, PaginatedResponse } from '@/types';

export default function BlogPage() {
  const { hasRole } = useAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<BlogPost>['meta'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const isAdmin = hasRole('SUPER_ADMIN', 'ADMIN');

  const buildParams = useCallback(() => ({ page, limit: 9 }), [page]);

  useEffect(() => {
    let cancelled = false;
    async function fetchPosts() {
      setLoading(true); setError('');
      try {
        const response = await blogApi.getAll(buildParams());
        const data = response.data as any;
        if (!cancelled) { setPosts(data.data || []); setMeta(data.meta || null); }
      } catch (err: any) { if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Failed to load blog posts'); }
      finally { if (!cancelled) setLoading(false); }
    }
    fetchPosts();
    return () => { cancelled = true; };
  }, [buildParams]);

  const handlePublishToggle = async (post: BlogPost) => {
    setActionLoading(post.id);
    try {
      if (post.published) { await blogApi.unpublish(post.id); }
      else { await blogApi.publish(post.id); }
      setPosts((prev) => prev.map((p) => p.id === post.id ? { ...p, published: !p.published, publishedAt: !p.published ? new Date().toISOString() : undefined } : p));
    } catch { alert('Failed to update post status'); }
    finally { setActionLoading(null); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this post?')) return;
    try { await blogApi.delete(id); setPosts((prev) => prev.filter((p) => p.id !== id)); setExpandedId((prev) => (prev === id ? null : prev)); }
    catch { alert('Failed to delete post'); }
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-critical/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-critical" />
          </div>
          <p className="text-white text-lg font-semibold">Failed to load blog posts</p>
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
          <h1 className="text-2xl font-bold text-white tracking-tight">Intelligence Blog</h1>
          <p className="text-white/40 text-sm mt-1">Security intelligence briefs and analysis</p>
        </div>
        {isAdmin && <Button variant="primary"><Plus className="w-4 h-4" /> New Post</Button>}
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="skeleton h-40 w-full rounded-[18px]" />
              <div className="skeleton h-5 w-3/4 rounded-lg" />
              <div className="skeleton h-4 w-full rounded-lg" />
              <div className="skeleton h-4 w-1/2 rounded-lg" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Newspaper className="w-12 h-12 text-white/10 mb-3" />
          <p className="text-lg font-medium text-white/50">No blog posts found</p>
          <p className="text-white/30 text-sm mt-1">Check back later for new intelligence briefs.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {posts.map((post, i) => (
              <motion.div key={post.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }} className="card-premium-lg overflow-hidden flex flex-col">
                {post.coverImage ? (
                  <img src={post.coverImage} alt={post.title} className="w-full h-40 object-cover" />
                ) : (
                  <div className="w-full h-40 bg-gradient-to-br from-safetrack-600/20 via-surface-850 to-surface-900 flex items-center justify-center">
                    <Newspaper className="w-10 h-10 text-white/10" />
                  </div>
                )}
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2.5">
                    {post.published ? <Badge variant="status" value="ACTIVE" /> : <Badge variant="status" value="DRAFT" />}
                    <span className="text-xs text-white/40">{format(new Date(post.createdAt), 'MMM dd, yyyy')}</span>
                  </div>
                  <h3 className="text-white font-semibold mb-1.5 cursor-pointer hover:text-safetrack-400 transition-colors" onClick={() => setExpandedId(expandedId === post.id ? null : post.id)}>
                    {post.title}
                  </h3>
                  <p className="text-sm text-white/40 mb-3 line-clamp-2 flex-1">{post.excerpt || post.content?.slice(0, 120)}</p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {post.tags?.slice(0, 3).map((tag) => (
                      <span key={tag} className="text-xs bg-white/[0.04] text-white/50 px-2 py-0.5 rounded-full border border-white/5">{tag}</span>
                    ))}
                    {(post.tags?.length || 0) > 3 && <span className="text-xs text-white/30">+{post.tags!.length - 3}</span>}
                  </div>
                  <div className="flex items-center justify-between text-xs text-white/40 border-t border-white/5 pt-3 mt-auto">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3 h-3" />
                      <span>{post.author?.firstName} {post.author?.lastName}</span>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => handlePublishToggle(post)} disabled={actionLoading === post.id} className="p-1.5 rounded-lg hover:bg-white/5 transition-all disabled:opacity-50" title={post.published ? 'Unpublish' : 'Publish'}>
                          {actionLoading === post.id ? (
                            <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white/40 rounded-full animate-spin" />
                          ) : post.published ? <EyeOff className="w-3.5 h-3.5 text-warning" /> : <Eye className="w-3.5 h-3.5 text-success" />}
                        </button>
                        <button className="p-1.5 rounded-lg hover:bg-white/5 transition-all text-safetrack-400" title="Edit">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(post.id)} disabled={actionLoading === post.id} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-critical transition-all" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {expandedId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setExpandedId(null)}>
              <div className="max-w-2xl w-full max-h-[85vh] overflow-y-auto bg-surface-850 border border-white/10 rounded-2xl shadow-2xl shadow-black/40" onClick={(e) => e.stopPropagation()}>
                {(() => {
                  const post = posts.find((p) => p.id === expandedId);
                  if (!post) return null;
                  return (
                    <>
                      {post.coverImage ? (
                        <img src={post.coverImage} alt={post.title} className="w-full h-52 object-cover rounded-t-2xl" />
                      ) : (
                        <div className="w-full h-52 bg-gradient-to-br from-safetrack-600/20 via-surface-850 to-surface-900 flex items-center justify-center rounded-t-2xl">
                          <Newspaper className="w-14 h-14 text-white/10" />
                        </div>
                      )}
                      <div className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h2 className="text-xl font-bold text-white mb-1">{post.title}</h2>
                            <div className="flex items-center gap-3 text-sm text-white/40">
                              <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> {post.author?.firstName} {post.author?.lastName}</span>
                              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {format(new Date(post.createdAt), 'MMM dd, yyyy')}</span>
                              {post.publishedAt && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Published {format(new Date(post.publishedAt), 'MMM dd, yyyy')}</span>}
                            </div>
                          </div>
                          <button onClick={() => setExpandedId(null)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-all">
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2 mb-4">
                          {post.tags?.map((tag) => <Badge key={tag} value={tag} />)}
                        </div>
                        <div className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap">{post.content}</div>
                        {isAdmin && (
                          <div className="flex items-center gap-2 mt-6 pt-4 border-t border-white/5">
                            <Button variant="secondary" size="sm" onClick={() => handlePublishToggle(post)} isLoading={actionLoading === post.id}>
                              {post.published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              {post.published ? 'Unpublish' : 'Publish'}
                            </Button>
                            <Button variant="secondary" size="sm"><Edit3 className="w-4 h-4" /> Edit</Button>
                            <Button variant="danger" size="sm" onClick={() => handleDelete(post.id)}><Trash2 className="w-4 h-4" /> Delete</Button>
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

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
        </>
      )}
    </motion.div>
  );
}