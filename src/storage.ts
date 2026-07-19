import type { AppData, UserAccount } from './types'
import { createSeedData, createTrackerSeed } from './seed'
import { ensureEndlessWeeks, rebaseTrackerToStart } from './lib/tracker'
import { syncTrackerNutritionFromMealPlan } from './lib/syncNutrition'
import { uid } from './types'

const USERS_KEY = 'sc-users-v2'
const SESSION_KEY = 'sc-session-v2'
const dataKey = (userId: string) => `sc-data-v2-${userId}`

async function hashPassword(password: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function listUsers(): UserAccount[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]') as UserAccount[]
  } catch {
    return []
  }
}

function saveUsers(users: UserAccount[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function getSessionUserId(): string | null {
  return localStorage.getItem(SESSION_KEY)
}

export function setSession(userId: string | null) {
  if (userId) localStorage.setItem(SESSION_KEY, userId)
  else localStorage.removeItem(SESSION_KEY)
}

export async function register(
  email: string,
  password: string,
  displayName: string,
): Promise<UserAccount> {
  const users = listUsers()
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('An account with this email already exists.')
  }
  const user: UserAccount = {
    id: uid(),
    email: email.trim(),
    displayName: displayName.trim() || email.split('@')[0]!,
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  }
  users.push(user)
  saveUsers(users)
  const data = createSeedData()
  saveData(user.id, data)
  setSession(user.id)
  return user
}

export async function login(email: string, password: string): Promise<UserAccount> {
  const users = listUsers()
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
  if (!user) throw new Error('Invalid email or password.')
  const hash = await hashPassword(password)
  if (hash !== user.passwordHash) throw new Error('Invalid email or password.')
  setSession(user.id)
  return user
}

export function logout() {
  setSession(null)
}

export function getCurrentUser(): UserAccount | null {
  const id = getSessionUserId()
  if (!id) return null
  return listUsers().find((u) => u.id === id) ?? null
}

function migrate(data: AppData & { tracker?: AppData['tracker'] }): AppData {
  let next = data as AppData

  // Fix foods that were seeded with per-100g macros but per100g:false (e.g. olive oil → 14k kcal bug)
  if (next.foods?.length) {
    next = {
      ...next,
      foods: next.foods.map((f) => {
        const name = f.name.toLowerCase()
        if (
          (name.includes('olive oil') || name.includes('oil')) &&
          !f.per100g &&
          (f.perUnit.f >= 90 || f.perUnit.kcal >= 800)
        ) {
          return { ...f, per100g: true, unitLabel: f.unitLabel || 'g' }
        }
        return f
      }),
    }
  }

  if (!next.tracker) {
    next = {
      ...next,
      tracker: createTrackerSeed(),
      version: Math.max(next.version || 0, 4),
    }
  } else {
    const first = next.tracker.weeks[0]?.days[0]?.date
    if (!first || first !== '07/27/2026') {
      next = {
        ...next,
        tracker: ensureEndlessWeeks(rebaseTrackerToStart(next.tracker), 12),
        version: Math.max(next.version || 0, 4),
      }
    } else {
      next = {
        ...next,
        tracker: ensureEndlessWeeks(next.tracker, 12),
      }
    }
  }
  return syncTrackerNutritionFromMealPlan(next)
}

export function loadData(userId: string): AppData {
  try {
    const raw = localStorage.getItem(dataKey(userId))
    if (raw) {
      const data = migrate(JSON.parse(raw) as AppData)
      saveData(userId, data)
      return data
    }
  } catch {
    /* fallthrough */
  }
  const data = createSeedData()
  saveData(userId, data)
  return data
}

export function saveData(userId: string, data: AppData) {
  localStorage.setItem(dataKey(userId), JSON.stringify(data))
}

export function resetUserData(userId: string): AppData {
  const data = createSeedData()
  saveData(userId, data)
  return data
}

export async function ensureDemoAccount(): Promise<UserAccount> {
  const email = 'demo@selfcoaching.app'
  const existing = listUsers().find((u) => u.email === email)
  if (existing) {
    setSession(existing.id)
    if (!localStorage.getItem(dataKey(existing.id))) {
      saveData(existing.id, createSeedData())
    }
    return existing
  }
  return register(email, 'demo1234', 'Demo Athlete')
}
