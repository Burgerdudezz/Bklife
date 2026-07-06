import { create } from 'zustand'
import type { CalorieEntry } from '../../../shared/types/models'
import { calorieService } from '../services/calorieService'

type CalorieState = {
  entries: CalorieEntry[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useCalorieStore = create<CalorieState>((set) => ({
  entries: [],
  loading: false,
  error: null,
  refresh: async () => {
    set({ loading: true, error: null })
    try {
      const entries = await calorieService.listEntries()
      set({ entries, loading: false })
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load calories data', loading: false })
    }
  }
}))
