import type { TabId } from '../types'
import { useApp } from '../context/AppContext'

const TABS: { id: TabId; label: string; short: string; mark: string }[] = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home', mark: 'H' },
  { id: 'tracker', label: 'Daily Tracker', short: 'Track', mark: 'T' },
  { id: 'mealplan', label: 'Meal Plan', short: 'Meals', mark: 'M' },
  { id: 'training', label: 'Training', short: 'Train', mark: 'W' },
  { id: 'timeline', label: 'Timeline', short: 'Time', mark: 'L' },
  { id: 'summary', label: 'Weekly Summary', short: 'Week', mark: 'S' },
  { id: 'settings', label: 'Settings', short: 'More', mark: '···' },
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
        <div className="topbar-left">
          <p className="brand">Self Coaching</p>
          <p className="user-line">
            <span className="user-name">{user?.displayName}</span>
            <span className={`save-pill ${saveStatus}`}>
              {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : ''}
            </span>
          </p>
        </div>
        <button type="button" className="btn ghost sm logout-btn" onClick={logout}>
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
            aria-current={active === t.id ? 'page' : undefined}
          >
            <span className="nav-mark" aria-hidden>
              {t.mark}
            </span>
            <span className="nav-short">{t.short}</span>
            <span className="nav-full">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
