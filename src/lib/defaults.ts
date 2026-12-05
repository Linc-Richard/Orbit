import type {
  CurrencyCode,
  GoalHorizon,
  HabitColor,
  Preferences,
  Priority,
  Section,
  ThemePreference,
} from './types'

export const TASK_CATEGORIES = [
  'Work',
  'Personal',
  'Study',
  'Health',
  'Errands',
  'Finance',
]

export const INCOME_CATEGORIES = ['Salary', 'Business', 'Gift', 'Other']

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Rent',
  'Utilities',
  'Health',
  'Education',
  'Savings',
  'Other',
]

export const SAVINGS_CATEGORY = 'Savings'

export const PRIORITIES: { value: Priority; label: string; hint: string }[] = [
  { value: 'high', label: 'High', hint: 'Must move today' },
  { value: 'medium', label: 'Medium', hint: 'Important, not urgent' },
  { value: 'low', label: 'Low', hint: 'Nice to finish' },
]

export const PRIORITY_ORDER: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

export const HABIT_COLORS: { value: HabitColor; label: string }[] = [
  { value: 'gold', label: 'Gold' },
  { value: 'sage', label: 'Sage' },
  { value: 'blue', label: 'Blue' },
  { value: 'rose', label: 'Rose' },
  { value: 'violet', label: 'Violet' },
]

export const HABIT_COLOR_HEX: Record<HabitColor, string> = {
  gold: 'var(--app-gold)',
  sage: 'var(--app-sage)',
  blue: 'var(--app-blue)',
  rose: 'var(--app-rose)',
  violet: 'var(--app-violet)',
}

export const DEFAULT_EXPENSE_BUDGETS: Record<string, number> = {
  Food: 450_000,
  Transport: 150_000,
  Rent: 650_000,
  Utilities: 120_000,
  Health: 80_000,
  Education: 100_000,
  Savings: 250_000,
  Other: 60_000,
}

export const DEFAULT_SAVINGS_TARGET = 250_000

export const DEFAULT_PREFERENCES: Preferences = {
  name: 'Friend',
  focus: 'One calm, consistent day at a time.',
  currency: 'TZS',
  theme: 'dark',
  notifications: {
    dailyReminder: true,
    habitNudges: true,
    weeklyReview: false,
    budgetAlerts: true,
  },
}

export const CURRENCY_CHOICES: { value: CurrencyCode; label: string }[] = [
  { value: 'TZS', label: 'TZS — Tanzanian Shilling' },
  { value: 'KES', label: 'KES — Kenyan Shilling' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
]

export const THEME_CHOICES: {
  value: ThemePreference
  label: string
  hint: string
}[] = [
  { value: 'dark', label: 'Dark', hint: 'Deep navy, gold accents' },
  { value: 'light', label: 'Light', hint: 'Warm paper, quiet contrast' },
  { value: 'system', label: 'System', hint: 'Follow this device' },
]

export const HORIZON_LABELS: Record<GoalHorizon, string> = {
  short: 'Short-term',
  long: 'Long-term',
}

export const SECTION_META: Record<
  Section,
  { label: string; blurb: string }
> = {
  overview: { label: 'Overview', blurb: 'Your day at a glance' },
  day: { label: 'My Day', blurb: 'Plan the day, one task at a time' },
  habits: { label: 'Habits', blurb: 'Small actions, repeated' },
  goals: { label: 'Goals', blurb: 'What you are building toward' },
  money: { label: 'Money', blurb: 'Clarity on every shilling' },
  progress: { label: 'Progress', blurb: 'Consistency over intensity' },
  settings: { label: 'Settings', blurb: 'Your profile and your data' },
}

export const SECTIONS: Section[] = [
  'overview',
  'day',
  'habits',
  'goals',
  'money',
  'progress',
  'settings',
]
