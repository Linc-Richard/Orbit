export type Priority = 'high' | 'medium' | 'low'

export type HabitColor = 'gold' | 'sage' | 'blue' | 'rose' | 'violet'

export type Section =
  | 'overview'
  | 'day'
  | 'habits'
  | 'goals'
  | 'money'
  | 'progress'
  | 'settings'

export type ThemePreference = 'dark' | 'light' | 'system'

export type CurrencyCode = 'TZS' | 'USD' | 'EUR' | 'GBP' | 'KES'

export type ResolvedTheme = 'dark' | 'light'

export type TransactionKind = 'income' | 'expense'

export type GoalHorizon = 'short' | 'long'

export interface NotificationPrefs {
  dailyReminder: boolean
  habitNudges: boolean
  weeklyReview: boolean
  budgetAlerts: boolean
}

export interface Preferences {
  name: string
  focus: string
  currency: CurrencyCode
  theme: ThemePreference
  notifications: NotificationPrefs
}

export interface Task {
  id: string
  title: string
  notes: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM or empty */
  time: string
  category: string
  priority: Priority
  done: boolean
  createdAt: string
  completedAt: string | null
}

export interface Habit {
  id: string
  name: string
  description: string
  color: HabitColor
  /** Days per week the habit should be done (1-7). */
  targetPerWeek: number
  createdAt: string
  /** YYYY-MM-DD keys on which the habit was completed. */
  completions: string[]
  archived: boolean
}

export interface Milestone {
  id: string
  title: string
  done: boolean
}

export interface Goal {
  id: string
  title: string
  description: string
  horizon: GoalHorizon
  /** YYYY-MM-DD */
  targetDate: string
  milestones: Milestone[]
  archived: boolean
  createdAt: string
}

export interface Transaction {
  id: string
  kind: TransactionKind
  amount: number
  category: string
  note: string
  /** YYYY-MM-DD */
  date: string
  createdAt: string
}

export interface AppData {
  version: number
  tasks: Task[]
  habits: Habit[]
  goals: Goal[]
  transactions: Transaction[]
  expenseCategories: string[]
  budgets: Record<string, number>
  savingsTarget: number
  preferences: Preferences
  updatedAt: string
}
