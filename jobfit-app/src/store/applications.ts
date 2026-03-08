import { create } from 'zustand';
import type { Application, ApplicationStatus } from '../types';
import { api } from '../services/api/client';

interface ApplicationsState {
  applications: Application[];
  loading: boolean;
  error: string | null;
  filters: {
    status: ApplicationStatus | null;
    company: string;
    search: string;
  };

  fetchApplications: () => Promise<void>;
  createApplication: (data: Partial<Application>) => Promise<Application>;
  updateApplication: (id: string, data: Partial<Application>) => Promise<void>;
  deleteApplication: (id: string) => Promise<void>;
  setFilter: (key: string, value: unknown) => void;
  getFiltered: () => Application[];
}

export const useApplicationsStore = create<ApplicationsState>((set, get) => ({
  applications: [],
  loading: false,
  error: null,
  filters: {
    status: null,
    company: '',
    search: '',
  },

  fetchApplications: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/applications');
      set({ applications: data });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch applications';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  createApplication: async (appData) => {
    const { data } = await api.post('/applications', appData);
    set((state) => ({ applications: [data, ...state.applications] }));
    return data;
  },

  updateApplication: async (id, appData) => {
    const { data } = await api.put(`/applications/${id}`, appData);
    set((state) => ({
      applications: state.applications.map((app) =>
        app.id === id ? { ...app, ...data } : app
      ),
    }));
  },

  deleteApplication: async (id) => {
    await api.delete(`/applications/${id}`);
    set((state) => ({
      applications: state.applications.filter((app) => app.id !== id),
    }));
  },

  setFilter: (key, value) => {
    set((state) => ({
      filters: { ...state.filters, [key]: value },
    }));
  },

  getFiltered: () => {
    const { applications, filters } = get();
    return applications.filter((app) => {
      if (filters.status && app.status !== filters.status) return false;
      if (filters.company && !app.company.toLowerCase().includes(filters.company.toLowerCase()))
        return false;
      if (filters.search) {
        const term = filters.search.toLowerCase();
        return (
          app.job_title.toLowerCase().includes(term) ||
          app.company.toLowerCase().includes(term)
        );
      }
      return true;
    });
  },
}));
