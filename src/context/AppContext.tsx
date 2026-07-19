import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AppData, DayLog, UserAccount } from '../types'
import { todayISO } from '../types'
import { emptyDay } from '../seed'
import {
  getCurrentUser,
  loadData,
  login as storageLogin,
  logout as storageLogout,
  register as storageRegister,
  resetUserData,
  saveData,
  ensureDemoAccount,
} from '../storage'
import { syncTrackerNutritionFromMealPlan } from '../lib/syncNutrition'

type SaveStatus = 'saved' | 'saving' | 'idle'

interface AppContextValue {
  user: UserAccount | null
  data: AppData | null
  saveStatus: SaveStatus
  setData: React.Dispatch<React.SetStateAction<AppData | null>>
  update: <K extends keyof AppData>(key: K, value: AppData[K]) => void
  patchData: (fn: (prev: AppData) => AppData) => void
  getDay: (date?: string) => DayLog
  upsertDay: (day: DayLog) => void
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  loginDemo: () => Promise<void>
  logout: () => void
  reset: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(() => getCurrentUser())
  const [data, setData] = useState<AppData | null>(() => {
    const u = getCurrentUser()
    return u ? loadData(u.id) : null
  })
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')

  useEffect(() => {
    if (!data) return
    document.documentElement.dataset.theme = data.settings.theme
  }, [data?.settings.theme])

  useEffect(() => {
    if (!user || !data) return
    setSaveStatus('saving')
    const t = window.setTimeout(() => {
      saveData(user.id, data)
      setSaveStatus('saved')
    }, 400)
    return () => clearTimeout(t)
  }, [data, user])

  const update = useCallback(<K extends keyof AppData>(key: K, value: AppData[K]) => {
    setData((prev) => {
      if (!prev) return prev
      const next = { ...prev, [key]: value }
      if (key === 'dayPlans' || key === 'foods' || key === 'tracker') {
        return syncTrackerNutritionFromMealPlan(next)
      }
      return next
    })
  }, [])

  const patchData = useCallback((fn: (prev: AppData) => AppData) => {
    setData((prev) => {
      if (!prev) return prev
      const next = fn(prev)
      const mealChanged = next.dayPlans !== prev.dayPlans || next.foods !== prev.foods
      if (mealChanged) return syncTrackerNutritionFromMealPlan(next)
      return next
    })
  }, [])

  const getDay = useCallback(
    (date = todayISO()): DayLog => {
      if (!data) return emptyDay(date)
      return data.days.find((d) => d.date === date) ?? emptyDay(date)
    },
    [data],
  )

  const upsertDay = useCallback((day: DayLog) => {
    setData((prev) => {
      if (!prev) return prev
      const idx = prev.days.findIndex((d) => d.date === day.date)
      const days = [...prev.days]
      if (idx >= 0) days[idx] = day
      else days.push(day)
      return { ...prev, days }
    })
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const u = await storageLogin(email, password)
    setUser(u)
    setData(loadData(u.id))
  }, [])

  const register = useCallback(async (email: string, password: string, name: string) => {
    const u = await storageRegister(email, password, name)
    setUser(u)
    setData(loadData(u.id))
  }, [])

  const loginDemo = useCallback(async () => {
    const u = await ensureDemoAccount()
    setUser(u)
    setData(loadData(u.id))
  }, [])

  const logout = useCallback(() => {
    storageLogout()
    setUser(null)
    setData(null)
  }, [])

  const reset = useCallback(() => {
    if (!user) return
    setData(resetUserData(user.id))
  }, [user])

  const value = useMemo(
    () => ({
      user,
      data,
      saveStatus,
      setData,
      update,
      patchData,
      getDay,
      upsertDay,
      login,
      register,
      loginDemo,
      logout,
      reset,
    }),
    [
      user,
      data,
      saveStatus,
      update,
      patchData,
      getDay,
      upsertDay,
      login,
      register,
      loginDemo,
      logout,
      reset,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp within AppProvider')
  return ctx
}

export function useAppData(): AppData {
  const { data } = useApp()
  if (!data) throw new Error('Not authenticated')
  return data
}
