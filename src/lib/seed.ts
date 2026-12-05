import {
  DEFAULT_EXPENSE_BUDGETS,
  DEFAULT_PREFERENCES,
  DEFAULT_SAVINGS_TARGET,
} from './defaults'
import { addDaysKey, dateKey, parseDateKey, todayKey } from './date'
import { newId } from './id'
import type {
  AppData,
  Goal,
  Habit,
  HabitColor,
  Priority,
  Task,
  Transaction,
} from './types'

/** Deterministic pseudo-random value in [0, 1) so the demo workspace is stable. */
function pseudo(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString()
}

function completionsFor(
  daysBack: number,
  rate: number,
  salt: number,
  today: string,
): string[] {
  const result: string[] = []
  for (let offset = 1; offset <= daysBack; offset += 1) {
    if (pseudo(offset * 7.3 + salt) < rate) {
      result.push(addDaysKey(today, -offset))
    }
  }
  return result
}

function makeHabit(
  name: string,
  description: string,
  color: HabitColor,
  targetPerWeek: number,
  completions: string[],
): Habit {
  return {
    id: newId(),
    name,
    description,
    color,
    targetPerWeek,
    createdAt: isoDaysAgo(42),
    completions: Array.from(new Set(completions)).sort(),
    archived: false,
  }
}

function buildHabits(today: string): Habit[] {
  const reading = completionsFor(45, 0.68, 3, today)
  for (let offset = 1; offset <= 6; offset += 1) {
    reading.push(addDaysKey(today, -offset))
  }

  const exercise = completionsFor(45, 0.52, 11, today)
  const study = completionsFor(45, 0.66, 17, today)
  const saving = completionsFor(45, 0.38, 23, today)
  const earlyRise = completionsFor(45, 0.72, 29, today)

  study.push(today)
  earlyRise.push(today)

  return [
    makeHabit('Reading', 'Twenty pages before sleep.', 'gold', 7, reading),
    makeHabit('Exercise', 'Move for at least thirty minutes.', 'sage', 4, exercise),
    makeHabit('Study', 'One focused learning block.', 'blue', 5, study),
    makeHabit('Save money', 'Move something into savings.', 'violet', 3, saving),
    makeHabit('Wake up early', 'Up before 6:00, no snooze.', 'rose', 6, earlyRise),
  ]
}

function buildTasks(today: string): Task[] {
  const tasks: Task[] = [
    {
      id: newId(),
      title: 'Deep work block: ORBIT roadmap',
      notes: 'Outline what v1 needs and cut everything else.',
      date: today,
      time: '09:00',
      category: 'Work',
      priority: 'high',
      done: true,
      createdAt: isoDaysAgo(1),
      completedAt: isoDaysAgo(0),
    },
    {
      id: newId(),
      title: 'Review the monthly budget',
      notes: 'Check food and transport before spending more.',
      date: today,
      time: '12:30',
      category: 'Finance',
      priority: 'medium',
      done: false,
      createdAt: isoDaysAgo(1),
      completedAt: null,
    },
    {
      id: newId(),
      title: 'Evening walk — 30 minutes',
      notes: '',
      date: today,
      time: '18:00',
      category: 'Health',
      priority: 'low',
      done: false,
      createdAt: isoDaysAgo(1),
      completedAt: null,
    },
    {
      id: newId(),
      title: 'Call Mum',
      notes: '',
      date: today,
      time: '19:30',
      category: 'Personal',
      priority: 'medium',
      done: false,
      createdAt: isoDaysAgo(2),
      completedAt: null,
    },
    {
      id: newId(),
      title: 'Morning planning',
      notes: 'Three priorities, nothing else.',
      date: today,
      time: '07:30',
      category: 'Personal',
      priority: 'medium',
      done: true,
      createdAt: isoDaysAgo(1),
      completedAt: isoDaysAgo(0),
    },
  ]

  const history: {
    title: string
    category: string
    priority: Priority
    time: string
  }[] = [
    { title: 'Team stand-up', category: 'Work', priority: 'medium', time: '09:30' },
    { title: 'Focused work block', category: 'Work', priority: 'high', time: '10:00' },
    { title: 'Read 20 pages', category: 'Study', priority: 'low', time: '20:00' },
    { title: 'Walk 30 minutes', category: 'Health', priority: 'medium', time: '18:00' },
    { title: 'Grocery run', category: 'Errands', priority: 'low', time: '17:00' },
    { title: 'Review budget', category: 'Finance', priority: 'medium', time: '21:00' },
    { title: 'Study session', category: 'Study', priority: 'high', time: '19:00' },
    { title: 'Call family', category: 'Personal', priority: 'low', time: '20:30' },
  ]

  for (let offset = 13; offset >= 1; offset -= 1) {
    const count = 2 + Math.floor(pseudo(offset * 3.1) * 3)
    for (let index = 0; index < count; index += 1) {
      const seed = history[(offset * 5 + index * 3) % history.length]
      const done = pseudo(offset * 11.1 + index * 7.7) > 0.3
      const date = addDaysKey(today, -offset)
      tasks.push({
        id: newId(),
        title: seed.title,
        notes: '',
        date,
        time: seed.time,
        category: seed.category,
        priority: seed.priority,
        done,
        createdAt: isoDaysAgo(offset + 1),
        completedAt: done ? isoDaysAgo(offset) : null,
      })
    }
  }

  return tasks
}

function buildGoals(today: string): Goal[] {
  const goal = (
    title: string,
    description: string,
    horizon: 'short' | 'long',
    targetDate: string,
    milestones: { title: string; done: boolean }[],
    archived = false,
  ): Goal => ({
    id: newId(),
    title,
    description,
    horizon,
    targetDate,
    milestones: milestones.map((milestone) => ({
      id: newId(),
      title: milestone.title,
      done: milestone.done,
    })),
    archived,
    createdAt: isoDaysAgo(38),
  })

  const year = parseDateKey(today).getFullYear()

  return [
    goal(
      'Run 10K without stopping',
      'Build up slowly, protect the knees, and finish the race with a steady pace.',
      'long',
      dateKey(new Date(parseDateKey(today).getTime() + 118 * 86_400_000)),
      [
        { title: 'Run 3 km continuously', done: true },
        { title: 'Run 5 km continuously', done: true },
        { title: 'Run 8 km continuously', done: false },
        { title: 'Complete race day 10K', done: false },
      ],
    ),
    goal(
      'Ship ORBIT v1',
      'A calm, reliable personal operating system that works offline.',
      'short',
      dateKey(new Date(parseDateKey(today).getTime() + 32 * 86_400_000)),
      [
        { title: 'Design system and shell', done: true },
        { title: 'Habits and goals complete', done: false },
        { title: 'Money and analytics complete', done: false },
        { title: 'Polish, test and verify offline', done: false },
      ],
    ),
    goal(
      'Read 12 books this year',
      'One book a month, mostly in the evening.',
      'long',
      `${year}-12-31`,
      [
        { title: 'Read 4 books', done: true },
        { title: 'Read 8 books', done: true },
        { title: 'Read 12 books', done: false },
      ],
    ),
    goal(
      'Build a 30-day journaling streak',
      'Five quiet minutes every night, no exceptions.',
      'short',
      addDaysKey(today, -6),
      [
        { title: 'Write 10 nights in a row', done: true },
        { title: 'Write 20 nights in a row', done: true },
        { title: 'Write 30 nights in a row', done: true },
      ],
      true,
    ),
  ]
}

function keyInMonth(
  monthsAgo: number,
  day: number,
  today: string,
): string {
  const now = parseDateKey(today)
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1)
  const daysInMonth = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0,
  ).getDate()
  const maxDay = monthsAgo === 0 ? now.getDate() : daysInMonth
  const safeDay = Math.max(1, Math.min(day, daysInMonth, maxDay))
  return dateKey(new Date(target.getFullYear(), target.getMonth(), safeDay))
}

function buildTransactions(today: string): Transaction[] {
  const transactions: Transaction[] = []

  const add = (
    monthsAgo: number,
    day: number,
    kind: 'income' | 'expense',
    amount: number,
    category: string,
    note: string,
  ) => {
    const date = keyInMonth(monthsAgo, day, today)
    transactions.push({
      id: newId(),
      kind,
      amount: Math.round(amount),
      category,
      note,
      date,
      createdAt: `${date}T08:00:00.000Z`,
    })
  }

  for (let monthsAgo = 5; monthsAgo >= 0; monthsAgo -= 1) {
    const variance = 1 + (pseudo(monthsAgo + 3.4) - 0.5) * 0.16
    add(monthsAgo, 1, 'income', 1_800_000 * variance, 'Salary', 'Monthly salary')

    if (pseudo(monthsAgo + 9.2) > 0.4) {
      add(
        monthsAgo,
        15,
        'income',
        Math.round((180_000 + pseudo(monthsAgo + 4.1) * 220_000) / 1000) * 1000,
        'Business',
        'Freelance project',
      )
    }

    add(monthsAgo, 2, 'expense', 650_000, 'Rent', 'Apartment rent')
    add(monthsAgo, 3, 'expense', 200_000, 'Savings', 'Transfer to savings')
    add(
      monthsAgo,
      8,
      'expense',
      Math.round((292_000 * variance) / 1000) * 1000,
      'Food',
      'Groceries for the month',
    )
    add(monthsAgo, 6, 'expense', 105_000, 'Transport', 'Commute and fuel')
    add(monthsAgo, 12, 'expense', 85_000, 'Utilities', 'Electricity and water')

    if (pseudo(monthsAgo + 13.7) > 0.35) {
      add(monthsAgo, 22, 'expense', 42_000, 'Health', 'Pharmacy')
    }
    if (pseudo(monthsAgo + 17.3) > 0.45) {
      add(monthsAgo, 18, 'expense', 90_000, 'Education', 'Course materials')
    }
    if (pseudo(monthsAgo + 21.9) > 0.5) {
      add(monthsAgo, 20, 'expense', 28_000, 'Food', 'Lunch with colleagues')
    }
    if (monthsAgo === 0) {
      add(monthsAgo, 4, 'expense', 58_000, 'Transport', 'Ride share top-ups')
      add(monthsAgo, 5, 'expense', 30_000, 'Utilities', 'Data bundle')
    }
  }

  return transactions.sort((a, b) => b.date.localeCompare(a.date))
}

export function createSeedData(): AppData {
  const today = todayKey()

  return {
    version: 1,
    tasks: buildTasks(today),
    habits: buildHabits(today),
    goals: buildGoals(today),
    transactions: buildTransactions(today),
    expenseCategories: Object.keys(DEFAULT_EXPENSE_BUDGETS),
    budgets: { ...DEFAULT_EXPENSE_BUDGETS },
    savingsTarget: DEFAULT_SAVINGS_TARGET,
    preferences: {
      ...DEFAULT_PREFERENCES,
      name: 'Amina',
      focus: 'Show up quietly, every day. Build things that last.',
    },
    updatedAt: new Date().toISOString(),
  }
}

export function createEmptyData(preferences = DEFAULT_PREFERENCES): AppData {
  return {
    version: 1,
    tasks: [],
    habits: [],
    goals: [],
    transactions: [],
    expenseCategories: Object.keys(DEFAULT_EXPENSE_BUDGETS),
    budgets: { ...DEFAULT_EXPENSE_BUDGETS },
    savingsTarget: DEFAULT_SAVINGS_TARGET,
    preferences,
    updatedAt: new Date().toISOString(),
  }
}
