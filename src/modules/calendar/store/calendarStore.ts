import { create } from 'zustand'
import type { CalendarEvent } from '../../../shared/types/models'
import { calendarService } from '../services/calendarService'

type CalendarState = {
  events: CalendarEvent[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useCalendarStore = create<CalendarState>((set) => ({
  events: [],
  loading: false,
  error: null,
  refresh: async () => {
    set({ loading: true, error: null })
    try {
      const events = await calendarService.list()
      set({ events, loading: false })
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load events', loading: false })
    }
  }
}))
