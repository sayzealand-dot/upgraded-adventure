import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppSettings {
  sidebarCollapsed: boolean;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  theme: 'dark' | 'light';
  language: string;
  timezone: string;
  itemsPerPage: number;
}

interface SettingsState {
  settings: AppSettings;
  serverSettings: Record<string, string>;
  isLoading: boolean;
  error: string | null;
  updateSettings: (partial: Partial<AppSettings>) => void;
  setServerSettings: (settings: Record<string, string>) => void;
  updateServerSetting: (key: string, value: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const defaultSettings: AppSettings = {
  sidebarCollapsed: false,
  notificationsEnabled: true,
  emailNotifications: true,
  smsNotifications: false,
  theme: 'dark',
  language: 'en',
  timezone: 'Africa/Mogadishu',
  itemsPerPage: 20,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: { ...defaultSettings },
      serverSettings: {},
      isLoading: false,
      error: null,

      updateSettings: (partial) =>
        set((s) => ({ settings: { ...s.settings, ...partial } })),

      setServerSettings: (serverSettings) => set({ serverSettings }),
      updateServerSetting: (key, value) =>
        set((s) => ({
          serverSettings: { ...s.serverSettings, [key]: value },
        })),

      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      reset: () =>
        set({
          settings: { ...defaultSettings },
          serverSettings: {},
          isLoading: false,
          error: null,
        }),
    }),
    {
      name: 'safetrack-settings',
      partialize: (state) => ({ settings: state.settings }),
    },
  ),
);
