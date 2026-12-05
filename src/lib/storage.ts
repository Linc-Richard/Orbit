import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_PREFERENCES,
  DEFAULT_SAVINGS_TARGET,
  SAVINGS_CATEGORY,
} from './defaults'
import { todayKey } from './date'
import type { AppData, Preferences } from './types'

export const DATA_VERSION = 1
export const STORAGE_KEY = 'orbit:data:v1'

interface LoadResult {
  data: AppData | null
  error: string | null
}

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return (
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.habits) &&
    Array.isArray(candidate.goals) &&
    Array.isArray(candidate.transactions) &&
    Array.isArray(candidate.expenseCategories) &&
    !!candidate.preferences &&
    typeof candidate.preferences === 'object'
  )
}

export function normalizeData(data: AppData): AppData {
  const preferences = (data.preferences ?? {}) as Partial<Preferences>
  const categories = Array.from(
    new Set([
      ...data.expenseCategories.filter(
        (category) => typeof category === 'string' && category.trim().length > 0,
      ),
      SAVINGS_CATEGORY,
    ]),
  )
  return {
    version: DATA_VERSION,
    tasks: data.tasks.filter(Boolean),
    habits: data.habits.map((habit) => ({
      ...habit,
      completions: Array.isArray(habit.completions) ? habit.completions : [],
    })),
    goals: data.goals.map((goal) => ({
      ...goal,
      milestones: Array.isArray(goal.milestones) ? goal.milestones : [],
    })),
    transactions: data.transactions.filter(
      (entry) => entry && Number.isFinite(entry.amount),
    ),
    expenseCategories: categories.length
      ? categories
      : [...DEFAULT_EXPENSE_CATEGORIES],
    budgets:
      data.budgets && typeof data.budgets === 'object' ? { ...data.budgets } : {},
    savingsTarget:
      typeof data.savingsTarget === 'number' && data.savingsTarget >= 0
        ? data.savingsTarget
        : DEFAULT_SAVINGS_TARGET,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...preferences,
      notifications: {
        ...DEFAULT_PREFERENCES.notifications,
        ...(preferences.notifications ?? {}),
      },
    },
    updatedAt: data.updatedAt ?? new Date().toISOString(),
  }
}

export function loadData(): LoadResult {
  if (typeof window === 'undefined') return { data: null, error: null }
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return {
      data: null,
      error:
        'Local storage is blocked in this browser, so changes cannot be saved after refresh.',
    }
  }
  if (!raw) return { data: null, error: null }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isAppData(parsed)) {
      return {
        data: null,
        error:
          'Saved data was unreadable, so ORBIT started a fresh workspace. Export a backup next time to keep a copy.',
      }
    }
    return { data: normalizeData(parsed), error: null }
  } catch {
    return {
      data: null,
      error:
        'Saved data could not be read, so ORBIT started a fresh workspace.',
    }
  }
}

export interface SaveResult {
  ok: boolean
  error?: string
}

export function saveData(data: AppData): SaveResult {
  if (typeof window === 'undefined') return { ok: false }
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...data, updatedAt: new Date().toISOString() }),
    )
    return { ok: true }
  } catch {
    return {
      ok: false,
      error:
        'ORBIT could not save to this browser (storage may be full or blocked). Export a backup so nothing is lost.',
    }
  }
}

export function clearStoredData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore — the in-memory reset still takes effect.
  }
}

export function downloadFile(
  filename: string,
  content: string,
  type: string,
): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function stamp(): string {
  return todayKey().replace(/-/g, '')
}
