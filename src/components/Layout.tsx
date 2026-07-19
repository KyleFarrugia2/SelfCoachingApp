import type { TabId } from '../types'
import { useApp } from '../context/AppContext'

const TABS: { id: TabId; label: string; short: string }[] = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home' },
  { id: 'tracker', label: 'Daily Tracker', short: 'Track' },
  { id: 'mealplan', label: 'Meal Plan', short: 'Meals' },
  { id: 'training', label: 'Training', short: 'Train' },
  { id: 'timeline', label: 'Timeline', short: 'Time' },
  { id: 'summary', label: 'Weekly Summary', short: 'Week' },
  { id: 'settings', label: 'Settings', short: 'More' },
]

interface Props {
  active: TabId
  onChange: (tab: TabId) => void
  children: React.ReactNode
}

export function Layout({ active, onChange, children }: Props) {
  const { user, saveStatus, logout } = useApp()

  return (
    <div className="layout">
      <header className="topbar">
        <div>
          <p className="brand">Self Coaching</p>
          <p className="user-line">
            {user?.displayName}
            <span className={`save-pill ${saveStatus}`}>
              {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : ''}
            </span>
          </p>
        </div>
        <button type="button" className="btn ghost sm" onClick={logout}>
          Log out
        </button>
      </header>

      <main className="main">{children}</main>

      <nav className="bottom-nav" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav-item ${active === t.id ? 'active' : ''}`}
            onClick={() => onChange(t.id)}
          >
            <span className="nav-short">{t.short}</span>
            <span className="nav-full">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
