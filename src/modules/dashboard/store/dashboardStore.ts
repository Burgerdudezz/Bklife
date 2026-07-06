import { create } from 'zustand'
import { dashboardService } from '../services/dashboardService'

type DashboardSummary = {
  today: string
  upcomingEvents: Array<{ id: number; title: string; start_at: string; sync_status: string }>
  budget: { spent: number; income: number }
  calories: { consumed: number; goal: number }
}

type DashboardState = {
  summary: DashboardSummary | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useDashboardStore = create<DashboardState>((set) => ({
  summary: null,
  loading: false,
  error: null,
  refresh: async () => {
    set({ loading: true, error: null })
    try {
      const summary = (await dashboardService.summary()) as DashboardSummary
      set({ summary, loading: false })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load dashboard data',
        loading: false
      })
    }
  }
}))
