import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { calendarService } from '../services/calendarService'
import { parseBkScheduleText } from '../services/bkScheduleParser'
import { useCalendarStore } from '../store/calendarStore'
import type { CalendarEvent } from '../../../shared/types/models'
import './CalendarPage.css'

const defaultStart = dayjs().minute(0).second(0).add(1, 'hour').format('YYYY-MM-DDTHH:mm')
const defaultEnd = dayjs(defaultStart).add(1, 'hour').format('YYYY-MM-DDTHH:mm')
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const eventColors = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#0891b2', '#dc2626']
const timelineHours = Array.from({ length: 18 }, (_, index) => index + 7)
const timelineStartHour = timelineHours[0]
const timelineEndHour = 24
const hourHeight = 72

type CalendarInputMode = 'manual' | 'bk'

const getDescriptionValue = (description: string | null, label: string) => {
  return description?.match(new RegExp(`^${label}:\\s*(.+)$`, 'm'))?.[1]?.trim() ?? null
}

const getSubjectColorKey = (event: { title: string; description?: string | null }) => {
  const source = event.description?.match(/^(?:Course|Exam):\s*(.+)$/m)?.[1] ?? event.title
  const courseId = source.match(/\b[A-Z]{2}\d{4}\b/i)?.[0]

  return courseId?.toUpperCase() ?? source.trim().toLowerCase()
}

const takeRandomColor = (availableColors: string[]) => {
  if (!availableColors.length) {
    availableColors.push(...eventColors)
  }

  const index = Math.floor(Math.random() * availableColors.length)
  return availableColors.splice(index, 1)[0] ?? '#2563eb'
}

const getEventDisplayDetails = (event: CalendarEvent) => {
  const course = getDescriptionValue(event.description, 'Course')

  return {
    title: course ?? event.title,
    classGroup: getDescriptionValue(event.description, 'Class group'),
    examType: getDescriptionValue(event.description, 'Exam type'),
    credits: getDescriptionValue(event.description, 'Credits'),
    tuitionCredits: getDescriptionValue(event.description, 'Tuition credits'),
    period: getDescriptionValue(event.description, 'Period'),
    campus: getDescriptionValue(event.description, 'Campus'),
    studyWeeks: getDescriptionValue(event.description, 'Study weeks')
  }
}

const getTimelinePosition = (event: CalendarEvent) => {
  const start = dayjs(event.startAt)
  const end = dayjs(event.endAt)
  const startMinutes = Math.max(0, (start.hour() - timelineStartHour) * 60 + start.minute())
  const durationMinutes = Math.max(30, end.diff(start, 'minute'))

  return {
    top: (startMinutes / 60) * hourHeight,
    height: (durationMinutes / 60) * hourHeight
  }
}

export const CalendarPage = () => {
  const { events, loading, error, refresh } = useCalendarStore()
  const [inputMode, setInputMode] = useState<CalendarInputMode>('manual')
  const [title, setTitle] = useState('')
  const [startAt, setStartAt] = useState(defaultStart)
  const [endAt, setEndAt] = useState(defaultEnd)
  const [search, setSearch] = useState('')
  const [visibleMonth, setVisibleMonth] = useState(dayjs().startOf('month'))
  const [bkScheduleText, setBkScheduleText] = useState('')
  const [importing, setImporting] = useState(false)
  const [importStatus, setImportStatus] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState(dayjs().format('YYYY-MM-DD'))
  const [expandedEventId, setExpandedEventId] = useState<number | null>(null)
  const [clearing, setClearing] = useState(false)
  const [calendarActionError, setCalendarActionError] = useState<string | null>(null)
  const [calendarActionStatus, setCalendarActionStatus] = useState<string | null>(null)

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

  const nextSevenDays = useMemo(
    () =>
      filtered.filter((event) => {
        const date = dayjs(event.startAt)
        return date.isAfter(dayjs().startOf('day')) && date.isBefore(dayjs().add(7, 'day').endOf('day'))
      }),
    [filtered]
  )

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

  const parsedBkEvents = useMemo(() => parseBkScheduleText(bkScheduleText), [bkScheduleText])

  const selectedDayEvents = useMemo(() => {
    return [...(eventsByDay[selectedDay] ?? [])].sort(
      (left, right) => new Date(left.startAt).getTime() - new Date(right.startAt).getTime()
    )
  }, [eventsByDay, selectedDay])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      return
    }

    await calendarService.create({
      title,
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString()
    })
    setTitle('')
    await refresh()
  }

  const importBkEvents = async () => {
    if (!parsedBkEvents.length) {
      setImportStatus('No recognizable BK schedule events found yet.')
      return
    }

    setImporting(true)
    setImportStatus(null)
    try {
      const batchColors = new Map<string, string>()
      const storedEvents = await calendarService.list()

      for (const storedEvent of storedEvents) {
        const colorKey = getSubjectColorKey(storedEvent)
        if (storedEvent.colorTag && !batchColors.has(colorKey)) {
          batchColors.set(colorKey, storedEvent.colorTag)
        }
      }

      const usedColors = new Set(batchColors.values())
      const availableColors = eventColors.filter((color) => !usedColors.has(color))

      for (const event of parsedBkEvents) {
        const colorKey = getSubjectColorKey(event)
        const color = batchColors.get(colorKey) ?? takeRandomColor(availableColors)
        batchColors.set(colorKey, color)

        await calendarService.create({
          title: event.title,
          startAt: event.startAt,
          endAt: event.endAt,
          description: event.description,
          location: event.location,
          colorTag: color
        })
      }

      setBkScheduleText('')
      await refresh()
      setImportStatus(`Imported ${parsedBkEvents.length} events into the calendar.`)
    } catch (error) {
      setImportStatus(error instanceof Error ? error.message : 'Import failed.')
    } finally {
      setImporting(false)
    }
  }

  const deleteCalendarEvent = async (event: CalendarEvent) => {
    if (!window.confirm(`Delete "${event.title}"?`)) {
      return
    }

    setCalendarActionError(null)
    setCalendarActionStatus(null)
    try {
      await calendarService.delete(event.id)
      setExpandedEventId(null)
      await refresh()
      setCalendarActionStatus(`Deleted "${event.title}".`)
    } catch (error) {
      setCalendarActionError(error instanceof Error ? error.message : 'Could not delete the event.')
    }
  }

  const clearAllEvents = async () => {
    if (!events.length || clearing) {
      return
    }

    if (!window.confirm(`Delete all ${events.length} calendar events? This cannot be undone.`)) {
      return
    }

    setClearing(true)
    setCalendarActionError(null)
    setCalendarActionStatus(null)
    try {
      const result = await calendarService.clear()
      setExpandedEventId(null)
      await refresh()
      setCalendarActionStatus(`Deleted ${result.deletedCount} calendar events.`)
    } catch (error) {
      setCalendarActionError(error instanceof Error ? error.message : 'Could not clear the calendar.')
    } finally {
      setClearing(false)
    }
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
          <button
            type="button"
            className="icon-button"
            aria-label="Previous month"
            onClick={() => setVisibleMonth((month) => month.subtract(1, 'month'))}
          >
            &lt;
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Next month"
            onClick={() => setVisibleMonth((month) => month.add(1, 'month'))}
          >
            &gt;
          </button>
          <button type="button" onClick={() => void refresh()} disabled={loading}>
            Refresh
          </button>
          <button
            type="button"
            className="danger"
            onClick={() => void clearAllEvents()}
            disabled={!events.length || clearing}
          >
            {clearing ? 'Clearing...' : 'Clear all'}
          </button>
        </div>
      </header>

      {error ? <p className="calendar-error">{error}</p> : null}
      {calendarActionError ? <p className="calendar-error">{calendarActionError}</p> : null}
      {calendarActionStatus ? <p className="calendar-status">{calendarActionStatus}</p> : null}

      <div className="calendar-layout">
        <aside className="calendar-sidebar">
          <section className="calendar-panel">
            <div className="calendar-input-tabs" role="tablist" aria-label="Calendar input mode">
              <button
                type="button"
                className={inputMode === 'manual' ? 'active' : ''}
                onClick={() => setInputMode('manual')}
              >
                Manual event
              </button>
              <button
                type="button"
                className={inputMode === 'bk' ? 'active' : ''}
                onClick={() => setInputMode('bk')}
              >
                BK import
              </button>
            </div>

            {inputMode === 'manual' ? (
              <>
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
              </>
            ) : (
              <div className="bk-import">
                <h3>BK Schedule Import</h3>
                <label htmlFor="bk-schedule-text">Paste schedule text</label>
                <textarea
                  id="bk-schedule-text"
                  value={bkScheduleText}
                  onChange={(event) => {
                    setBkScheduleText(event.target.value)
                    setImportStatus(null)
                  }}
                  placeholder="Paste the official BK schedule page text here after using Ctrl+A, Ctrl+C."
                  rows={10}
                />
                <div className="bk-import-actions">
                  <span>{parsedBkEvents.length} event previews</span>
                  <button
                    type="button"
                    onClick={() => void importBkEvents()}
                    disabled={!parsedBkEvents.length || importing}
                  >
                    {importing ? 'Importing...' : 'Import to calendar'}
                  </button>
                </div>
                {importStatus ? <p className="bk-import-status">{importStatus}</p> : null}
                <ul className="bk-preview-list">
                  {parsedBkEvents.length ? (
                    parsedBkEvents.slice(0, 5).map((event) => (
                      <li key={`${event.startAt}-${event.title}`}>
                        <strong>{event.title}</strong>
                        <span>
                          {dayjs(event.startAt).format('MMM D, h:mm A')} - {dayjs(event.endAt).format('h:mm A')}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li>No recognizable classes yet</li>
                  )}
                </ul>
              </div>
            )}
          </section>

          <section className="calendar-panel">
            <h3>Find Events</h3>
            <label className="sr-only" htmlFor="event-search">
              Search
            </label>
            <input
              id="event-search"
              placeholder="Search by title"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="calendar-stats">
              <p>
                <strong>{todayEvents.length}</strong> today
              </p>
              <p>
                <strong>{nextSevenDays.length}</strong> next 7 days
              </p>
              <p>
                <strong>{filtered.length}</strong> total shown
              </p>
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
              const hiddenCount = Math.max(dayEvents.length - 4, 0)

              return (
                <article
                  key={key}
                  className={[
                    'calendar-day',
                    day.isSame(visibleMonth, 'month') ? '' : 'outside-month',
                    day.isSame(dayjs(), 'day') ? 'today' : '',
                    selectedDay === key ? 'selected' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => {
                    setSelectedDay(key)
                    setExpandedEventId(null)
                  }}
                >
                  <div className="calendar-day-number">{day.format('D')}</div>
                  <div className="calendar-day-events">
                    {dayEvents.slice(0, 4).map((event, index) => (
                      <div
                        key={event.id}
                        className="calendar-event-chip"
                        style={{ backgroundColor: event.colorTag ?? eventColors[index % eventColors.length] }}
                        onClick={(clickEvent) => {
                          clickEvent.stopPropagation()
                          setSelectedDay(key)
                          setExpandedEventId(event.id)
                        }}
                      >
                        <span
                          className="event-dot"
                          style={{ backgroundColor: event.colorTag ?? eventColors[index % eventColors.length] }}
                        />
                        <div>
                          <span>{dayjs(event.startAt).format('h:mm A')}</span>
                          <strong>{event.title}</strong>
                        </div>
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

      <section className="calendar-day-view">
        <div className="day-view-header">
          <div>
            <h3>{dayjs(selectedDay).format('dddd, MMMM D')}</h3>
            <p>{selectedDayEvents.length} events</p>
          </div>
          <button type="button" className="ghost-button" onClick={() => setSelectedDay(dayjs().format('YYYY-MM-DD'))}>
            Today
          </button>
        </div>

        <div className="day-timeline" style={{ minHeight: `${(timelineEndHour - timelineStartHour) * hourHeight}px` }}>
          {timelineHours.map((hour) => {
            return (
              <div key={hour} className="timeline-row">
                <div className="timeline-hour">{dayjs().hour(hour % 24).minute(0).format('h A')}</div>
                <div className="timeline-line" />
              </div>
            )
          })}
          <div className="timeline-events-layer">
            {selectedDayEvents.map((event) => {
              const expanded = expandedEventId === event.id
              const details = getEventDisplayDetails(event)
              const position = getTimelinePosition(event)

              return (
                <article
                  key={event.id}
                  className={expanded ? 'day-event expanded' : 'day-event'}
                  style={{
                    top: `${position.top}px`,
                    minHeight: `${position.height}px`
                  }}
                  onClick={() => setExpandedEventId(expanded ? null : event.id)}
                >
                  <div className="day-event-main">
                    <span style={{ backgroundColor: event.colorTag ?? '#2563eb' }} />
                    <div>
                      <strong>{details.title}</strong>
                      <p>
                        {dayjs(event.startAt).format('h:mm A')} - {dayjs(event.endAt).format('h:mm A')}
                      </p>
                    </div>
                  </div>
                  {expanded ? (
                    <div className="day-event-details">
                      {event.location ? <p><strong>Location</strong><span>{event.location}</span></p> : null}
                      {details.classGroup ? <p><strong>Group</strong><span>{details.classGroup}</span></p> : null}
                      {details.examType ? <p><strong>Exam type</strong><span>{details.examType}</span></p> : null}
                      {details.period ? <p><strong>Period</strong><span>{details.period}</span></p> : null}
                      {details.credits ? <p><strong>Credits</strong><span>{details.credits}</span></p> : null}
                      {details.tuitionCredits ? <p><strong>Tuition credits</strong><span>{details.tuitionCredits}</span></p> : null}
                      {details.campus ? <p><strong>Campus</strong><span>{details.campus}</span></p> : null}
                      {details.studyWeeks ? <p><strong>Study weeks</strong><span>{details.studyWeeks}</span></p> : null}
                      <button
                        type="button"
                        className="danger"
                        onClick={(clickEvent) => {
                          clickEvent.stopPropagation()
                          void deleteCalendarEvent(event)
                        }}
                      >
                        Delete Event
                      </button>
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>
        </div>
      </section>
    </section>
  )
}
