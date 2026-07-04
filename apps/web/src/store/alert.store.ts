import { create } from 'zustand';
import type { Alert, PaginatedResponse } from '@/types';

interface AlertFilters {
  search?: string;
  severity?: string;
  status?: string;
  page: number;
  limit: number;
}

interface AlertState {
  alerts: Alert[];
  selectedAlert: Alert | null;
  unreadCount: number;
  filters: AlertFilters;
  meta: PaginatedResponse<Alert>['meta'] | null;
  isLoading: boolean;
  error: string | null;
  setAlerts: (alerts: Alert[]) => void;
  setSelectedAlert: (alert: Alert | null) => void;
  setUnreadCount: (count: number) => void;
  decrementUnread: () => void;
  setFilters: (filters: Partial<AlertFilters>) => void;
  setMeta: (meta: PaginatedResponse<Alert>['meta']) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addAlert: (alert: Alert) => void;
  updateAlert: (id: string, partial: Partial<Alert>) => void;
  dismissAlert: (id: string) => void;
  reset: () => void;
}

export const useAlertStore = create<AlertState>()((set) => ({
  alerts: [],
  selectedAlert: null,
  unreadCount: 0,
  filters: { page: 1, limit: 20 },
  meta: null,
  isLoading: false,
  error: null,

  setAlerts: (alerts) => set({ alerts }),
  setSelectedAlert: (selectedAlert) => set({ selectedAlert }),
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  decrementUnread: () =>
    set((s) => ({ unreadCount: Math.max(0, s.unreadCount - 1) })),
  setFilters: (partial) =>
    set((s) => ({ filters: { ...s.filters, ...partial } })),
  setMeta: (meta) => set({ meta }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  addAlert: (alert) =>
    set((s) => ({ alerts: [alert, ...s.alerts], unreadCount: s.unreadCount + 1 })),
  updateAlert: (id, partial) =>
    set((s) => ({
      alerts: s.alerts.map((a) => (a.id === id ? { ...a, ...partial } : a)),
    })),
  dismissAlert: (id) =>
    set((s) => ({
      alerts: s.alerts.filter((a) => a.id !== id),
    })),
  reset: () =>
    set({
      alerts: [],
      selectedAlert: null,
      unreadCount: 0,
      filters: { page: 1, limit: 20 },
      meta: null,
      isLoading: false,
      error: null,
    }),
}));
