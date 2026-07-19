import type { WeightUnit, WeekStart } from '../types'

export function parseISO(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}

export function formatISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(date: string, n: number): string {
  const d = parseISO(date)
  d.setDate(d.getDate() + n)
  return formatISO(d)
}

/** Week containing `date`, starting on weekStartsOn (0=Sun … 6=Sat) */
export function weekBounds(date: string, weekStartsOn: WeekStart): { start: string; end: string } {
  const d = parseISO(date)
  const day = d.getDay()
  const diff = (day - weekStartsOn + 7) % 7
  const start = new Date(d)
  start.setDate(d.getDate() - diff)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return { start: formatISO(start), end: formatISO(end) }
}

export function eachDay(start: string, end: string): string[] {
  const out: string[] = []
  let cur = start
  while (cur <= end) {
    out.push(cur)
    cur = addDays(cur, 1)
  }
  return out
}

export function kgToDisplay(kg: number, unit: WeightUnit, decimals: number): number {
  const v = unit === 'lb' ? kg * 2.2046226218 : kg
  const f = 10 ** decimals
  return Math.round(v * f) / f
}

export function displayToKg(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? value / 2.2046226218 : value
}

export function formatWeight(kg: number | undefined, unit: WeightUnit, decimals: number): string {
  if (kg === undefined || kg === null || Number.isNaN(kg)) return '—'
  return `${kgToDisplay(kg, unit, decimals)} ${unit}`
}

export interface WeekWeightStats {
  start: string
  end: string
  average: number | null
  weighIns: number
  change: number | null
  changeLabel: string
}

export function weeklyWeightAverage(
  weights: { date: string; weight: number }[],
  weekStart: string,
  weekEnd: string,
): { average: number | null; weighIns: number } {
  const inWeek = weights.filter((w) => w.date >= weekStart && w.date <= weekEnd)
  if (!inWeek.length) return { average: null, weighIns: 0 }
  const sum = inWeek.reduce((a, b) => a + b.weight, 0)
  return { average: sum / inWeek.length, weighIns: inWeek.length }
}

export function changeLabel(change: number | null, unit: WeightUnit, decimals: number): string {
  if (change === null) return 'Not enough data to compare with last week.'
  const abs = kgToDisplay(Math.abs(change), unit, decimals)
  if (Math.abs(change) < 1 / 10 ** (decimals + 1)) {
    return 'No change compared with last week.'
  }
  if (change > 0) return `Gained ${abs} ${unit} compared with last week.`
  return `Lost ${abs} ${unit} compared with last week.`
}

export function buildWeeklyStats(
  weights: { date: string; weight: number }[],
  weekStartsOn: WeekStart,
  unit: WeightUnit,
  decimals: number,
  throughDate: string,
): WeekWeightStats[] {
  if (!weights.length) return []
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date))
  const first = weekBounds(sorted[0]!.date, weekStartsOn).start
  const last = weekBounds(throughDate, weekStartsOn).start
  const weeks: WeekWeightStats[] = []
  let cursor = first
  let prevAvg: number | null = null

  while (cursor <= last) {
    const { start, end } = weekBounds(cursor, weekStartsOn)
    const { average, weighIns } = weeklyWeightAverage(weights, start, end)
    const change = average !== null && prevAvg !== null ? average - prevAvg : null
    weeks.push({
      start,
      end,
      average,
      weighIns,
      change,
      changeLabel: changeLabel(change, unit, decimals),
    })
    if (average !== null) prevAvg = average
    cursor = addDays(end, 1)
  }
  return weeks
}
