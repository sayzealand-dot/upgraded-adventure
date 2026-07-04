import { create } from 'zustand';
import type { DashboardStats, DashboardWidget } from '@/types';

interface DashboardState {
  stats: DashboardStats | null;
  widgets: DashboardWidget[];
  dateRange: { from: string; to: string };
  isLoading: boolean;
  error: string | null;
  setStats: (stats: DashboardStats) => void;
  setWidgets: (widgets: DashboardWidget[]) => void;
  addWidget: (widget: DashboardWidget) => void;
  removeWidget: (id: string) => void;
  updateWidget: (id: string, partial: Partial<DashboardWidget>) => void;
  reorderWidgets: (widgets: DashboardWidget[]) => void;
  setDateRange: (range: { from: string; to: string }) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useDashboardStore = create<DashboardState>()((set) => ({
  stats: null,
  widgets: [],
  dateRange: {
    from: new Date(Date.now() - 30 * 86400000).toISOString(),
    to: new Date().toISOString(),
  },
  isLoading: false,
  error: null,

  setStats: (stats) => set({ stats }),
  setWidgets: (widgets) => set({ widgets }),
  addWidget: (widget) => set((s) => ({ widgets: [...s.widgets, widget] })),
  removeWidget: (id) =>
    set((s) => ({ widgets: s.widgets.filter((w) => w.id !== id) })),
  updateWidget: (id, partial) =>
    set((s) => ({
      widgets: s.widgets.map((w) => (w.id === id ? { ...w, ...partial } : w)),
    })),
  reorderWidgets: (widgets) => set({ widgets }),
  setDateRange: (dateRange) => set({ dateRange }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () =>
    set({
      stats: null,
      widgets: [],
      dateRange: {
        from: new Date(Date.now() - 30 * 86400000).toISOString(),
        to: new Date().toISOString(),
      },
      isLoading: false,
      error: null,
    }),
}));
