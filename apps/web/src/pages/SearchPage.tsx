import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { searchApi } from '@/api/endpoints';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Search, ChevronLeft, ChevronRight, AlertTriangle, FileText, Users, Newspaper, Activity, X } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';

const TABS = ['All', 'Incidents', 'Reports', 'Users', 'Blogs'] as const;
type Tab = (typeof TABS)[number];

interface SearchResult {
  id: string; type: 'INCIDENT' | 'REPORT' | 'USER' | 'BLOG';
  title?: string; name?: string; email?: string; role?: string;
  excerpt?: string; snippet?: string; severity?: string; status?: string;
  typeLabel?: string; date?: string; authorName?: string;
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryFromUrl = searchParams.get('q') || '';
  const typeFromUrl = searchParams.get('type') || 'All';

  const [query, setQuery] = useState(queryFromUrl);
  const [activeTab, setActiveTab] = useState<Tab>(TABS.includes(typeFromUrl as Tab) ? (typeFromUrl as Tab) : 'All');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const buildParams = useCallback(() => {
    const params: Record<string, any> = { q: query, page, limit: 10 };
    if (activeTab !== 'All') params.type = activeTab.toUpperCase();
    return params;
  }, [query, activeTab, page]);

  const performSearch = useCallback(async () => {
    if (!query.trim()) { setResults([]); setTotal(0); setTotalPages(1); return; }
    setLoading(true); setError('');
    try {
      const response = await searchApi.search(buildParams());
      const data = response.data as any;
      setResults(data.data || []); setTotal(data.meta?.total || 0); setTotalPages(data.meta?.totalPages || 1);
    } catch (err: any) { setError(err?.response?.data?.message || err?.message || 'Search failed'); }
    finally { setLoading(false); }
  }, [query, buildParams]);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (query) params.q = query;
    if (activeTab !== 'All') params.type = activeTab;
    setSearchParams(params, { replace: true });
  }, [query, activeTab, setSearchParams]);

  useEffect(() => { performSearch(); }, [performSearch]);

  const handleTabChange = (tab: Tab) => { setActiveTab(tab); setPage(1); };
  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(1); };
  const handleClear = () => { setQuery(''); setPage(1); };

  const renderResultCard = (result: SearchResult) => {
    switch (result.type) {
      case 'INCIDENT':
        return (
          <div key={result.id} className="card-premium p-4 cursor-pointer hover:border-safetrack-500/20 transition-all">
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm font-semibold text-white">{result.title}</p>
              <div className="flex items-center gap-2 shrink-0">
                {result.severity && <Badge variant="severity" value={result.severity} />}
                {result.status && <Badge variant="status" value={result.status} />}
              </div>
            </div>
            {result.snippet && <p className="text-sm text-white/40 mb-2 line-clamp-2">{result.snippet}</p>}
            {result.date && <p className="text-xs text-white/30">{format(new Date(result.date), 'MMM dd, yyyy')}</p>}
          </div>
        );
      case 'REPORT':
        return (
          <div key={result.id} className="card-premium p-4 cursor-pointer hover:border-safetrack-500/20 transition-all">
            <div className="flex items-center gap-2 mb-1">
              <FileText className="w-4 h-4 text-safetrack-400 shrink-0" />
              <p className="text-sm font-semibold text-white">{result.title}</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-white/40">
              {result.typeLabel && <span>{result.typeLabel}</span>}
              {result.authorName && <span>by {result.authorName}</span>}
              {result.date && <span>{format(new Date(result.date), 'MMM dd, yyyy')}</span>}
            </div>
          </div>
        );
      case 'USER':
        return (
          <div key={result.id} className="card-premium p-4 cursor-pointer hover:border-safetrack-500/20 transition-all">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-safetrack-400 shrink-0" />
              <p className="text-sm font-semibold text-white">{result.name}</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-white/40">{result.email}</span>
              {result.role && <Badge value={result.role} />}
            </div>
          </div>
        );
      case 'BLOG':
        return (
          <div key={result.id} className="card-premium p-4 cursor-pointer hover:border-safetrack-500/20 transition-all">
            <div className="flex items-center gap-2 mb-1">
              <Newspaper className="w-4 h-4 text-safetrack-400 shrink-0" />
              <p className="text-sm font-semibold text-white">{result.title}</p>
            </div>
            {result.excerpt && <p className="text-sm text-white/40 mb-2 line-clamp-2">{result.excerpt}</p>}
            <div className="flex items-center gap-3 text-xs text-white/40">
              {result.authorName && <span>by {result.authorName}</span>}
              {result.date && <span>{format(new Date(result.date), 'MMM dd, yyyy')}</span>}
            </div>
          </div>
        );
      default: return null;
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <h1 className="text-2xl font-bold text-white tracking-tight">Global Search</h1>
        <p className="text-white/40 text-sm mt-1">Search across incidents, reports, users, and blog posts</p>
      </motion.div>

      <div className="card-premium p-5">
        <form onSubmit={handleSearch}>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search incidents, reports, users, blogs..." className="input text-base pl-11 pr-10 py-3 w-full" autoFocus />
            {query && (
              <button type="button" onClick={handleClear} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </form>
      </div>

      {query && (
        <div className="flex items-center gap-1 border-b border-white/5">
          {TABS.map((tab) => (
            <button key={tab} onClick={() => handleTabChange(tab)} className={clsx('px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px', activeTab === tab ? 'text-safetrack-400 border-safetrack-500' : 'text-white/40 border-transparent hover:text-white/70')}>
              {tab}
            </button>
          ))}
        </div>
      )}

      {!query ? null : loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card-premium p-4 space-y-2">
              <div className="skeleton h-5 w-3/4 rounded-lg" />
              <div className="skeleton h-4 w-full rounded-lg" />
              <div className="skeleton h-4 w-1/3 rounded-lg" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-16">
          <AlertTriangle className="w-12 h-12 text-critical mb-3" />
          <p className="text-lg font-medium text-white/70">Search failed</p>
          <p className="text-sm text-white/40 mt-1">{error}</p>
          <Button variant="primary" className="mt-4" onClick={performSearch}>Retry</Button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Search className="w-12 h-12 text-white/10 mb-3" />
          <p className="text-lg font-medium text-white/50">No results found for <span className="text-white font-semibold">&ldquo;{query}&rdquo;</span></p>
          <p className="text-sm text-white/30 mt-1">Try different keywords or check your spelling.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-white/40">{total} result{total !== 1 ? 's' : ''} for &ldquo;{query}&rdquo;</p>
          <div className="space-y-3">
            {results.map(renderResultCard)}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-white/40">Page {page} of {totalPages}</p>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="w-4 h-4" /> Previous
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .map((p, idx, arr) => (
                    <span key={p} className="flex items-center gap-1">
                      {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-white/20 px-1">...</span>}
                      <button onClick={() => setPage(p)} className={clsx('w-8 h-8 rounded-lg text-sm font-medium transition-colors', p === page ? 'bg-safetrack-500 text-white' : 'text-white/40 hover:bg-white/5')}>{p}</button>
                    </span>
                  ))}
                <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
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