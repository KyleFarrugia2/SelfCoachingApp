import { useEffect, useMemo, useState } from 'react'
import { useApp, useAppData } from '../context/AppContext'
import type {
  Exercise,
  LoggedExercise,
  LoggedSet,
  PersonalRecord,
  Workout,
  WorkoutSession,
} from '../types'
import { uid } from '../types'

type Screen =
  | { kind: 'menu' }
  | { kind: 'overview'; workoutId: string }
  | { kind: 'active' }
  | { kind: 'summary'; sessionId: string }

function beep() {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.connect(g)
    g.connect(ctx.destination)
    o.frequency.value = 880
    g.gain.value = 0.08
    o.start()
    setTimeout(() => {
      o.stop()
      ctx.close()
    }, 200)
  } catch {
    /* ignore */
  }
}

export function TrainingView() {
  const data = useAppData()
  const active = data.sessions.find((s) => s.id === data.activeSessionId && s.status === 'active')

  const [screen, setScreen] = useState<Screen>(() =>
    active ? { kind: 'active' } : { kind: 'menu' },
  )

  useEffect(() => {
    if (active && screen.kind !== 'active' && screen.kind !== 'summary') {
      setScreen({ kind: 'active' })
    }
  }, [active?.id])

  if (screen.kind === 'overview') {
    return (
      <WorkoutOverview
        workoutId={screen.workoutId}
        onBack={() => setScreen({ kind: 'menu' })}
        onStart={() => setScreen({ kind: 'active' })}
      />
    )
  }

  if (screen.kind === 'active' && active) {
    return (
      <ActiveWorkout
        session={active}
        onFinished={(id) => setScreen({ kind: 'summary', sessionId: id })}
        onExit={() => setScreen({ kind: 'menu' })}
      />
    )
  }

  if (screen.kind === 'summary') {
    return (
      <WorkoutSummary
        sessionId={screen.sessionId}
        onDone={() => setScreen({ kind: 'menu' })}
      />
    )
  }

  return (
    <TrainingMenu
      onOpen={(id) => setScreen({ kind: 'overview', workoutId: id })}
      onResume={() => setScreen({ kind: 'active' })}
    />
  )
}

function TrainingMenu({
  onOpen,
  onResume,
}: {
  onOpen: (id: string) => void
  onResume: () => void
}) {
  const data = useAppData()
  const { patchData } = useApp()
  const workouts = [...data.workouts]
    .filter((w) => !w.archived)
    .sort((a, b) => a.order - b.order)
  const active = data.sessions.find((s) => s.id === data.activeSessionId && s.status === 'active')

  const lastDate = (workoutId: string) => {
    const s = data.sessions
      .filter((x) => x.workoutId === workoutId && x.status === 'completed')
      .sort((a, b) => (b.finishedAt || '').localeCompare(a.finishedAt || ''))[0]
    return s?.finishedAt?.slice(0, 10) ?? 'Never'
  }

  const addWorkout = () => {
    const name = prompt('Workout name?', 'Custom')
    if (!name) return
    const w: Workout = {
      id: uid(),
      name,
      color: '#c41e3a',
      icon: name[0]?.toUpperCase() || 'W',
      estimatedMinutes: 45,
      notes: '',
      exercises: [],
      archived: false,
      order: data.workouts.length,
      scheduledDay: null,
    }
    patchData((prev) => ({ ...prev, workouts: [...prev.workouts, w] }))
  }

  const duplicate = (w: Workout) => {
    const copy: Workout = {
      ...structuredClone(w),
      id: uid(),
      name: `${w.name} Copy`,
      order: data.workouts.length,
      exercises: w.exercises.map((e) => ({
        ...e,
        id: uid(),
        historyKey: e.historyKey,
        plannedSets: e.plannedSets.map((s) => ({ ...s, id: uid() })),
      })),
    }
    patchData((prev) => ({ ...prev, workouts: [...prev.workouts, copy] }))
  }

  return (
    <div>
      <h1 className="page-title" style={{ textAlign: 'left', textTransform: 'none', letterSpacing: '-0.03em' }}>
        Training
      </h1>

      {active && (
        <div className="card" style={{ marginBottom: '1rem', borderColor: 'var(--red-header)' }}>
          <p className="card-label">Active session</p>
          <p className="card-value" style={{ fontSize: '1.2rem' }}>{active.workoutName}</p>
          <button type="button" className="btn primary sm" onClick={onResume}>
            Resume workout
          </button>
        </div>
      )}

      <div className="toolbar">
        <button type="button" className="btn primary sm" onClick={addWorkout}>
          + Workout
        </button>
        <span className="hint">Splits & days — open a card to plan or train</span>
      </div>

      <div className="workout-grid">
        {workouts.map((w) => (
          <div key={w.id} className="workout-card" style={{ cursor: 'default' }}>
            <button type="button" className="workout-card" style={{ border: 'none', padding: 0, boxShadow: 'none' }} onClick={() => onOpen(w.id)}>
              <div className="workout-card-top">
                <div className="workout-icon" style={{ background: w.color }}>
                  {w.icon}
                </div>
                <div>
                  <strong>{w.name}</strong>
                  <div className="workout-meta">
                    <span>{w.exercises.length} exercises</span>
                    <span>~{w.estimatedMinutes} min</span>
                    <span>Last: {lastDate(w.id)}</span>
                  </div>
                </div>
              </div>
            </button>
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <button type="button" className="btn sm" onClick={() => onOpen(w.id)}>
                Open
              </button>
              <button type="button" className="btn sm" onClick={() => duplicate(w)}>
                Duplicate
              </button>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  if (!confirm('Archive this workout?')) return
                  patchData((prev) => ({
                    ...prev,
                    workouts: prev.workouts.map((x) =>
                      x.id === w.id ? { ...x, archived: true } : x,
                    ),
                  }))
                }}
              >
                Archive
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function WorkoutOverview({
  workoutId,
  onBack,
  onStart,
}: {
  workoutId: string
  onBack: () => void
  onStart: () => void
}) {
  const data = useAppData()
  const { patchData } = useApp()
  const workout = data.workouts.find((w) => w.id === workoutId)
  if (!workout) return null

  const prev = data.sessions
    .filter((s) => s.workoutId === workoutId && s.status === 'completed')
    .sort((a, b) => (b.finishedAt || '').localeCompare(a.finishedAt || ''))[0]

  const patchWorkout = (fn: (w: Workout) => Workout) => {
    patchData((prevData) => ({
      ...prevData,
      workouts: prevData.workouts.map((w) => (w.id === workoutId ? fn(w) : w)),
    }))
  }

  const startSession = () => {
    const exercises: LoggedExercise[] = workout.exercises
      .sort((a, b) => a.order - b.order)
      .map((ex) => {
        const prevEx = prev?.exercises.find((e) => e.historyKey === ex.historyKey)
        return {
          exerciseId: ex.id,
          historyKey: ex.historyKey,
          name: ex.name,
          completed: false,
          skipped: false,
          notes: ex.notes,
          sets: ex.plannedSets.map((ps, i) => {
            const prevSet = prevEx?.sets[i]
            return {
              id: uid(),
              plannedSetId: ps.id,
              setIndex: i,
              setType: ps.setType,
              weight: prevSet?.weight ?? (ps.targetWeight != null ? String(ps.targetWeight) : ''),
              reps: prevSet?.reps ?? '',
              rir: ps.targetRir,
              rpe: ps.targetRpe,
              completed: false,
              skipped: false,
              left: prevSet?.left,
              right: prevSet?.right,
            } satisfies LoggedSet
          }),
        }
      })

    const session: WorkoutSession = {
      id: uid(),
      workoutId: workout.id,
      workoutName: workout.name,
      startedAt: new Date().toISOString(),
      elapsedSeconds: 0,
      exercises,
      status: 'active',
    }

    patchData((prevData) => ({
      ...prevData,
      sessions: [...prevData.sessions, session],
      activeSessionId: session.id,
    }))
    onStart()
  }

  const addExercise = () => {
    const name = prompt('Exercise name?')
    if (!name) return
    const ex: Exercise = {
      id: uid(),
      name,
      notes: '',
      restSeconds: 180,
      warmupRestSeconds: 60,
      workingRestSeconds: 180,
      laterality: 'bilateral',
      unilateralTimerMode: 'both_sides',
      unilateralTrackMode: 'combined',
      soundOn: true,
      vibrationOn: true,
      autoStartTimer: true,
      order: workout.exercises.length,
      historyKey: uid(),
      plannedSets: [
        {
          id: uid(),
          setType: 'working',
          targetRepsMin: 8,
          targetRepsMax: 12,
        },
        {
          id: uid(),
          setType: 'working',
          targetRepsMin: 8,
          targetRepsMax: 12,
        },
        {
          id: uid(),
          setType: 'working',
          targetRepsMin: 8,
          targetRepsMax: 12,
        },
      ],
    }
    patchWorkout((w) => ({ ...w, exercises: [...w.exercises, ex] }))
  }

  return (
    <div>
      <div className="toolbar">
        <button type="button" className="btn sm" onClick={onBack}>
          ← Back
        </button>
      </div>
      <h1 className="page-title" style={{ textAlign: 'left', textTransform: 'none', letterSpacing: '-0.03em' }}>
        <input
          className="input"
          value={workout.name}
          onChange={(e) => patchWorkout((w) => ({ ...w, name: e.target.value }))}
          style={{ fontSize: '1.5rem', fontWeight: 800, border: 'none', background: 'transparent', padding: 0 }}
        />
      </h1>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="card-sub">Previous: {prev?.finishedAt?.slice(0, 10) ?? 'None'}</p>
        <p className="card-sub">Est. duration: {workout.estimatedMinutes} min</p>
        <label className="field" style={{ marginTop: 8 }}>
          Notes
          <textarea
            className="input"
            value={workout.notes}
            onChange={(e) => patchWorkout((w) => ({ ...w, notes: e.target.value }))}
            rows={2}
          />
        </label>
        <label className="field">
          Schedule day
          <select
            className="input"
            value={workout.scheduledDay ?? ''}
            onChange={(e) =>
              patchWorkout((w) => ({
                ...w,
                scheduledDay: e.target.value === '' ? null : Number(e.target.value),
              }))
            }
          >
            <option value="">Unscheduled</option>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="section-label">Exercises</p>
      {workout.exercises
        .sort((a, b) => a.order - b.order)
        .map((ex) => (
          <div key={ex.id} className="list-row">
            <div>
              <strong>{ex.name}</strong>
              <div className="hint">
                {ex.plannedSets.length} sets · rest {ex.workingRestSeconds}s ·{' '}
                {ex.laterality}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  const rest = prompt('Working rest seconds?', String(ex.workingRestSeconds))
                  if (!rest) return
                  patchWorkout((w) => ({
                    ...w,
                    exercises: w.exercises.map((e) =>
                      e.id === ex.id
                        ? {
                            ...e,
                            workingRestSeconds: Number(rest) || 180,
                            restSeconds: Number(rest) || 180,
                          }
                        : e,
                    ),
                  }))
                }}
              >
                Rest
              </button>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  if (!confirm('Remove exercise? History is kept.')) return
                  patchWorkout((w) => ({
                    ...w,
                    exercises: w.exercises.filter((e) => e.id !== ex.id),
                  }))
                }}
              >
                ×
              </button>
            </div>
          </div>
        ))}

      <div className="toolbar" style={{ marginTop: '1rem' }}>
        <button type="button" className="btn sm" onClick={addExercise}>
          + Exercise
        </button>
      </div>

      <button
        type="button"
        className="btn primary block"
        style={{ marginTop: '1.5rem', padding: '1rem', fontSize: '1.1rem' }}
        onClick={startSession}
        disabled={workout.exercises.length === 0}
      >
        Start Workout
      </button>
    </div>
  )
}

function ActiveWorkout({
  session,
  onFinished,
  onExit,
}: {
  session: WorkoutSession
  onFinished: (id: string) => void
  onExit: () => void
}) {
  const data = useAppData()
  const { patchData } = useApp()
  const workout = data.workouts.find((w) => w.id === session.workoutId)
  const [exIndex, setExIndex] = useState(0)
  const [now, setNow] = useState(Date.now())

  const updateSession = (fn: (s: WorkoutSession) => WorkoutSession) => {
    patchData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => (s.id === session.id ? fn(s) : s)),
    }))
  }

  {/* elapsed display only — persisted on finish */}
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [session.id])

  const elapsedSec = Math.floor(
    (now - new Date(session.startedAt).getTime()) / 1000,
  )

  const restRemaining = useMemo(() => {
    const rt = session.restTimer
    if (!rt) return null
    if (rt.pausedRemaining != null) return rt.pausedRemaining
    return Math.max(0, Math.ceil((new Date(rt.endsAt).getTime() - now) / 1000))
  }, [session.restTimer, now])

  useEffect(() => {
    if (restRemaining === 0 && session.restTimer && session.restTimer.pausedRemaining == null) {
      const ex = workout?.exercises.find((e) => e.id === session.restTimer?.exerciseId)
      if (ex?.soundOn) beep()
      if (ex?.vibrationOn && navigator.vibrate) navigator.vibrate([200, 100, 200])
      updateSession((s) => ({ ...s, restTimer: undefined }))
    }
  }, [restRemaining])

  const logged = session.exercises[exIndex]
  const planEx = workout?.exercises.find((e) => e.id === logged?.exerciseId)

  const prevSession = data.sessions
    .filter(
      (s) =>
        s.workoutId === session.workoutId &&
        s.status === 'completed' &&
        s.id !== session.id,
    )
    .sort((a, b) => (b.finishedAt || '').localeCompare(a.finishedAt || ''))[0]

  const prevEx = prevSession?.exercises.find((e) => e.historyKey === logged?.historyKey)

  const startRest = (seconds: number) => {
    if (!logged || !planEx) return
    if (!planEx.autoStartTimer) return
    updateSession((s) => ({
      ...s,
      restTimer: {
        endsAt: new Date(Date.now() + seconds * 1000).toISOString(),
        totalSeconds: seconds,
        exerciseId: logged.exerciseId,
      },
    }))
  }

  const completeSet = (setIndex: number) => {
    if (!logged || !planEx) return
    const set = logged.sets[setIndex]
    if (!set) return
    const setType = set.setType
    const rest =
      setType === 'warmup' ? planEx.warmupRestSeconds : planEx.workingRestSeconds

    updateSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex, i) =>
        i !== exIndex
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st, j) =>
                j !== setIndex
                  ? st
                  : { ...st, completed: true, completedAt: new Date().toISOString() },
              ),
            },
      ),
    }))
    startRest(rest)
  }

  const patchSet = (setIndex: number, patch: Partial<LoggedSet>) => {
    updateSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex, i) =>
        i !== exIndex
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st, j) => (j === setIndex ? { ...st, ...patch } : st)),
            },
      ),
    }))
  }

  const finish = () => {
    const incomplete = session.exercises.some((e) =>
      e.sets.some((s) => !s.completed && !s.skipped),
    )
    if (incomplete && !confirm('Some sets are incomplete. Finish anyway?')) return

    const finishedAt = new Date().toISOString()
    const records: PersonalRecord[] = []

    for (const ex of session.exercises) {
      for (const set of ex.sets) {
        if (!set.completed) continue
        const w = parseFloat(set.weight)
        const r = parseFloat(set.reps)
        if (!Number.isFinite(w) || !Number.isFinite(r)) continue
        const existing = data.records.filter((pr) => pr.historyKey === ex.historyKey)
        const isPR = !existing.some((pr) => pr.weight > w || (pr.weight === w && pr.reps >= r))
        if (isPR || existing.length === 0) {
          records.push({
            id: uid(),
            historyKey: ex.historyKey,
            exerciseName: ex.name,
            weight: w,
            reps: r,
            date: finishedAt.slice(0, 10),
            sessionId: session.id,
          })
        }
      }
    }

    patchData((prev) => ({
      ...prev,
      activeSessionId: null,
      records: [...prev.records, ...records],
      sessions: prev.sessions.map((s) =>
        s.id === session.id
          ? {
              ...s,
              status: 'completed' as const,
              finishedAt,
              elapsedSeconds: Math.floor(
                (Date.now() - new Date(session.startedAt).getTime()) / 1000,
              ),
              restTimer: undefined,
            }
          : s,
      ),
      days: (() => {
        const date = finishedAt.slice(0, 10)
        const days = [...prev.days]
        const idx = days.findIndex((d) => d.date === date)
        if (idx >= 0) days[idx] = { ...days[idx]!, workoutDone: true }
        else
          days.push({
            id: uid(),
            date,
            workoutDone: true,
            custom: {},
            mealCompletions: {},
          })
        return days
      })(),
    }))
    onFinished(session.id)
  }

  const elapsed = elapsedSec
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  if (!logged) {
    return (
      <div className="empty-state">
        No exercises in this session.
        <button type="button" className="btn" onClick={onExit}>
          Exit
        </button>
      </div>
    )
  }

  return (
    <div className="active-workout">
      <div className="toolbar">
        <span className="chip">{session.workoutName}</span>
        <span className="hint" style={{ fontFamily: 'var(--mono)' }}>
          {mm}:{ss}
        </span>
        <span className="hint">
          Exercise {exIndex + 1}/{session.exercises.length}
        </span>
      </div>

      {session.restTimer && restRemaining != null && (
        <div className="rest-timer">
          <div className="hint" style={{ color: 'rgba(255,255,255,0.8)' }}>
            Rest
          </div>
          <div className="time">
            {String(Math.floor(restRemaining / 60)).padStart(2, '0')}:
            {String(restRemaining % 60).padStart(2, '0')}
          </div>
          <div className="rest-actions">
            <button
              type="button"
              className="btn sm"
              onClick={() =>
                updateSession((s) =>
                  s.restTimer
                    ? {
                        ...s,
                        restTimer: {
                          ...s.restTimer,
                          pausedRemaining:
                            s.restTimer.pausedRemaining != null
                              ? undefined
                              : restRemaining,
                          endsAt:
                            s.restTimer.pausedRemaining != null
                              ? new Date(Date.now() + s.restTimer.pausedRemaining * 1000).toISOString()
                              : s.restTimer.endsAt,
                        },
                      }
                    : s,
                )
              }
            >
              {session.restTimer.pausedRemaining != null ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() =>
                updateSession((s) =>
                  s.restTimer
                    ? {
                        ...s,
                        restTimer: {
                          ...s.restTimer,
                          endsAt: new Date(
                            new Date(s.restTimer.endsAt).getTime() + 15000,
                          ).toISOString(),
                          pausedRemaining:
                            s.restTimer.pausedRemaining != null
                              ? s.restTimer.pausedRemaining + 15
                              : undefined,
                        },
                      }
                    : s,
                )
              }
            >
              +15s
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() =>
                updateSession((s) =>
                  s.restTimer
                    ? {
                        ...s,
                        restTimer: {
                          ...s.restTimer,
                          endsAt: new Date(
                            Math.max(
                              Date.now(),
                              new Date(s.restTimer.endsAt).getTime() - 15000,
                            ),
                          ).toISOString(),
                          pausedRemaining:
                            s.restTimer.pausedRemaining != null
                              ? Math.max(0, s.restTimer.pausedRemaining - 15)
                              : undefined,
                        },
                      }
                    : s,
                )
              }
            >
              −15s
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() => updateSession((s) => ({ ...s, restTimer: undefined }))}
            >
              Skip
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <p className="card-label">Current exercise</p>
        <p className="card-value" style={{ fontSize: '1.35rem' }}>
          {logged.name}
        </p>
        {planEx?.notes && <p className="card-sub">{planEx.notes}</p>}
        <p className="card-sub">
          Rest default {planEx?.workingRestSeconds ?? 180}s
          {planEx?.laterality === 'unilateral' ? ' · Unilateral' : ''}
        </p>
      </div>

      <p className="section-label">Sets</p>
      <div className="hint" style={{ marginBottom: 8 }}>
        Last workout | Current
      </div>

      {logged.sets.map((set, i) => {
        const prevSet = prevEx?.sets[i]
        const target = planEx?.plannedSets[i]
        return (
          <div key={set.id} className={`set-row ${set.completed ? 'done' : ''}`}>
            <span className="chip" style={{ justifyContent: 'center' }}>
              {i + 1}
            </span>
            <div className="prev-perf">
              {prevSet
                ? `${prevSet.weight || '?'} × ${prevSet.reps || '?'}`
                : '—'}
              <div style={{ fontSize: 10 }}>
                {target
                  ? `${target.setType} ${target.targetRepsMin}–${target.targetRepsMax}`
                  : set.setType}
              </div>
            </div>
            {planEx?.laterality === 'unilateral' &&
            planEx.unilateralTrackMode === 'separate' ? (
              <>
                <input
                  placeholder="L wt×reps"
                  value={
                    set.left
                      ? `${set.left.weight}×${set.left.reps}`
                      : set.weight
                        ? `${set.weight}×${set.reps}`
                        : ''
                  }
                  onChange={(e) => {
                    const [w, r] = e.target.value.split(/[x×]/i)
                    patchSet(i, {
                      left: { weight: w?.trim() || '', reps: r?.trim() || '' },
                      weight: w?.trim() || set.weight,
                      reps: r?.trim() || set.reps,
                    })
                  }}
                />
                <input
                  placeholder="R wt×reps"
                  value={
                    set.right ? `${set.right.weight}×${set.right.reps}` : ''
                  }
                  onChange={(e) => {
                    const [w, r] = e.target.value.split(/[x×]/i)
                    patchSet(i, {
                      right: { weight: w?.trim() || '', reps: r?.trim() || '' },
                    })
                  }}
                />
              </>
            ) : (
              <>
                <input
                  placeholder="kg"
                  value={set.weight}
                  onChange={(e) => patchSet(i, { weight: e.target.value })}
                />
                <input
                  placeholder="reps"
                  value={set.reps}
                  onChange={(e) => patchSet(i, { reps: e.target.value })}
                />
              </>
            )}
            <button
              type="button"
              className="btn primary sm"
              disabled={set.completed}
              onClick={() => completeSet(i)}
            >
              {set.completed ? '✓' : 'Done'}
            </button>
          </div>
        )
      })}

      <div className="toolbar" style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn sm"
          disabled={exIndex === 0}
          onClick={() => setExIndex((i) => i - 1)}
        >
          ← Prev
        </button>
        <button
          type="button"
          className="btn sm"
          disabled={exIndex >= session.exercises.length - 1}
          onClick={() => setExIndex((i) => i + 1)}
        >
          Next →
        </button>
        <button
          type="button"
          className="btn sm"
          onClick={() =>
            updateSession((s) => ({
              ...s,
              exercises: s.exercises.map((ex, i) =>
                i === exIndex ? { ...ex, skipped: true } : ex,
              ),
            }))
          }
        >
          Skip exercise
        </button>
      </div>

      <div className="finish-bar">
        <button type="button" className="btn" onClick={onExit}>
          Minimize
        </button>
        <button type="button" className="btn primary" style={{ flex: 1 }} onClick={finish}>
          Finish Workout
        </button>
      </div>
    </div>
  )
}

function WorkoutSummary({
  sessionId,
  onDone,
}: {
  sessionId: string
  onDone: () => void
}) {
  const data = useAppData()
  const session = data.sessions.find((s) => s.id === sessionId)
  if (!session) return null

  const completedSets = session.exercises.reduce(
    (a, e) => a + e.sets.filter((s) => s.completed).length,
    0,
  )
  const totalSets = session.exercises.reduce((a, e) => a + e.sets.length, 0)
  const volume = session.exercises.reduce((a, e) => {
    return (
      a +
      e.sets.reduce((b, s) => {
        if (!s.completed) return b
        const w = parseFloat(s.weight) || 0
        const r = parseFloat(s.reps) || 0
        return b + w * r
      }, 0)
    )
  }, 0)
  const prs = data.records.filter((r) => r.sessionId === sessionId)
  const mm = Math.floor(session.elapsedSeconds / 60)

  return (
    <div>
      <h1 className="page-title" style={{ textAlign: 'left', textTransform: 'none' }}>
        Workout complete
      </h1>
      <div className="card-grid">
        <div className="card">
          <p className="card-label">Duration</p>
          <p className="card-value">{mm} min</p>
        </div>
        <div className="card">
          <p className="card-label">Sets</p>
          <p className="card-value">
            {completedSets}/{totalSets}
          </p>
        </div>
        <div className="card">
          <p className="card-label">Volume</p>
          <p className="card-value" style={{ fontSize: '1.2rem' }}>
            {Math.round(volume)}
          </p>
        </div>
        <div className="card">
          <p className="card-label">PRs</p>
          <p className="card-value">{prs.length}</p>
          {prs.map((p) => (
            <p key={p.id} className="card-sub">
              {p.exerciseName}: {p.weight}×{p.reps}
            </p>
          ))}
        </div>
      </div>
      <button type="button" className="btn primary block" style={{ marginTop: 16 }} onClick={onDone}>
        Done
      </button>
    </div>
  )
}
