import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usersApi } from '@/api/endpoints';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Search, ChevronLeft, ChevronRight, AlertTriangle,
  Users, Shield, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { User, PaginatedResponse } from '@/types';

export default function UsersPage() {
  const { user, hasRole } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<User>['meta'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const isAdmin = hasRole('SUPER_ADMIN', 'ADMIN');

  const buildParams = useCallback(() => {
    const params: Record<string, any> = { page, limit: 10 };
    if (search) params.search = search;
    return params;
  }, [search, page]);

  useEffect(() => {
    let cancelled = false;
    async function fetchUsers() {
      setLoading(true);
      setError('');
      try {
        const response = await usersApi.getAll(buildParams());
        const data = response.data as any;
        if (!cancelled) {
          setUsers(data.data || []);
          setMeta(data.meta || null);
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.response?.data?.message || err?.message || 'Failed to load users');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchUsers();
    return () => { cancelled = true; };
  }, [buildParams]);

  const handleToggleStatus = async (targetUser: User) => {
    if (!confirm(`Are you sure you want to ${targetUser.isActive ? 'deactivate' : 'activate'} this user?`)) return;
    setActionLoading(targetUser.id);
    try {
      if (targetUser.isActive) {
        await usersApi.deactivate(targetUser.id);
      } else {
        await usersApi.activate(targetUser.id);
      }
      setUsers((prev) => prev.map((u) => u.id === targetUser.id ? { ...u, isActive: !u.isActive } : u));
    } catch { alert('Failed to update user status'); }
    finally { setActionLoading(null); }
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-critical/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-critical" />
          </div>
          <p className="text-white text-lg font-semibold">Failed to load users</p>
          <p className="text-white/40 text-sm mt-1">{error}</p>
          <Button variant="primary" className="mt-6" onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="flex items-center gap-2.5 mb-1">
          <h1 className="text-2xl font-bold text-white tracking-tight">Users Management</h1>
          <div className="px-2 py-0.5 rounded-full bg-safetrack-500/10 border border-safetrack-500/20">
            <span className="text-[10px] font-semibold text-safetrack-400 uppercase tracking-wider">Admin</span>
          </div>
        </div>
        <p className="text-white/40 text-sm">Manage user accounts and permissions</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="card-premium p-5">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-white/40 mb-1.5 font-medium">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search users by name or email..." className="input text-sm pl-9 w-full" />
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
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Users className="w-12 h-12 text-white/10 mb-3" />
              <p className="text-lg font-medium text-white/50">No users found</p>
              <p className="text-white/30 text-sm mt-1">Try adjusting your search.</p>
            </div>
          ) : (
            <table className="table-premium">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <motion.tr key={u.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.03 }}>
                    <td><span className="text-white font-medium text-sm">{u.firstName} {u.lastName}</span></td>
                    <td><span className="text-sm text-white/50">{u.email}</span></td>
                    <td><Badge value={u.role.name} /></td>
                    <td><Badge variant="status" value={u.isActive ? 'ACTIVE' : 'INACTIVE'} /></td>
                    <td><span className="text-sm text-white/40 whitespace-nowrap">{u.lastLoginAt ? format(new Date(u.lastLoginAt), 'MMM dd, yyyy') : 'Never'}</span></td>
                    <td>
                      {isAdmin && (
                        <button onClick={() => handleToggleStatus(u)} disabled={actionLoading === u.id || u.id === user?.id} className={clsx('flex items-center gap-1.5 text-sm font-medium transition-colors disabled:opacity-50', u.isActive ? 'text-critical/70 hover:text-critical' : 'text-success/70 hover:text-success')} title={u.isActive ? 'Deactivate' : 'Activate'}>
                          {actionLoading === u.id ? (
                            <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                          ) : u.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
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