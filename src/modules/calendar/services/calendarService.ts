import type { CalendarEvent } from '../../../shared/types/models'
import type { BklifeApi } from '../../../shared/types/ipc'

const getBklifeApi = (): BklifeApi => {
  if (!window.bklife) {
    throw new Error('Bklife API is unavailable. Open the app in Electron with npm run dev, not the Vite browser tab.')
  }

  return window.bklife
}

export const calendarService = {
  async list() {
    return (await getBklifeApi().calendar.list()) as CalendarEvent[]
  },
  async create(payload: {
    title: string
    startAt: string
    endAt: string
    description?: string
    location?: string
    colorTag?: string
  }) {
    return getBklifeApi().calendar.create({
      ...payload,
      allDay: false,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      reminders: [15],
      eventType: 'general'
    })
  },
  async delete(id: number) {
    return getBklifeApi().calendar.delete(id)
  },
  async clear() {
    return getBklifeApi().calendar.clear()
  }
}
