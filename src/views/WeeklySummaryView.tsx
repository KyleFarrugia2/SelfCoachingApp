import { useMemo } from 'react'
import { useApp, useAppData } from '../context/AppContext'
import {
  buildWeeklyStats,
  formatWeight,
  kgToDisplay,
  weekBounds,
  eachDay,
} from '../lib/dates'
import { todayISO, uid } from '../types'

export function WeeklySummaryView() {
  const data = useAppData()
  const { patchData } = useApp()
  const { settings, goals } = data
  const today = todayISO()
  const { start, end } = weekBounds(today, settings.weekStartsOn)
  const days = eachDay(start, end)
    .map((d) => data.days.find((x) => x.date === d))
    .filter(Boolean)

  const weights = data.days
    .filter((d) => d.weight != null)
    .map((d) => ({ date: d.date, weight: d.weight! }))

  const weeks = buildWeeklyStats(
    weights,
    settings.weekStartsOn,
    settings.weightUnit,
    settings.decimalPlaces,
    today,
  )
  const thisWeek = weeks[weeks.length - 1]

  const avg = (vals: number[]) =>
    vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null

  const avgCal = avg(days.map((d) => d!.calories).filter((n): n is number => n != null))
  const avgP = avg(days.map((d) => d!.protein).filter((n): n is number => n != null))
  const avgC = avg(days.map((d) => d!.carbs).filter((n): n is number => n != null))
  const avgF = avg(days.map((d) => d!.fats).filter((n): n is number => n != null))
  const avgSteps = avg(days.map((d) => d!.steps).filter((n): n is number => n != null))
  const avgSleep = avg(days.map((d) => d!.sleepHours).filter((n): n is number => n != null))
  const workoutsDone = days.filter((d) => d!.workoutDone).length
  const cardioDays = days.filter((d) => (d!.cardioMinutes ?? 0) > 0).length

  const nutritionAdherence = useMemo(() => {
    const logged = days.filter((d) => d!.calories != null)
    if (!logged.length) return null
    const ok = logged.filter((d) => {
      const cal = d!.calories!
      return Math.abs(cal - goals.calories) / goals.calories <= 0.1
    }).length
    return Math.round((ok / logged.length) * 100)
  }, [days, goals.calories])

  const weekSessions = data.sessions.filter(
    (s) =>
      s.status === 'completed' &&
      s.finishedAt &&
      s.finishedAt.slice(0, 10) >= start &&
      s.finishedAt.slice(0, 10) <= end,
  )

  const weekPRs = data.records.filter((r) => r.date >= start && r.date <= end)
  const notes = days.map((d) => d!.notes).filter(Boolean)

  const adjustTarget = (field: string, current: number) => {
    const next = prompt(`New ${field}?`, String(current))
    if (next == null || next === '') return
    const reason = prompt('Reason (optional)?') || undefined
    const num = Number(next)
    if (!Number.isFinite(num)) return
    patchData((prev) => ({
      ...prev,
      goals: { ...prev.goals, [field]: num },
      planHistory: [
        ...prev.planHistory,
        {
          id: uid(),
          date: today,
          field,
          oldValue: String(current),
          newValue: String(num),
          reason,
        },
      ],
    }))
  }

  return (
    <div>
      <h1 className="page-title" style={{ textAlign: 'left', textTransform: 'none', letterSpacing: '-0.03em' }}>
        Weekly Summary
      </h1>
      <p className="hint" style={{ marginBottom: '1rem' }}>
        {start} → {end} · Auto-generated from your logs (no check-in questions)
      </p>

      <div className="card-grid">
        <div className="card">
          <p className="card-label">Avg weight</p>
          <p className="card-value">
            {thisWeek?.average != null
              ? formatWeight(thisWeek.average, settings.weightUnit, settings.decimalPlaces)
              : '—'}
          </p>
          <p className="card-sub">{thisWeek?.weighIns ?? 0} weigh-ins</p>
        </div>
        <div className="card">
          <p className="card-label">Weekly change</p>
          <p
            className={`card-value ${
              (thisWeek?.change ?? 0) > 0
                ? 'delta-up'
                : (thisWeek?.change ?? 0) < 0
                  ? 'delta-down'
                  : 'delta-flat'
            }`}
          >
            {thisWeek?.change == null
              ? '—'
              : `${thisWeek.change > 0 ? '+' : ''}${kgToDisplay(thisWeek.change, settings.weightUnit, settings.decimalPlaces)}`}
          </p>
          <p className="card-sub">{thisWeek?.changeLabel}</p>
        </div>
        <div className="card lg">
          <p className="card-label">Avg nutrition</p>
          <p className="card-value" style={{ fontSize: '1.1rem' }}>
            {avgCal != null ? Math.round(avgCal) : '—'} kcal
          </p>
          <p className="card-sub">
            P {avgP != null ? Math.round(avgP) : '—'} · C {avgC != null ? Math.round(avgC) : '—'} · F{' '}
            {avgF != null ? Math.round(avgF) : '—'}
          </p>
          <p className="card-sub">
            Adherence {nutritionAdherence != null ? `${nutritionAdherence}%` : '—'} (±10% of
            calorie target)
          </p>
        </div>
        <div className="card">
          <p className="card-label">Workouts</p>
          <p className="card-value">{workoutsDone}</p>
          <p className="card-sub">{weekSessions.length} logged sessions</p>
        </div>
        <div className="card">
          <p className="card-label">Steps avg</p>
          <p className="card-value" style={{ fontSize: '1.2rem' }}>
            {avgSteps != null ? Math.round(avgSteps) : '—'}
          </p>
        </div>
        <div className="card">
          <p className="card-label">Cardio days</p>
          <p className="card-value">{cardioDays}</p>
        </div>
        <div className="card">
          <p className="card-label">Sleep avg</p>
          <p className="card-value" style={{ fontSize: '1.2rem' }}>
            {avgSleep != null ? avgSleep.toFixed(1) : '—'} h
          </p>
        </div>
        <div className="card">
          <p className="card-label">PRs this week</p>
          <p className="card-value">{weekPRs.length}</p>
        </div>
      </div>

      {notes.length > 0 && (
        <>
          <p className="section-label">Notes from the week</p>
          {notes.map((n, i) => (
            <p key={i} className="card-sub">
              {n}
            </p>
          ))}
        </>
      )}

      <p className="section-label">Adjust targets</p>
      <p className="hint">Changes are logged with date and optional reason — never auto-applied.</p>
      <div className="toolbar">
        {(
          [
            ['calories', goals.calories],
            ['protein', goals.protein],
            ['carbs', goals.carbs],
            ['fats', goals.fats],
            ['steps', goals.steps],
            ['cardioMinutes', goals.cardioMinutes],
            ['sleepHours', goals.sleepHours],
          ] as const
        ).map(([field, val]) => (
          <button
            key={field}
            type="button"
            className="btn sm"
            onClick={() => adjustTarget(field, val)}
          >
            {field}: {val}
          </button>
        ))}
      </div>

      {data.planHistory.length > 0 && (
        <>
          <p className="section-label">Plan change history</p>
          {[...data.planHistory]
            .reverse()
            .slice(0, 10)
            .map((h) => (
              <div key={h.id} className="list-row">
                <div>
                  <strong>
                    {h.field}: {h.oldValue} → {h.newValue}
                  </strong>
                  <div className="hint">
                    {h.date}
                    {h.reason ? ` · ${h.reason}` : ''}
                  </div>
                </div>
              </div>
            ))}
        </>
      )}
    </div>
  )
}
