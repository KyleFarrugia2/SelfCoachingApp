import type { AppData, DayPlan, TrackerState } from '../types'
import { dayMacros, type MacroTotals } from './macros'

function findColId(tracker: TrackerState, label: string): string | null {
  const want = label.toUpperCase()
  for (const g of tracker.groups) {
    for (const c of g.columns) {
      if (c.label.toUpperCase() === want) return c.id
    }
  }
  return null
}

/** Map tracker day type (TD/NTD) to a meal-plan day. */
export function planForDayType(dayPlans: DayPlan[], dayType: string): DayPlan | undefined {
  const t = dayType.trim().toUpperCase()
  if (!dayPlans.length) return undefined

  if (t === 'TD' || t === 'TRAINING' || t.includes('TRAIN')) {
    return (
      dayPlans.find((p) => /train/i.test(p.name)) ||
      dayPlans.find((p) => !/rest|ntd|non.?train/i.test(p.name)) ||
      dayPlans[0]
    )
  }

  if (t === 'NTD' || t === 'REST' || t.includes('REST') || t.includes('OFF')) {
    return (
      dayPlans.find((p) => /rest|ntd|non.?train/i.test(p.name)) ||
      dayPlans[1] ||
      dayPlans[0]
    )
  }

  return dayPlans.find((p) => p.name.toUpperCase().includes(t)) || dayPlans[0]
}

export function macrosForDayType(data: AppData, dayType: string): MacroTotals | null {
  const plan = planForDayType(data.dayPlans, dayType)
  if (!plan) return null
  return dayMacros(plan.meals, data.foods)
}

function roundMacro(n: number): number {
  return Math.round(n * 10) / 10
}

/** Apply meal-plan C/P/F/KCAL onto a single day's values based on its DAY type. */
export function applyMealPlanToDayValues(
  data: AppData,
  values: Record<string, string | number | boolean>,
): Record<string, string | number | boolean> {
  const dayCol = findColId(data.tracker, 'DAY')
  if (!dayCol) return values

  const dayType = String(values[dayCol] ?? '')
  if (!dayType) return values

  const macros = macrosForDayType(data, dayType)
  if (!macros) return values

  const cCol = findColId(data.tracker, 'C')
  const pCol = findColId(data.tracker, 'P')
  const fCol = findColId(data.tracker, 'F')
  const kcalCol = findColId(data.tracker, 'KCAL')

  const next = { ...values }
  if (cCol) next[cCol] = roundMacro(macros.c)
  if (pCol) next[pCol] = roundMacro(macros.p)
  if (fCol) next[fCol] = roundMacro(macros.f)
  if (kcalCol) next[kcalCol] = roundMacro(macros.kcal)
  return next
}

function nutritionEqual(
  a: Record<string, string | number | boolean>,
  b: Record<string, string | number | boolean>,
  ids: (string | null)[],
): boolean {
  return ids.every((id) => !id || a[id] === b[id])
}

/** Sync every tracker day that has a day type from the matching meal plan totals. */
export function syncTrackerNutritionFromMealPlan(data: AppData): AppData {
  if (!data.tracker?.weeks?.length || !data.dayPlans?.length) return data

  const dayCol = findColId(data.tracker, 'DAY')
  if (!dayCol) return data

  const cCol = findColId(data.tracker, 'C')
  const pCol = findColId(data.tracker, 'P')
  const fCol = findColId(data.tracker, 'F')
  const kcalCol = findColId(data.tracker, 'KCAL')
  const macroIds = [cCol, pCol, fCol, kcalCol]

  let changed = false
  const weeks = data.tracker.weeks.map((w) => ({
    ...w,
    days: w.days.map((d) => {
      const dayType = String(d.values[dayCol] ?? '')
      if (!dayType) return d
      const nextValues = applyMealPlanToDayValues(data, d.values)
      if (nutritionEqual(d.values, nextValues, macroIds)) return d
      changed = true
      return { ...d, values: nextValues }
    }),
  }))

  if (!changed) return data
  return { ...data, tracker: { ...data.tracker, weeks } }
}
