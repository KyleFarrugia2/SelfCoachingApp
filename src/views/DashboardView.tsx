import { useMemo } from 'react'
import { useApp, useAppData } from '../context/AppContext'
import {
  buildWeeklyStats,
  formatWeight,
  kgToDisplay,
  weekBounds,
} from '../lib/dates'
import { todayISO } from '../types'
import type { TabId } from '../types'

const GOAL_LABELS: Record<string, string> = {
  fat_loss: 'Fat loss',
  muscle_gain: 'Muscle gain',
  maintenance: 'Maintenance',
  recomp: 'Body recomposition',
  performance: 'Performance',
  custom: 'Custom',
}

interface Props {
  onNavigate: (tab: TabId) => void
}

export function DashboardView({ onNavigate }: Props) {
  const data = useAppData()
  const { patchData } = useApp()
  const today = todayISO()
  const day = data.days.find((d) => d.date === today)
  const { settings, goals } = data

  const weights = useMemo(
    () =>
      data.days
        .filter((d) => d.weight != null)
        .map((d) => ({ date: d.date, weight: d.weight! })),
    [data.days],
  )

  const weeks = useMemo(
    () =>
      buildWeeklyStats(
        weights,
        settings.weekStartsOn,
        settings.weightUnit,
        settings.decimalPlaces,
        today,
      ),
    [weights, settings, today],
  )

  const thisWeek = weeks[weeks.length - 1]
  const cards = [...data.dashboardCards].filter((c) => c.visible).sort((a, b) => a.order - b.order)

  const todayWorkout = data.workouts
    .filter((w) => !w.archived)
    .find((w) => w.scheduledDay === new Date().getDay())

  const recentDays = data.days.filter((d) => d.date >= weekBounds(today, settings.weekStartsOn).start)
  const adherence =
    recentDays.length === 0
      ? 0
      : Math.round(
          (recentDays.filter((d) => d.workoutDone || (d.calories && d.calories > 0)).length /
            recentDays.length) *
            100,
        )

  const moveCard = (id: string, dir: -1 | 1) => {
    patchData((prev) => {
      const list = [...prev.dashboardCards].sort((a, b) => a.order - b.order)
      const i = list.findIndex((c) => c.id === id)
      const j = i + dir
      if (j < 0 || j >= list.length) return prev
      const tmp = list[i]!.order
      list[i] = { ...list[i]!, order: list[j]!.order }
      list[j] = { ...list[j]!, order: tmp }
      return { ...prev, dashboardCards: list }
    })
  }

  const toggleCard = (id: string) => {
    patchData((prev) => ({
      ...prev,
      dashboardCards: prev.dashboardCards.map((c) =>
        c.id === id ? { ...c, visible: !c.visible } : c,
      ),
    }))
  }

  const renderCard = (type: string) => {
    switch (type) {
      case 'weight':
        return (
          <>
            <p className="card-label">Today’s weight</p>
            <p className="card-value">
              {formatWeight(day?.weight, settings.weightUnit, settings.decimalPlaces)}
            </p>
          </>
        )
      case 'week_avg':
        return (
          <>
            <p className="card-label">Weekly average</p>
            <p className="card-value">
              {thisWeek?.average != null
                ? formatWeight(thisWeek.average, settings.weightUnit, settings.decimalPlaces)
                : '—'}
            </p>
            <p className="card-sub">{thisWeek?.weighIns ?? 0} weigh-ins this week</p>
          </>
        )
      case 'week_change':
        return (
          <>
            <p className="card-label">vs last week</p>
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
                : `${thisWeek.change > 0 ? '+' : ''}${kgToDisplay(thisWeek.change, settings.weightUnit, settings.decimalPlaces)} ${settings.weightUnit}`}
            </p>
            <p className="card-sub">{thisWeek?.changeLabel}</p>
          </>
        )
      case 'macros': {
        const cal = day?.calories ?? 0
        const pct = Math.min(100, Math.round((cal / goals.calories) * 100))
        return (
          <>
            <p className="card-label">Nutrition vs targets</p>
            <p className="card-value" style={{ fontSize: '1.2rem' }}>
              {cal || '—'} / {goals.calories} kcal
            </p>
            <p className="card-sub">
              P {day?.protein ?? '—'}/{goals.protein} · C {day?.carbs ?? '—'}/{goals.carbs} · F{' '}
              {day?.fats ?? '—'}/{goals.fats}
            </p>
            <div className="progress-bar">
              <span style={{ width: `${pct}%` }} />
            </div>
          </>
        )
      }
      case 'workout':
        return (
          <>
            <p className="card-label">Today’s workout</p>
            <p className="card-value" style={{ fontSize: '1.25rem' }}>
              {todayWorkout?.name ?? 'Unscheduled'}
            </p>
            <p className="card-sub">
              {todayWorkout
                ? `${todayWorkout.exercises.length} exercises · ~${todayWorkout.estimatedMinutes} min`
                : 'Assign a workout in Training'}
            </p>
            <button type="button" className="btn primary sm" style={{ marginTop: 8 }} onClick={() => onNavigate('training')}>
              Open Training
            </button>
          </>
        )
      case 'habits':
        return (
          <>
            <p className="card-label">Habits</p>
            <p className="card-sub">Workout {day?.workoutDone ? '✓' : '○'}</p>
            <p className="card-sub">Supplements {day?.supplementsDone ? '✓' : '○'}</p>
            <p className="card-sub">Water {(day?.water ?? 0) >= 2500 ? '✓' : '○'}</p>
          </>
        )
      case 'metrics':
        return (
          <>
            <p className="card-label">Daily metrics</p>
            <p className="card-sub">Steps {day?.steps ?? '—'} / {goals.steps}</p>
            <p className="card-sub">Sleep {day?.sleepHours?.toFixed(1) ?? '—'} / {goals.sleepHours} h</p>
            <p className="card-sub">Cardio {day?.cardioMinutes ?? 0} / {goals.cardioMinutes} min</p>
          </>
        )
      case 'goal':
        return (
          <>
            <p className="card-label">Current goal</p>
            <p className="card-value" style={{ fontSize: '1.2rem' }}>
              {goals.type === 'custom' ? goals.customLabel || 'Custom' : GOAL_LABELS[goals.type]}
            </p>
            <p className="card-sub">
              Target {goals.targetWeight != null
                ? formatWeight(goals.targetWeight, settings.weightUnit, settings.decimalPlaces)
                : '—'}
            </p>
          </>
        )
      case 'adherence':
        return (
          <>
            <p className="card-label">Weekly adherence</p>
            <p className="card-value">{adherence}%</p>
            <div className="progress-bar">
              <span style={{ width: `${adherence}%` }} />
            </div>
          </>
        )
      default:
        return <p className="card-label">{type}</p>
    }
  }

  return (
    <div>
      <h1 className="page-title" style={{ textAlign: 'left', textTransform: 'none', letterSpacing: '-0.03em' }}>
        Dashboard
      </h1>

      <div className="card-grid">
        {cards.map((c) => (
          <div key={c.id} className={`card ${c.size === 'lg' ? 'lg' : ''}`}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginBottom: 4 }}>
              <button type="button" className="btn sm" onClick={() => moveCard(c.id, -1)}>↑</button>
              <button type="button" className="btn sm" onClick={() => moveCard(c.id, 1)}>↓</button>
              <button type="button" className="btn sm" onClick={() => toggleCard(c.id)}>Hide</button>
            </div>
            {renderCard(c.type)}
          </div>
        ))}
      </div>

      {data.dashboardCards.some((c) => !c.visible) && (
        <div className="toolbar" style={{ marginTop: '1rem' }}>
          <span className="hint">Hidden cards:</span>
          {data.dashboardCards
            .filter((c) => !c.visible)
            .map((c) => (
              <button key={c.id} type="button" className="btn sm" onClick={() => toggleCard(c.id)}>
                Show {c.label}
              </button>
            ))}
        </div>
      )}
    </div>
  )
}
