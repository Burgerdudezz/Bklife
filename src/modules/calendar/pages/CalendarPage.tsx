import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { calendarService } from '../services/calendarService'
import { useCalendarStore } from '../store/calendarStore'
import './CalendarPage.css'

const defaultStart = dayjs().minute(0).second(0).add(1, 'hour').format('YYYY-MM-DDTHH:mm')
const defaultEnd = dayjs(defaultStart).add(1, 'hour').format('YYYY-MM-DDTHH:mm')
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const eventColors = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#0891b2', '#dc2626']

export const CalendarPage = () => {
  const { events, loading, error, refresh } = useCalendarStore()
  const [title, setTitle] = useState('')
  const [startAt, setStartAt] = useState(defaultStart)
  const [endAt, setEndAt] = useState(defaultEnd)
  const [search, setSearch] = useState('')
  const [visibleMonth, setVisibleMonth] = useState(dayjs().startOf('month'))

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

  const todayEvents = useMemo(
    () => filtered.filter((event) => dayjs(event.startAt).isSame(dayjs(), 'day')),
    [filtered]
  )

  const nextSevenDays = useMemo(() => filtered.filter((event) => {
    const date = dayjs(event.startAt)
    return date.isAfter(dayjs().startOf('day')) && date.isBefore(dayjs().add(7, 'day').endOf('day'))
  }), [filtered])

  const monthDays = useMemo(() => {
    const gridStart = visibleMonth.startOf('month').startOf('week')
    return Array.from({ length: 42 }, (_, index) => gridStart.add(index, 'day'))
  }, [visibleMonth])

  const eventsByDay = useMemo(() => {
    return filtered.reduce<Record<string, typeof filtered>>((acc, event) => {
      const key = dayjs(event.startAt).format('YYYY-MM-DD')
      acc[key] = acc[key] ? [...acc[key], event] : [event]
      return acc
    }, {})
  }, [filtered])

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
    <section className="calendar-page">
      <header className="calendar-toolbar">
        <div className="calendar-title-group">
          <h2>Calendar</h2>
          <span>{visibleMonth.format('MMMM YYYY')}</span>
        </div>
        <div className="calendar-toolbar-actions">
          <button type="button" className="ghost-button" onClick={() => setVisibleMonth(dayjs().startOf('month'))}>
            Today
          </button>
          <button type="button" className="icon-button" aria-label="Previous month" onClick={() => setVisibleMonth((month) => month.subtract(1, 'month'))}>
            ‹
          </button>
          <button type="button" className="icon-button" aria-label="Next month" onClick={() => setVisibleMonth((month) => month.add(1, 'month'))}>
            ›
          </button>
          <button type="button" onClick={() => void refresh()} disabled={loading}>
            Refresh
          </button>
        </div>
      </header>

      {error ? <p className="calendar-error">{error}</p> : null}

      <div className="calendar-layout">
        <aside className="calendar-sidebar">
          <section className="calendar-panel">
            <h3>Create Event</h3>
            <form className="calendar-form" onSubmit={(event) => void submit(event)}>
              <label htmlFor="event-title">Title</label>
              <input
                id="event-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Class, deadline, meeting..."
                required
              />

              <label htmlFor="event-start">Start</label>
              <input
                id="event-start"
                type="datetime-local"
                value={startAt}
                onChange={(event) => setStartAt(event.target.value)}
              />

              <label htmlFor="event-end">End</label>
              <input
                id="event-end"
                type="datetime-local"
                value={endAt}
                onChange={(event) => setEndAt(event.target.value)}
              />

              <button type="submit">Save Event</button>
            </form>
          </section>

          <section className="calendar-panel">
            <h3>Find Events</h3>
            <label className="sr-only" htmlFor="event-search">Search</label>
            <input
              id="event-search"
              placeholder="Search by title"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="calendar-stats">
              <p><strong>{todayEvents.length}</strong> today</p>
              <p><strong>{nextSevenDays.length}</strong> next 7 days</p>
              <p><strong>{filtered.length}</strong> total shown</p>
            </div>
          </section>
        </aside>

        <div className="calendar-month">
          <div className="calendar-weekdays">
            {weekdays.map((weekday) => (
              <div key={weekday}>{weekday}</div>
            ))}
          </div>

          <div className="calendar-grid">
            {monthDays.map((day) => {
              const key = day.format('YYYY-MM-DD')
              const dayEvents = eventsByDay[key] ?? []
              const hiddenCount = Math.max(dayEvents.length - 3, 0)

              return (
                <article
                  key={key}
                  className={[
                    'calendar-day',
                    day.isSame(visibleMonth, 'month') ? '' : 'outside-month',
                    day.isSame(dayjs(), 'day') ? 'today' : ''
                  ].filter(Boolean).join(' ')}
                >
                  <div className="calendar-day-number">{day.format('D')}</div>
                  <div className="calendar-day-events">
                    {dayEvents.slice(0, 3).map((event, index) => (
                      <div key={event.id} className="calendar-event-chip">
                        <span style={{ backgroundColor: event.colorTag ?? eventColors[index % eventColors.length] }} />
                        <span>{dayjs(event.startAt).format('h:mm A')}</span>
                        <strong>{event.title}</strong>
                        <button
                          type="button"
                          aria-label={`Delete ${event.title}`}
                          onClick={() =>
                            void calendarService.delete(event.id).then(async () => {
                              await refresh()
                            })
                          }
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {hiddenCount ? <small>{hiddenCount} more</small> : null}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </div>

      <section className="calendar-agenda">
        <h3>Upcoming</h3>
        <ul>
          {filtered.length ? (
            filtered.slice(0, 8).map((event) => (
              <li key={event.id}>
                <div>
                  <strong>{event.title}</strong>
                  <p>{new Date(event.startAt).toLocaleString()} - {new Date(event.endAt).toLocaleString()}</p>
                </div>
                <small>{event.syncStatus}</small>
              </li>
            ))
          ) : (
            <li>No events yet</li>
          )}
        </ul>
      </section>
    </section>
  )
}
