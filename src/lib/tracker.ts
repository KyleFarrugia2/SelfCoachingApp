import type { ColumnDef, TrackerDay, TrackerState, TrackerWeek } from '../types'
import { uid } from '../types'

/** Program start — Week 1 begins Monday 27 Jul 2026 */
export const TRACKER_START_ISO = '2026-07-27'

export function formatTrackerDate(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${mm}/${dd}/${d.getFullYear()}`
}

export function parseTrackerDate(s: string): Date | null {
  const parts = s.split('/')
  if (parts.length !== 3) return null
  const d = new Date(+parts[2]!, +parts[0]! - 1, +parts[1]!)
  return Number.isNaN(d.getTime()) ? null : d
}

export function trackerStartDate(): Date {
  const [y, m, d] = TRACKER_START_ISO.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}

export function blankValues(columns: ColumnDef[]): Record<string, string | number | boolean> {
  const blank: Record<string, string | number | boolean> = {}
  for (const c of columns) {
    blank[c.id] =
      c.type === 'checkbox' ? false : c.type === 'select' ? (c.options?.[0] ?? '') : ''
  }
  return blank
}

export function makeBlankWeek(
  weekNumber: number,
  weekStart: Date,
  columns: ColumnDef[],
  seedValues?: (dayIndex: number) => Record<string, string | number | boolean>,
): TrackerWeek {
  const days: TrackerDay[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + i)
    return {
      id: uid(),
      date: formatTrackerDate(d),
      values: seedValues ? { ...blankValues(columns), ...seedValues(i) } : blankValues(columns),
    }
  })
  return {
    id: uid(),
    label: String(weekNumber),
    days,
  }
}

/** Next Monday after the last day of the last week (or program start if empty). */
export function nextWeekStart(tracker: TrackerState): Date {
  const last = tracker.weeks[tracker.weeks.length - 1]
  if (!last?.days[6]?.date) return trackerStartDate()
  const end = parseTrackerDate(last.days[6].date)
  if (!end) return trackerStartDate()
  const next = new Date(end)
  next.setDate(end.getDate() + 1)
  return next
}

export function appendWeeks(tracker: TrackerState, count: number): TrackerState {
  if (count <= 0) return tracker
  const columns = tracker.groups.flatMap((g) => g.columns)
  const weeks = [...tracker.weeks]
  let start = nextWeekStart(tracker)
  for (let i = 0; i < count; i++) {
    weeks.push(makeBlankWeek(weeks.length + 1, start, columns))
    start = new Date(start)
    start.setDate(start.getDate() + 7)
  }
  return { ...tracker, weeks }
}

/** Keep at least `minAhead` weeks after the current calendar week (endless buffer). */
export function ensureEndlessWeeks(tracker: TrackerState, minAhead = 8): TrackerState {
  const columns = tracker.groups.flatMap((g) => g.columns)
  if (!columns.length && !tracker.weeks.length) return tracker

  let next = tracker
  if (next.weeks.length === 0) {
    next = {
      ...next,
      weeks: [makeBlankWeek(1, trackerStartDate(), columns)],
    }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // How many weeks from program start until today + buffer
  const start = trackerStartDate()
  const msPerWeek = 7 * 24 * 60 * 60 * 1000
  const weeksSinceStart = Math.max(
    0,
    Math.floor((today.getTime() - start.getTime()) / msPerWeek),
  )
  const targetCount = Math.max(next.weeks.length, weeksSinceStart + minAhead, minAhead)

  if (next.weeks.length < targetCount) {
    next = appendWeeks(next, targetCount - next.weeks.length)
  }

  return next
}

/** Rebuild week dates from 27 Jul 2026, keeping column schema and row values by index. */
export function rebaseTrackerToStart(tracker: TrackerState): TrackerState {
  const columns = tracker.groups.flatMap((g) => g.columns)
  const start = trackerStartDate()
  const weekCount = Math.max(tracker.weeks.length, 12)

  const weeks: TrackerWeek[] = Array.from({ length: weekCount }, (_, wi) => {
    const weekStart = new Date(start)
    weekStart.setDate(start.getDate() + wi * 7)
    const old = tracker.weeks[wi]
    const days: TrackerDay[] = Array.from({ length: 7 }, (_, di) => {
      const d = new Date(weekStart)
      d.setDate(weekStart.getDate() + di)
      const oldDay = old?.days[di]
      return {
        id: oldDay?.id ?? uid(),
        date: formatTrackerDate(d),
        values: oldDay?.values ?? blankValues(columns),
      }
    })
    return {
      id: old?.id ?? uid(),
      label: old?.label ?? String(wi + 1),
      days,
    }
  })

  return {
    ...tracker,
    dayNames: tracker.dayNames?.length
      ? tracker.dayNames
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    weeks,
  }
}
