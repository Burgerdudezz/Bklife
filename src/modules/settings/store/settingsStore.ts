import { create } from 'zustand'
import { settingsService } from '../services/settingsService'

type SettingsState = {
  settings: Record<string, string>
  google: { connected: boolean; accountEmail: string | null; expiresAt: string | null }
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: {},
  google: { connected: false, accountEmail: null, expiresAt: null },
  loading: false,
  error: null,
  refresh: async () => {
    set({ loading: true, error: null })
    try {
      const response = (await settingsService.get()) as {
        settings: Record<string, string>
        google: { connected: boolean; accountEmail: string | null; expiresAt: string | null }
      }
      set({ settings: response.settings, google: response.google, loading: false })
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load settings', loading: false })
    }
  }
}))
