import { create } from 'zustand';
import type { AnalyticsData } from '@/types';

interface AnalyticsFilters {
  dateFrom: string;
  dateTo: string;
  region?: string;
  category?: string;
  granularity: 'day' | 'week' | 'month' | 'quarter';
}

interface AnalyticsState {
  overview: AnalyticsData | null;
  timeline: any[];
  regions: any[];
  sources: any[];
  tags: any[];
  heatmap: any[];
  filters: AnalyticsFilters;
  isLoading: boolean;
  error: string | null;
  setOverview: (data: AnalyticsData) => void;
  setTimeline: (data: any[]) => void;
  setRegions: (data: any[]) => void;
  setSources: (data: any[]) => void;
  setTags: (data: any[]) => void;
  setHeatmap: (data: any[]) => void;
  setFilters: (filters: Partial<AnalyticsFilters>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useAnalyticsStore = create<AnalyticsState>()((set) => ({
  overview: null,
  timeline: [],
  regions: [],
  sources: [],
  tags: [],
  heatmap: [],
  filters: {
    dateFrom: new Date(Date.now() - 30 * 86400000).toISOString(),
    dateTo: new Date().toISOString(),
    granularity: 'day',
  },
  isLoading: false,
  error: null,

  setOverview: (overview) => set({ overview }),
  setTimeline: (timeline) => set({ timeline }),
  setRegions: (regions) => set({ regions }),
  setSources: (sources) => set({ sources }),
  setTags: (tags) => set({ tags }),
  setHeatmap: (heatmap) => set({ heatmap }),
  setFilters: (partial) =>
    set((s) => ({ filters: { ...s.filters, ...partial } })),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () =>
    set({
      overview: null,
      timeline: [],
      regions: [],
      sources: [],
      tags: [],
      heatmap: [],
      filters: {
        dateFrom: new Date(Date.now() - 30 * 86400000).toISOString(),
        dateTo: new Date().toISOString(),
        granularity: 'day',
      },
      isLoading: false,
      error: null,
    }),
}));
