export type ParsedBkScheduleEvent = {
  title: string
  startAt: string
  endAt: string
  description: string
  location?: string
  sourceLine: string
}

type BkScheduleRow = {
  semester: string
  courseId: string
  courseName: string
  credits: string
  tuitionCredits: string
  classGroup: string
  weekday: string
  period: string
  timeRange: string
  room: string
  campus: string
  studyWeeks: string
  sourceLine: string
}

const datePatterns = [
  /(?<day>\d{1,2})[/.-](?<month>\d{1,2})[/.-](?<year>\d{4})/,
  /(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})/
]

const timeRangePattern =
  /(?<startHour>\d{1,2})(?::|h)?(?<startMinute>\d{2})?\s*(?:-|to|den)\s*(?<endHour>\d{1,2})(?::|h)?(?<endMinute>\d{2})?/i

const locationPattern = /\b(?:room|phong|location)\s*[:.-]?\s*(?<location>[A-Za-z0-9._-]+)/i
const semesterYearPattern = /^(?<year>\d{4})(?<term>\d)$/
const officialRowPattern =
  /^(?<semester>\d{5})\s+(?<courseId>[A-Z]{2}\d{4})\s+(?<courseName>.+?)\s+(?<credits>\d+)\s+(?<tuitionCredits>\d+)\s+(?<classGroup>[A-Z0-9]+)\s+(?<weekday>\d|--|CN)\s+(?<period>--|\d+\s*-\s*\d+)\s+(?<timeRange>--|\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})\s+(?<room>\S+)\s+(?<campus>\S+)\s+(?<studyWeeks>[0-9|\-\s]+)$/

const toIso = (year: number, month: number, day: number, hour: number, minute: number) => {
  return new Date(year, month - 1, day, hour, minute).toISOString()
}

const startOfDay = (date: Date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

const addDays = (date: Date, days: number) => {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

const getMondayOfBkWeekOne = (year: number) => {
  const janFirst = startOfDay(new Date(year, 0, 1))
  const day = janFirst.getDay()
  const daysSinceMonday = day === 0 ? 6 : day - 1
  return addDays(janFirst, -daysSinceMonday)
}

const getDateForBkWeek = (year: number, week: number, weekday: number) => {
  const mondayWeekOne = getMondayOfBkWeekOne(year)
  return addDays(mondayWeekOne, (week - 1) * 7 + (weekday - 2))
}

const parseDate = (line: string) => {
  for (const pattern of datePatterns) {
    const match = line.match(pattern)
    if (!match?.groups) {
      continue
    }

    return {
      match: match[0],
      day: Number(match.groups.day),
      month: Number(match.groups.month),
      year: Number(match.groups.year)
    }
  }

  return null
}

const parseTimeRange = (value: string) => {
  const match = value.match(timeRangePattern)
  if (!match?.groups) {
    return null
  }

  return {
    match: match[0],
    startHour: Number(match.groups.startHour),
    startMinute: Number(match.groups.startMinute ?? 0),
    endHour: Number(match.groups.endHour),
    endMinute: Number(match.groups.endMinute ?? 0)
  }
}

const parseSemesterYear = (semester: string) => {
  const match = semester.match(semesterYearPattern)
  return match?.groups ? Number(match.groups.year) : new Date().getFullYear()
}

const parseWeekday = (weekday: string) => {
  const normalized = weekday.trim().toLowerCase()
  if (normalized === 'cn' || normalized === 'chu nhat') {
    return 8
  }

  const value = Number(normalized)
  return Number.isInteger(value) && value >= 2 && value <= 8 ? value : null
}

const parseStudyWeeks = (studyWeeks: string) => {
  return studyWeeks
    .split('|')
    .map((week) => week.trim())
    .filter((week) => week && week !== '--')
    .map(Number)
    .filter((week) => Number.isInteger(week) && week > 0)
}

const cleanTitle = (line: string, dateText: string, timeText: string) => {
  const title = line
    .replace(dateText, ' ')
    .replace(timeText, ' ')
    .replace(locationPattern, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return title || 'BK class'
}

const getOfficialColumns = (line: string) => {
  const tabColumns = line.split(/\t+/).map((column) => column.trim())
  if (tabColumns.length >= 12) {
    return tabColumns
  }

  const match = line.match(officialRowPattern)
  if (!match?.groups) {
    return null
  }

  return [
    match.groups.semester,
    match.groups.courseId,
    match.groups.courseName,
    match.groups.credits,
    match.groups.tuitionCredits,
    match.groups.classGroup,
    match.groups.weekday,
    match.groups.period,
    match.groups.timeRange,
    match.groups.room,
    match.groups.campus,
    match.groups.studyWeeks
  ]
}

const getBkScheduleRows = (text: string): BkScheduleRow[] => {
  const seen = new Set<string>()

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^\d{5}\s/.test(line))
    .map((line) => {
      const columns = getOfficialColumns(line)
      return columns ? { columns, sourceLine: line } : null
    })
    .filter((parsed): parsed is { columns: string[]; sourceLine: string } => Boolean(parsed))
    .map(({ columns, sourceLine }) => {
      const row: BkScheduleRow = {
        semester: columns[0],
        courseId: columns[1],
        courseName: columns[2],
        credits: columns[3],
        tuitionCredits: columns[4],
        classGroup: columns[5],
        weekday: columns[6],
        period: columns[7],
        timeRange: columns[8],
        room: columns[9],
        campus: columns[10],
        studyWeeks: columns.slice(11).join('|'),
        sourceLine
      }
      const key = [
        row.semester,
        row.courseId,
        row.courseName,
        row.classGroup,
        row.weekday,
        row.period,
        row.timeRange,
        row.room,
        row.campus,
        row.studyWeeks
      ].join('|')

      if (seen.has(key)) {
        return null
      }

      seen.add(key)
      return row
    })
    .filter((row): row is BkScheduleRow => Boolean(row))
}

const parseOfficialBkSchedule = (text: string): ParsedBkScheduleEvent[] => {
  return getBkScheduleRows(text).flatMap((row) => {
    const weekday = parseWeekday(row.weekday)
    const time = parseTimeRange(row.timeRange)
    const weeks = parseStudyWeeks(row.studyWeeks)

    if (!weekday || !time || !weeks.length) {
      return []
    }

    const year = parseSemesterYear(row.semester)
    const title = `${row.courseId} - ${row.courseName}`
    const description = [
      `Course: ${row.courseId} - ${row.courseName}`,
      `Class group: ${row.classGroup}`,
      `Credits: ${row.credits}`,
      `Tuition credits: ${row.tuitionCredits}`,
      `Weekday: ${row.weekday}`,
      `Period: ${row.period}`,
      `Time: ${row.timeRange}`,
      `Room: ${row.room}`,
      `Campus: ${row.campus}`,
      `Study weeks: ${row.studyWeeks}`,
      '',
      `Imported from BK schedule row:`,
      row.sourceLine
    ].join('\n')

    return weeks.map((week) => {
      const classDate = getDateForBkWeek(year, week, weekday)

      return {
        title,
        startAt: toIso(
          classDate.getFullYear(),
          classDate.getMonth() + 1,
          classDate.getDate(),
          time.startHour,
          time.startMinute
        ),
        endAt: toIso(
          classDate.getFullYear(),
          classDate.getMonth() + 1,
          classDate.getDate(),
          time.endHour,
          time.endMinute
        ),
        description,
        location: [row.room, row.campus].filter(Boolean).join(', '),
        sourceLine: row.sourceLine
      }
    })
  })
}

const parseSimpleScheduleLines = (text: string): ParsedBkScheduleEvent[] => {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const date = parseDate(line)
      const time = parseTimeRange(line)

      if (!date || !time) {
        return null
      }

      const location = line.match(locationPattern)?.groups?.location

      return {
        title: cleanTitle(line, date.match, time.match),
        startAt: toIso(date.year, date.month, date.day, time.startHour, time.startMinute),
        endAt: toIso(date.year, date.month, date.day, time.endHour, time.endMinute),
        description: `Imported from BK schedule text:\n${line}`,
        location,
        sourceLine: line
      }
    })
    .filter((event): event is ParsedBkScheduleEvent => Boolean(event))
}

export const parseBkScheduleText = (text: string): ParsedBkScheduleEvent[] => {
  const officialEvents = parseOfficialBkSchedule(text)
  return officialEvents.length ? officialEvents : parseSimpleScheduleLines(text)
}
