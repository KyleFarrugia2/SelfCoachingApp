import { useMemo, useState } from 'react'
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import { useApp, useAppData } from '../context/AppContext'
import {
  buildWeeklyStats,
  formatWeight,
  kgToDisplay,
} from '../lib/dates'
import { todayISO, uid } from '../types'

export function TimelineView() {
  const data = useAppData()
  const { patchData } = useApp()
  const { settings } = data
  const [range, setRange] = useState<'12' | '26' | 'all'>('12')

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
        todayISO(),
      ),
    [weights, settings],
  )

  const visible = range === 'all' ? weeks : weeks.slice(-(range === '12' ? 12 : 26))

  const chartData = visible
    .filter((w) => w.average != null)
    .map((w) => ({
      label: w.start.slice(5),
      avg: kgToDisplay(w.average!, settings.weightUnit, settings.decimalPlaces),
    }))

  const allWeights = weights.map((w) => w.weight)
  const highest = allWeights.length ? Math.max(...allWeights) : null
  const lowest = allWeights.length ? Math.min(...allWeights) : null
  const first = visible.find((w) => w.average != null)
  const last = [...visible].reverse().find((w) => w.average != null)
  const totalChange =
    first?.average != null && last?.average != null ? last.average - first.average : null

  const latest = visible[visible.length - 1]

  return (
    <div>
      <h1 className="page-title" style={{ textAlign: 'left', textTransform: 'none', letterSpacing: '-0.03em' }}>
        Timeline
      </h1>

      <div className="toolbar">
        <select
          className="input"
          value={range}
          onChange={(e) => setRange(e.target.value as typeof range)}
        >
          <option value="12">Last 12 weeks</option>
          <option value="26">Last 26 weeks</option>
          <option value="all">All time</option>
        </select>
        <span className="hint">
          Weekly avg = sum of weigh-ins ÷ count · missing days ignored
        </span>
      </div>

      {latest && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <p className="card-label">This week</p>
          <p className="card-value">
            {latest.average != null
              ? formatWeight(latest.average, settings.weightUnit, settings.decimalPlaces)
              : 'No weigh-ins'}
          </p>
          <p className="card-sub">{latest.weighIns} weigh-ins used</p>
          <p
            className={`card-sub ${
              (latest.change ?? 0) > 0
                ? 'delta-up'
                : (latest.change ?? 0) < 0
                  ? 'delta-down'
                  : 'delta-flat'
            }`}
          >
            {latest.changeLabel}
          </p>
        </div>
      )}

      <div className="card-grid" style={{ marginBottom: '1rem' }}>
        <div className="card">
          <p className="card-label">Total change</p>
          <p
            className={`card-value ${
              (totalChange ?? 0) > 0 ? 'delta-up' : (totalChange ?? 0) < 0 ? 'delta-down' : ''
            }`}
          >
            {totalChange == null
              ? '—'
              : `${totalChange > 0 ? '+' : ''}${kgToDisplay(totalChange, settings.weightUnit, settings.decimalPlaces)} ${settings.weightUnit}`}
          </p>
        </div>
        <div className="card">
          <p className="card-label">Highest</p>
          <p className="card-value" style={{ fontSize: '1.2rem' }}>
            {formatWeight(highest ?? undefined, settings.weightUnit, settings.decimalPlaces)}
          </p>
        </div>
        <div className="card">
          <p className="card-label">Lowest</p>
          <p className="card-value" style={{ fontSize: '1.2rem' }}>
            {formatWeight(lowest ?? undefined, settings.weightUnit, settings.decimalPlaces)}
          </p>
        </div>
      </div>

      <div className="card">
        <p className="card-label">Weekly average weight</p>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid stroke="rgba(128,128,128,0.2)" />
              <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} />
              <YAxis domain={['auto', 'auto']} stroke="var(--text-muted)" fontSize={11} width={40} />
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                }}
              />
              <Line type="monotone" dataKey="avg" stroke="#c41e3a" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <p className="section-label">Weekly breakdown</p>
      <div style={{ overflow: 'auto' }}>
        <table className="mp-table">
          <thead>
            <tr>
              <th>Week</th>
              <th>Avg</th>
              <th>Weigh-ins</th>
              <th>Change</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {[...visible].reverse().map((w, i) => (
              <tr key={w.start} className={i % 2 ? 'row-b' : 'row-a'}>
                <td>
                  {w.start} – {w.end}
                </td>
                <td>
                  {w.average != null
                    ? kgToDisplay(w.average, settings.weightUnit, settings.decimalPlaces)
                    : '—'}
                </td>
                <td>{w.weighIns}</td>
                <td
                  className={
                    (w.change ?? 0) > 0 ? 'delta-up' : (w.change ?? 0) < 0 ? 'delta-down' : ''
                  }
                >
                  {w.change == null
                    ? '—'
                    : `${w.change > 0 ? '+' : ''}${kgToDisplay(w.change, settings.weightUnit, settings.decimalPlaces)}`}
                </td>
                <td style={{ fontSize: 11, textAlign: 'left', padding: 4 }}>{w.changeLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="section-label">Notes & milestones</p>
      <div className="toolbar">
        <button
          type="button"
          className="btn sm"
          onClick={() => {
            const text = prompt('Note?')
            if (!text) return
            patchData((prev) => ({
              ...prev,
              timelineNotes: [
                ...prev.timelineNotes,
                { id: uid(), date: todayISO(), text, tag: 'note' },
              ],
            }))
          }}
        >
          + Note
        </button>
        <button
          type="button"
          className="btn sm"
          onClick={() => {
            const label = prompt('Measurement (e.g. Waist)?')
            if (!label) return
            const value = Number(prompt('Value?') || 0)
            patchData((prev) => ({
              ...prev,
              measurements: [
                ...prev.measurements,
                { id: uid(), date: todayISO(), label, value, unit: 'cm' },
              ],
            }))
          }}
        >
          + Measurement
        </button>
      </div>

      {data.timelineNotes
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((n) => (
          <div key={n.id} className="list-row">
            <div>
              <strong>{n.date}</strong>
              <div className="hint">{n.text}</div>
            </div>
            <button
              type="button"
              className="btn sm"
              onClick={() =>
                patchData((prev) => ({
                  ...prev,
                  timelineNotes: prev.timelineNotes.filter((x) => x.id !== n.id),
                }))
              }
            >
              ×
            </button>
          </div>
        ))}

      {data.records
        .slice(-5)
        .reverse()
        .map((pr) => (
          <div key={pr.id} className="list-row">
            <div>
              <span className="chip">PR</span> {pr.exerciseName}
              <div className="hint">
                {pr.weight} × {pr.reps} · {pr.date}
              </div>
            </div>
          </div>
        ))}
    </div>
  )
}
