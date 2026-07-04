import { create } from 'zustand';
import type { Report, PaginatedResponse } from '@/types';

interface ReportFilters {
  search?: string;
  type?: string;
  status?: string;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface ReportState {
  reports: Report[];
  selectedReport: Report | null;
  filters: ReportFilters;
  meta: PaginatedResponse<Report>['meta'] | null;
  isLoading: boolean;
  generating: boolean;
  error: string | null;
  setReports: (reports: Report[]) => void;
  setSelectedReport: (report: Report | null) => void;
  setFilters: (filters: Partial<ReportFilters>) => void;
  setMeta: (meta: PaginatedResponse<Report>['meta']) => void;
  setLoading: (loading: boolean) => void;
  setGenerating: (generating: boolean) => void;
  setError: (error: string | null) => void;
  addReport: (report: Report) => void;
  updateReport: (id: string, partial: Partial<Report>) => void;
  removeReport: (id: string) => void;
  reset: () => void;
}

const defaultFilters: ReportFilters = {
  page: 1,
  limit: 20,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export const useReportStore = create<ReportState>()((set) => ({
  reports: [],
  selectedReport: null,
  filters: { ...defaultFilters },
  meta: null,
  isLoading: false,
  generating: false,
  error: null,

  setReports: (reports) => set({ reports }),
  setSelectedReport: (selectedReport) => set({ selectedReport }),
  setFilters: (partial) =>
    set((s) => ({ filters: { ...s.filters, ...partial } })),
  setMeta: (meta) => set({ meta }),
  setLoading: (isLoading) => set({ isLoading }),
  setGenerating: (generating) => set({ generating }),
  setError: (error) => set({ error }),
  addReport: (report) =>
    set((s) => ({ reports: [report, ...s.reports] })),
  updateReport: (id, partial) =>
    set((s) => ({
      reports: s.reports.map((r) => (r.id === id ? { ...r, ...partial } : r)),
    })),
  removeReport: (id) =>
    set((s) => ({ reports: s.reports.filter((r) => r.id !== id) })),
  reset: () =>
    set({
      reports: [],
      selectedReport: null,
      filters: { ...defaultFilters },
      meta: null,
      isLoading: false,
      generating: false,
      error: null,
    }),
}));
