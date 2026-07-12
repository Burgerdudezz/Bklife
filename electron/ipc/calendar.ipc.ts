import { ipcMain } from 'electron'
import { getDatabase } from '../db/client'
import { calendarEventSchema, channel, idSchema } from './contracts'

const toEvent = (row: Record<string, unknown>) => ({
  id: Number(row.id),
  title: String(row.title),
  description: row.description ? String(row.description) : null,
  location: row.location ? String(row.location) : null,
  startAt: String(row.start_at),
  endAt: String(row.end_at),
  allDay: Boolean(row.all_day),
  timezone: String(row.timezone),
  reminders: row.reminders ? (JSON.parse(String(row.reminders)) as number[]) : [],
  colorTag: row.color_tag ? String(row.color_tag) : null,
  eventType: String(row.event_type),
  syncStatus: String(row.sync_status)
})

const queueExternalDeletion = (
  db: ReturnType<typeof getDatabase>,
  event: Record<string, unknown>
) => {
  if (!event.external_id) {
    return
  }

  const payload = JSON.stringify({
    externalId: String(event.external_id),
    provider: String(event.provider)
  })

  db.prepare(
    'INSERT INTO calendar_sync_queue(event_id, action, payload, status) VALUES (NULL, ?, ?, ?)'
  ).run('delete', payload, 'pending')
}

export const registerCalendarIpc = () => {
  ipcMain.handle(channel.calendarList, () => {
    const db = getDatabase()
    const rows = db
      .prepare('SELECT * FROM calendar_events ORDER BY start_at ASC, id DESC')
      .all() as Record<string, unknown>[]

    return rows.map(toEvent)
  })

  ipcMain.handle(channel.calendarCreate, (_, payload: unknown) => {
    const input = calendarEventSchema.parse(payload)
    const db = getDatabase()

    const result = db
      .prepare(
        `INSERT INTO calendar_events(
          title, description, location, start_at, end_at, all_day, timezone, reminders, color_tag, event_type, sync_status, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', CURRENT_TIMESTAMP)`
      )
      .run(
        input.title,
        input.description ?? null,
        input.location ?? null,
        input.startAt,
        input.endAt,
        Number(input.allDay),
        input.timezone,
        JSON.stringify(input.reminders),
        input.colorTag ?? null,
        input.eventType
      )

    db.prepare(
      'INSERT INTO calendar_sync_queue(event_id, action, payload, status) VALUES (?, ?, ?, ?)'
    ).run(result.lastInsertRowid, 'upsert', JSON.stringify(input), 'pending')

    return { id: Number(result.lastInsertRowid) }
  })

  ipcMain.handle(channel.calendarUpdate, (_, payload: unknown) => {
    const { id, ...event } = idSchema.merge(calendarEventSchema.partial()).parse(payload)
    const db = getDatabase()

    const existing = db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined

    if (!existing) {
      throw new Error('Event not found')
    }

    db.prepare(
      `UPDATE calendar_events
       SET title = ?, description = ?, location = ?, start_at = ?, end_at = ?, all_day = ?, timezone = ?, reminders = ?, color_tag = ?, event_type = ?, sync_status = 'pending', updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(
      event.title ?? String(existing.title),
      event.description ?? (existing.description ? String(existing.description) : null),
      event.location ?? (existing.location ? String(existing.location) : null),
      event.startAt ?? String(existing.start_at),
      event.endAt ?? String(existing.end_at),
      Number(event.allDay ?? Boolean(existing.all_day)),
      event.timezone ?? String(existing.timezone),
      JSON.stringify(event.reminders ?? (existing.reminders ? JSON.parse(String(existing.reminders)) : [])),
      event.colorTag ?? (existing.color_tag ? String(existing.color_tag) : null),
      event.eventType ?? String(existing.event_type),
      id
    )

    db.prepare(
      'INSERT INTO calendar_sync_queue(event_id, action, payload, status) VALUES (?, ?, ?, ?)'
    ).run(id, 'upsert', JSON.stringify(payload), 'pending')

    return { ok: true }
  })

  ipcMain.handle(channel.calendarDelete, (_, payload: unknown) => {
    const { id } = idSchema.parse(payload)
    const db = getDatabase()
    const deleteEvent = db.transaction(() => {
      const existing = db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(id) as
        | Record<string, unknown>
        | undefined

      if (!existing) {
        return
      }

      queueExternalDeletion(db, existing)
      db.prepare('DELETE FROM calendar_events WHERE id = ?').run(id)
    })

    deleteEvent()

    return { ok: true }
  })

  ipcMain.handle(channel.calendarClear, () => {
    const db = getDatabase()
    const clearEvents = db.transaction(() => {
      const events = db.prepare('SELECT * FROM calendar_events').all() as Record<string, unknown>[]

      for (const event of events) {
        queueExternalDeletion(db, event)
      }

      return Number(db.prepare('DELETE FROM calendar_events').run().changes)
    })

    return { ok: true, deletedCount: clearEvents() }
  })
}
