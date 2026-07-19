import { useApp, useAppData } from '../context/AppContext'
import { exportDaysCsv, exportFullJson, exportSummaryPdf } from '../lib/export'
import type { GoalType, WeekStart } from '../types'

const GOAL_OPTIONS: { id: GoalType; label: string }[] = [
  { id: 'fat_loss', label: 'Fat loss' },
  { id: 'muscle_gain', label: 'Muscle gain' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'recomp', label: 'Body recomposition' },
  { id: 'performance', label: 'Performance' },
  { id: 'custom', label: 'Custom' },
]

export function SettingsView() {
  const data = useAppData()
  const { patchData, reset, user } = useApp()
  const { settings, goals } = data

  return (
    <div>
      <h1 className="page-title" style={{ textAlign: 'left', textTransform: 'none', letterSpacing: '-0.03em' }}>
        Settings
      </h1>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="card-label">Account</p>
        <p className="card-sub">{user?.displayName} · {user?.email}</p>
        <p className="hint">Data is stored privately per account in this browser.</p>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="card-label">iPhone</p>
        <p className="iphone-tip" style={{ display: 'block' }}>
          For the best experience: open in Safari → Share → Add to Home Screen. Your data
          saves on this phone automatically.
        </p>
        <p className="card-sub" style={{ marginTop: 8 }}>
          Swipe tables sideways to see more columns. Bottom tabs clear the home indicator.
        </p>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="card-label">Appearance</p>
        <div className="toolbar">
          <button
            type="button"
            className={`btn sm ${settings.theme === 'dark' ? 'primary' : ''}`}
            onClick={() =>
              patchData((p) => ({ ...p, settings: { ...p.settings, theme: 'dark' } }))
            }
          >
            Dark
          </button>
          <button
            type="button"
            className={`btn sm ${settings.theme === 'light' ? 'primary' : ''}`}
            onClick={() =>
              patchData((p) => ({ ...p, settings: { ...p.settings, theme: 'light' } }))
            }
          >
            Light
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="card-label">Units & week</p>
        <div style={{ display: 'grid', gap: 12, marginTop: 8 }}>
          <label className="field">
            Weight unit
            <select
              className="input"
              value={settings.weightUnit}
              onChange={(e) =>
                patchData((p) => ({
                  ...p,
                  settings: {
                    ...p.settings,
                    weightUnit: e.target.value as 'kg' | 'lb',
                  },
                }))
              }
            >
              <option value="kg">Kilograms</option>
              <option value="lb">Pounds</option>
            </select>
          </label>
          <label className="field">
            Week starts on
            <select
              className="input"
              value={settings.weekStartsOn}
              onChange={(e) =>
                patchData((p) => ({
                  ...p,
                  settings: {
                    ...p.settings,
                    weekStartsOn: Number(e.target.value) as WeekStart,
                  },
                }))
              }
            >
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
                (d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className="field">
            Decimal places
            <input
              className="input"
              type="number"
              min={0}
              max={3}
              value={settings.decimalPlaces}
              onChange={(e) =>
                patchData((p) => ({
                  ...p,
                  settings: {
                    ...p.settings,
                    decimalPlaces: Math.max(0, Math.min(3, Number(e.target.value) || 0)),
                  },
                }))
              }
            />
          </label>
          <label className="field" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={settings.comparePartialWeeks}
              onChange={(e) =>
                patchData((p) => ({
                  ...p,
                  settings: { ...p.settings, comparePartialWeeks: e.target.checked },
                }))
              }
            />
            Compare live partial weeks
          </label>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="card-label">Goal</p>
        <label className="field">
          Type
          <select
            className="input"
            value={goals.type}
            onChange={(e) =>
              patchData((p) => ({
                ...p,
                goals: { ...p.goals, type: e.target.value as GoalType },
              }))
            }
          >
            {GOAL_OPTIONS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        {goals.type === 'custom' && (
          <label className="field">
            Custom label
            <input
              className="input"
              value={goals.customLabel ?? ''}
              onChange={(e) =>
                patchData((p) => ({
                  ...p,
                  goals: { ...p.goals, customLabel: e.target.value },
                }))
              }
            />
          </label>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
          {(
            [
              ['targetWeight', 'Target weight (kg)'],
              ['weeklyRate', 'Weekly rate (kg)'],
              ['calories', 'Calories'],
              ['protein', 'Protein'],
              ['carbs', 'Carbs'],
              ['fats', 'Fats'],
              ['steps', 'Steps'],
              ['cardioMinutes', 'Cardio (min)'],
              ['sleepHours', 'Sleep (h)'],
              ['trainingFrequency', 'Training days/week'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="field">
              {label}
              <input
                className="input"
                type="number"
                step="any"
                value={goals[key] ?? ''}
                onChange={(e) =>
                  patchData((p) => ({
                    ...p,
                    goals: {
                      ...p.goals,
                      [key]: e.target.value === '' ? undefined : Number(e.target.value),
                    },
                  }))
                }
              />
            </label>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="card-label">Export</p>
        <div className="toolbar">
          <button type="button" className="btn sm" onClick={() => exportDaysCsv(data.days)}>
            Export CSV
          </button>
          <button type="button" className="btn sm" onClick={() => exportFullJson(data)}>
            Backup JSON
          </button>
          <button
            type="button"
            className="btn sm"
            onClick={() =>
              exportSummaryPdf(
                'Self Coaching Summary',
                `<h1>Self Coaching</h1><p>${user?.displayName}</p><p>Days logged: ${data.days.length}</p><p>Workouts: ${data.workouts.length}</p>`,
              )
            }
          >
            Print / PDF
          </button>
        </div>
      </div>

      <div className="card">
        <p className="card-label">Danger zone</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (confirm('Reset all data to sample defaults?')) reset()
          }}
        >
          Reset to sample data
        </button>
      </div>
    </div>
  )
}
