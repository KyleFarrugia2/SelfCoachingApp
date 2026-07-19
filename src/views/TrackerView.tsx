import { Fragment, useEffect, useRef } from 'react'
import { useApp, useAppData } from '../context/AppContext'
import { EditableCell, InlineEdit } from '../components/EditableCell'
import { createTrackerSeed } from '../seed'
import {
  appendWeeks,
  ensureEndlessWeeks,
  makeBlankWeek,
  nextWeekStart,
  rebaseTrackerToStart,
} from '../lib/tracker'
import {
  applyMealPlanToDayValues,
  syncTrackerNutritionFromMealPlan,
} from '../lib/syncNutrition'
import type { ColumnDef, ColumnGroup, TrackerState } from '../types'
import { uid } from '../types'

function avg(nums: number[]): number | null {
  if (!nums.length) return null
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

function numVal(v: string | number | boolean): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v !== '' && !Number.isNaN(Number(v))) return Number(v)
  return null
}

export function TrackerView() {
  const data = useAppData()
  const { patchData } = useApp()
  const tracker = data.tracker
  const scrollRef = useRef<HTMLDivElement>(null)
  const extendingRef = useRef(false)
  const bootedRef = useRef(false)

  // Rebase weeks to start 27 Jul 2026 and ensure an endless buffer ahead
  useEffect(() => {
    if (!tracker?.groups || bootedRef.current) return
    bootedRef.current = true
    patchData((prev) => {
      if (!prev.tracker?.groups) return prev
      let next = prev.tracker
      const first = next.weeks[0]?.days[0]?.date
      if (!first || first !== '07/27/2026') {
        next = rebaseTrackerToStart(next)
      }
      next = ensureEndlessWeeks(next, 12)
      const withNutrition = syncTrackerNutritionFromMealPlan({ ...prev, tracker: next })
      if (withNutrition === prev && next === prev.tracker) return prev
      return { ...withNutrition, version: Math.max(prev.version || 0, 4) }
    })
  }, [tracker?.groups, patchData])

  const setTracker = (next: TrackerState) => {
    patchData((prev) => syncTrackerNutritionFromMealPlan({ ...prev, tracker: next }))
  }

  if (!tracker?.groups || !tracker?.weeks) {
    return (
      <div className="empty-state">
        <p>Tracker data is missing.</p>
        <button
          type="button"
          className="btn primary"
          onClick={() =>
            patchData((prev) => ({
              ...prev,
              tracker: createTrackerSeed(),
              version: Math.max(prev.version || 0, 4),
            }))
          }
        >
          Restore tracker
        </button>
      </div>
    )
  }

  const allColumns = tracker.groups.flatMap((g) => g.columns)

  const setDayValue = (
    weekId: string,
    dayId: string,
    colId: string,
    value: string | number | boolean,
  ) => {
    patchData((prev) => {
      const dayCol = prev.tracker.groups
        .flatMap((g) => g.columns)
        .find((c) => c.label.toUpperCase() === 'DAY')
      const weeks = prev.tracker.weeks.map((w) =>
        w.id !== weekId
          ? w
          : {
              ...w,
              days: w.days.map((d) => {
                if (d.id !== dayId) return d
                let values = { ...d.values, [colId]: value }
                // Switching TD/NTD pulls C/P/F/KCAL from the matching meal plan
                if (dayCol && colId === dayCol.id) {
                  values = applyMealPlanToDayValues({ ...prev, tracker: prev.tracker }, values)
                }
                return { ...d, values }
              }),
            },
      )
      return { ...prev, tracker: { ...prev.tracker, weeks } }
    })
  }

  const setDayDate = (weekId: string, dayId: string, date: string) => {
    setTracker({
      ...tracker,
      weeks: tracker.weeks.map((w) =>
        w.id !== weekId
          ? w
          : { ...w, days: w.days.map((d) => (d.id !== dayId ? d : { ...d, date })) },
      ),
    })
  }

  const addWeek = () => {
    const start = nextWeekStart(tracker)
    const week = makeBlankWeek(tracker.weeks.length + 1, start, allColumns)
    setTracker({ ...tracker, weeks: [...tracker.weeks, week] })
  }

  const extendIfNeeded = () => {
    if (extendingRef.current) return
    extendingRef.current = true
    setTracker(appendWeeks(tracker, 4))
    requestAnimationFrame(() => {
      extendingRef.current = false
    })
  }

  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 240
    if (nearBottom) extendIfNeeded()
  }

  const removeWeek = (weekId: string) => {
    setTracker({ ...tracker, weeks: tracker.weeks.filter((w) => w.id !== weekId) })
  }

  const addColumn = (groupId: string) => {
    const label = prompt('Column name?')
    if (!label) return
    const type = (prompt('Type? number | text | time | checkbox | select', 'number') ||
      'number') as ColumnDef['type']
    const col: ColumnDef = {
      id: uid(),
      label: label.toUpperCase(),
      type,
      aggregate: type === 'number' ? 'avg' : 'none',
      width: 70,
    }
    if (type === 'select') {
      const opts = prompt('Options (comma-separated)?', 'A, B, C')
      col.options = opts ? opts.split(',').map((s) => s.trim()).filter(Boolean) : []
    }
    setTracker({
      ...tracker,
      groups: tracker.groups.map((g) =>
        g.id !== groupId ? g : { ...g, columns: [...g.columns, col] },
      ),
      weeks: tracker.weeks.map((w) => ({
        ...w,
        days: w.days.map((d) => ({
          ...d,
          values: { ...d.values, [col.id]: type === 'checkbox' ? false : '' },
        })),
      })),
    })
  }

  const removeColumn = (groupId: string, colId: string) => {
    if (!confirm('Remove this column?')) return
    setTracker({
      ...tracker,
      groups: tracker.groups.map((g) =>
        g.id !== groupId ? g : { ...g, columns: g.columns.filter((c) => c.id !== colId) },
      ),
    })
  }

  const renameColumn = (groupId: string, colId: string, label: string) => {
    setTracker({
      ...tracker,
      groups: tracker.groups.map((g) =>
        g.id !== groupId
          ? g
          : { ...g, columns: g.columns.map((c) => (c.id === colId ? { ...c, label } : c)) },
      ),
    })
  }

  const renameGroup = (groupId: string, label: string) => {
    setTracker({
      ...tracker,
      groups: tracker.groups.map((g) => (g.id === groupId ? { ...g, label } : g)),
    })
  }

  const addGroup = () => {
    const label = prompt('Section name?', 'CUSTOM')
    if (!label) return
    const group: ColumnGroup = { id: uid(), label: label.toUpperCase(), columns: [] }
    setTracker({ ...tracker, groups: [...tracker.groups, group] })
  }

  const removeGroup = (groupId: string) => {
    if (!confirm('Remove this entire section?')) return
    setTracker({ ...tracker, groups: tracker.groups.filter((g) => g.id !== groupId) })
  }

  const prevWeekAvg = (weekIndex: number, colId: string): number | null => {
    if (weekIndex <= 0) return null
    const prev = tracker.weeks[weekIndex - 1]!
    const nums = prev.days
      .map((d) => numVal(d.values[colId]!))
      .filter((n): n is number => n !== null)
    return avg(nums)
  }

  return (
    <div className="view tracker-view">
      <div className="toolbar">
        <button type="button" className="btn primary sm" onClick={addWeek}>
          + Week
        </button>
        <button type="button" className="btn sm" onClick={addGroup}>
          + Section
        </button>
        <span className="hint">
          Starts Mon 27 Jul 2026 · scroll down for more weeks (endless) · {tracker.weeks.length}{' '}
          weeks loaded
        </span>
      </div>

      <div
        className="sheet-scroll tracker-scroll"
        ref={scrollRef}
        onScroll={onScroll}
      >
        <table className="sheet tracker-sheet">
          <thead>
            <tr className="group-row">
              <th colSpan={3} className="header-black">
                DATE
              </th>
              {tracker.groups.map((g) => (
                <th
                  key={g.id}
                  colSpan={Math.max(g.columns.length, 1)}
                  className="header-black group-head"
                >
                  <div className="group-head-inner">
                    <InlineEdit
                      value={g.label}
                      onChange={(v) => renameGroup(g.id, v)}
                      className="header-edit"
                    />
                    <div className="group-actions">
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => addColumn(g.id)}
                        title="Add column"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={() => removeGroup(g.id)}
                        title="Remove section"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                </th>
              ))}
              <th className="header-black narrow"> </th>
            </tr>
            <tr className="col-row">
              <th className="sticky-col sub-head">WEEK</th>
              <th className="sticky-col sub-head">DAY</th>
              <th className="sticky-col sub-head">DATE</th>
              {tracker.groups.map((g) =>
                g.columns.length === 0 ? (
                  <th key={g.id} className="sub-head muted">
                    (empty)
                  </th>
                ) : (
                  g.columns.map((c) => (
                    <th key={c.id} className="sub-head" style={{ minWidth: c.width }}>
                      <div className="col-head-inner">
                        <InlineEdit
                          value={c.label}
                          onChange={(v) => renameColumn(g.id, c.id, v)}
                          className="header-edit sm"
                        />
                        <button
                          type="button"
                          className="mini-btn danger"
                          onClick={() => removeColumn(g.id, c.id)}
                          title="Remove column"
                        >
                          ×
                        </button>
                      </div>
                    </th>
                  ))
                ),
              )}
              <th className="sub-head narrow"> </th>
            </tr>
          </thead>
          <tbody>
            {tracker.weeks.map((week, wi) => (
              <Fragment key={week.id}>
                {week.days.map((day, di) => (
                  <tr key={day.id} className={di % 2 ? 'alt' : ''}>
                    <td className="sticky-col week-num">
                      {di === 0 ? (
                        <InlineEdit
                          value={week.label}
                          onChange={(v) =>
                            setTracker({
                              ...tracker,
                              weeks: tracker.weeks.map((w) =>
                                w.id === week.id ? { ...w, label: v } : w,
                              ),
                            })
                          }
                          className="week-edit"
                        />
                      ) : (
                        <span className="week-num-spacer" aria-hidden>
                          {week.label}
                        </span>
                      )}
                    </td>
                    <td className="sticky-col day-name">
                      {tracker.dayNames[di] ?? `D${di + 1}`}
                    </td>
                    <td className="sticky-col date-col">
                      <InlineEdit
                        value={day.date}
                        onChange={(v) => setDayDate(week.id, day.id, v)}
                        className="date-edit"
                      />
                    </td>
                    {tracker.groups.map((g) =>
                      g.columns.length === 0 ? (
                        <td key={g.id} />
                      ) : (
                        g.columns.map((c) => (
                          <td key={c.id}>
                            <EditableCell
                              type={c.type}
                              options={c.options}
                              value={
                                day.values[c.id] ?? (c.type === 'checkbox' ? false : '')
                              }
                              onChange={(v) => setDayValue(week.id, day.id, c.id, v)}
                              className={
                                c.label.toUpperCase().includes('DIGEST') &&
                                typeof day.values[c.id] === 'number'
                                  ? Number(day.values[c.id]) >= 7
                                    ? 'dig-good'
                                    : 'dig-mid'
                                  : ''
                              }
                            />
                          </td>
                        ))
                      ),
                    )}
                    <td />
                  </tr>
                ))}
                <tr className="summary-row">
                  <td className="sticky-col week-num"> </td>
                  <td className="sticky-col day-name">AVG</td>
                  <td className="sticky-col date-col" />
                  {tracker.groups.map((g) =>
                    g.columns.length === 0 ? (
                      <td key={g.id} />
                    ) : (
                      g.columns.map((c) => {
                        if (c.aggregate === 'avg' || c.aggregate === 'sum') {
                          const nums = week.days
                            .map((d) => numVal(d.values[c.id]!))
                            .filter((n): n is number => n !== null)
                          const val =
                            c.aggregate === 'sum'
                              ? nums.reduce((a, b) => a + b, 0)
                              : avg(nums)
                          const prev = c.showDelta ? prevWeekAvg(wi, c.id) : null
                          const delta =
                            val !== null && prev !== null ? +(val - prev).toFixed(1) : null
                          return (
                            <td key={c.id} className="summary-cell">
                              {val !== null ? val.toFixed(1) : '—'}
                              {delta !== null && (
                                <span className={`delta ${delta < 0 ? 'neg' : 'pos'}`}>
                                  {delta > 0 ? '+' : ''}
                                  {delta}
                                </span>
                              )}
                            </td>
                          )
                        }
                        return <td key={c.id} className="summary-cell" />
                      })
                    ),
                  )}
                  <td>
                    <button
                      type="button"
                      className="mini-btn danger"
                      onClick={() => removeWeek(week.id)}
                      title="Remove week"
                    >
                      × week
                    </button>
                  </td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
