import type { CalendarEvent } from '../../../shared/types/models'

export const calendarService = {
  async list() {
    return (await window.bklife.calendar.list()) as CalendarEvent[]
  },
  async create(payload: {
    title: string
    startAt: string
    endAt: string
    description?: string
    location?: string
    colorTag?: string
  }) {
    return window.bklife.calendar.create({
      ...payload,
      allDay: false,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      reminders: [15],
      eventType: 'general'
    })
  },
  async delete(id: number) {
    return window.bklife.calendar.delete(id)
  }
}
