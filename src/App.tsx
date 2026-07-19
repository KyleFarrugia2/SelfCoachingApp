import { useState } from 'react'
import { AppProvider, useApp } from './context/AppContext'
import { Layout } from './components/Layout'
import { AuthView } from './views/AuthView'
import { DashboardView } from './views/DashboardView'
import { TrackerView } from './views/TrackerView'
import { MealPlanView } from './views/MealPlanView'
import { TrainingView } from './views/TrainingView'
import { TimelineView } from './views/TimelineView'
import { WeeklySummaryView } from './views/WeeklySummaryView'
import { SettingsView } from './views/SettingsView'
import type { TabId } from './types'
import './App.css'

function Shell() {
  const { user, data } = useApp()
  const [tab, setTab] = useState<TabId>('dashboard')

  if (!user || !data) return <AuthView />

  return (
    <Layout active={tab} onChange={setTab}>
      {tab === 'dashboard' && <DashboardView onNavigate={setTab} />}
      {tab === 'tracker' && <TrackerView />}
      {tab === 'mealplan' && <MealPlanView />}
      {tab === 'training' && <TrainingView />}
      {tab === 'timeline' && <TimelineView />}
      {tab === 'summary' && <WeeklySummaryView />}
      {tab === 'settings' && <SettingsView />}
    </Layout>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
