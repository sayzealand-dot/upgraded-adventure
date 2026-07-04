import { create } from 'zustand';
import type { Incident, PaginatedResponse } from '@/types';

interface IncidentFilters {
  search?: string;
  severity?: string;
  status?: string;
  region?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface IncidentState {
  incidents: Incident[];
  selectedIncident: Incident | null;
  filters: IncidentFilters;
  meta: PaginatedResponse<Incident>['meta'] | null;
  isLoading: boolean;
  error: string | null;
  setIncidents: (incidents: Incident[]) => void;
  setSelectedIncident: (incident: Incident | null) => void;
  setFilters: (filters: Partial<IncidentFilters>) => void;
  resetFilters: () => void;
  setMeta: (meta: PaginatedResponse<Incident>['meta']) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addIncident: (incident: Incident) => void;
  updateIncident: (id: string, partial: Partial<Incident>) => void;
  removeIncident: (id: string) => void;
  reset: () => void;
}

const defaultFilters: IncidentFilters = {
  page: 1,
  limit: 20,
  sortBy: 'incidentDate',
  sortOrder: 'desc',
};

export const useIncidentStore = create<IncidentState>()((set) => ({
  incidents: [],
  selectedIncident: null,
  filters: { ...defaultFilters },
  meta: null,
  isLoading: false,
  error: null,

  setIncidents: (incidents) => set({ incidents }),
  setSelectedIncident: (selectedIncident) => set({ selectedIncident }),
  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial, page: partial.page ?? 1 },
    })),
  resetFilters: () => set({ filters: { ...defaultFilters } }),
  setMeta: (meta) => set({ meta }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  addIncident: (incident) =>
    set((state) => ({ incidents: [incident, ...state.incidents] })),

  updateIncident: (id, partial) =>
    set((state) => ({
      incidents: state.incidents.map((i) => (i.id === id ? { ...i, ...partial } : i)),
      selectedIncident:
        state.selectedIncident?.id === id
          ? { ...state.selectedIncident, ...partial }
          : state.selectedIncident,
    })),

  removeIncident: (id) =>
    set((state) => ({
      incidents: state.incidents.filter((i) => i.id !== id),
      selectedIncident:
        state.selectedIncident?.id === id ? null : state.selectedIncident,
    })),

  reset: () =>
    set({
      incidents: [],
      selectedIncident: null,
      filters: { ...defaultFilters },
      meta: null,
      isLoading: false,
      error: null,
    }),
}));
