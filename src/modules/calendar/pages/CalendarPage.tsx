import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { calendarService } from '../services/calendarService'
import { useCalendarStore } from '../store/calendarStore'

const defaultStart = dayjs().minute(0).second(0).add(1, 'hour').format('YYYY-MM-DDTHH:mm')
const defaultEnd = dayjs(defaultStart).add(1, 'hour').format('YYYY-MM-DDTHH:mm')

export const CalendarPage = () => {
  const { events, loading, error, refresh } = useCalendarStore()
  const [title, setTitle] = useState('')
  const [startAt, setStartAt] = useState(defaultStart)
  const [endAt, setEndAt] = useState(defaultEnd)
  const [search, setSearch] = useState('')

  useEffect(() => {
    void refresh()
  }, [refresh])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) {
      return events
    }

    return events.filter((event) => event.title.toLowerCase().includes(query))
  }, [events, search])

  const todayEvents = filtered.filter((event) => dayjs(event.startAt).isSame(dayjs(), 'day'))
  const nextSevenDays = filtered.filter((event) => {
    const date = dayjs(event.startAt)
    return date.isAfter(dayjs().startOf('day')) && date.isBefore(dayjs().add(7, 'day').endOf('day'))
  })

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      return
    }

    await calendarService.create({ title, startAt: new Date(startAt).toISOString(), endAt: new Date(endAt).toISOString() })
    setTitle('')
    await refresh()
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>Calendar</h2>
        <button onClick={() => void refresh()} disabled={loading}>
          Refresh
        </button>
      </div>
      {error ? <p>{error}</p> : null}
      <div className="grid-2">
        <div className="card">
          <h3>Add Event</h3>
          <form className="form" onSubmit={(event) => void submit(event)}>
            <div className="form-row">
              <label htmlFor="event-title">Title</label>
              <input
                id="event-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </div>
            <div className="form-row">
              <label htmlFor="event-start">Start</label>
              <input
                id="event-start"
                type="datetime-local"
                value={startAt}
                onChange={(event) => setStartAt(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="event-end">End</label>
              <input
                id="event-end"
                type="datetime-local"
                value={endAt}
                onChange={(event) => setEndAt(event.target.value)}
              />
            </div>
            <button type="submit">Save Event</button>
          </form>
        </div>
        <div className="card">
          <h3>Search + Views</h3>
          <div className="form-row">
            <label htmlFor="event-search">Search</label>
            <input
              id="event-search"
              placeholder="Find event"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <p style={{ marginTop: '0.75rem' }}>Today: {todayEvents.length}</p>
          <p>Next 7 Days: {nextSevenDays.length}</p>
          <p style={{ color: '#475569', marginTop: '0.5rem' }}>
            Views: month/week/day adapters are intentionally isolated for BKalendar migration.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>All Events</h3>
        <ul className="list">
          {filtered.length ? (
            filtered.map((event) => (
              <li key={event.id} className="list-item">
                <div>
                  <strong>{event.title}</strong>
                  <p>
                    {new Date(event.startAt).toLocaleString()} - {new Date(event.endAt).toLocaleString()}
                  </p>
                  <small>Sync: {event.syncStatus}</small>
                </div>
                <button
                  type="button"
                  className="danger"
                  onClick={() =>
                    void calendarService.delete(event.id).then(async () => {
                      await refresh()
                    })
                  }
                >
                  Delete
                </button>
              </li>
            ))
          ) : (
            <li className="list-item">No events yet</li>
          )}
        </ul>
      </div>
    </section>
  )
}
