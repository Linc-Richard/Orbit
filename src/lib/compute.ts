import { PRIORITY_ORDER, SAVINGS_CATEGORY } from './defaults'
import {
  addDaysKey,
  diffDays,
  lastNMonthKeys,
  lastNDayKeys,
  monthDayKeys,
  monthKeyOf,
  monthShortName,
  startOfWeekKey,
  todayKey,
  weekKeys,
  weekdayNarrow,
} from './date'
import type { AppData, Goal, Habit, Task, Transaction } from './types'

export interface Ratio {
  done: number
  total: number
  pct: number
}

export function ratio(done: number, total: number): Ratio {
  const safeTotal = Math.max(total, 0)
  const safeDone = Math.min(Math.max(done, 0), safeTotal)
  return {
    done: safeDone,
    total: safeTotal,
    pct: safeTotal === 0 ? 0 : (safeDone / safeTotal) * 100,
  }
}

export function average(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

export function activeHabits(habits: Habit[]): Habit[] {
  return habits.filter((habit) => !habit.archived)
}

export function activeGoals(goals: Goal[]): Goal[] {
  return goals.filter((goal) => !goal.archived)
}

export function tasksOn(tasks: Task[], key: string): Task[] {
  return tasks.filter((task) => task.date === key)
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1
    if (a.priority !== b.priority) {
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
    }
    if (a.time && b.time) return a.time.localeCompare(b.time)
    if (a.time) return -1
    if (b.time) return 1
    return a.createdAt.localeCompare(b.createdAt)
  })
}

export function taskStats(tasks: Task[], key: string): Ratio {
  const list = tasksOn(tasks, key)
  return ratio(
    list.filter((task) => task.done).length,
    list.length,
  )
}

export function habitStats(habits: Habit[], key: string): Ratio {
  const list = activeHabits(habits)
  return ratio(
    list.filter((habit) => habit.completions.includes(key)).length,
    list.length,
  )
}

export interface DayCompletion {
  value: number
  task: Ratio
  habit: Ratio
  hasData: boolean
}

export function dayCompletion(
  tasks: Task[],
  habits: Habit[],
  key: string,
): DayCompletion {
  const task = taskStats(tasks, key)
  const habit = habitStats(habits, key)
  const parts: number[] = []
  if (task.total > 0) parts.push(task.pct)
  if (habit.total > 0) parts.push(habit.pct)
  return {
    value: average(parts),
    task,
    habit,
    hasData: parts.length > 0,
  }
}

export interface DayPoint {
  key: string
  label: string
  value: number
  taskPct: number
  habitPct: number
  tasksDone: number
  tasksTotal: number
  habitsDone: number
  habitsTotal: number
}

export function daySeries(
  tasks: Task[],
  habits: Habit[],
  keys: string[],
): DayPoint[] {
  return keys.map((key) => {
    const completion = dayCompletion(tasks, habits, key)
    return {
      key,
      label: weekdayNarrow(key),
      value: completion.value,
      taskPct: completion.task.pct,
      habitPct: completion.habit.pct,
      tasksDone: completion.task.done,
      tasksTotal: completion.task.total,
      habitsDone: completion.habit.done,
      habitsTotal: completion.habit.total,
    }
  })
}

export function recentDaySeries(
  tasks: Task[],
  habits: Habit[],
  days = 14,
): DayPoint[] {
  return daySeries(tasks, habits, lastNDayKeys(days))
}

export interface Streak {
  current: number
  best: number
}

export function habitStreak(habit: Habit, today = todayKey()): Streak {
  const set = new Set(habit.completions)
  let current = 0
  let cursor = set.has(today) ? today : addDaysKey(today, -1)
  while (set.has(cursor)) {
    current += 1
    cursor = addDaysKey(cursor, -1)
  }

  const sorted = [...set].sort()
  let best = 0
  let run = 0
  let previous = ''
  for (const day of sorted) {
    run = previous !== '' && diffDays(previous, day) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }

  return { current, best: Math.max(best, current) }
}

export function weekCount(habit: Habit, key: string): number {
  const set = new Set(habit.completions)
  return weekKeys(key).filter((day) => set.has(day)).length
}

export function habitMonthRatio(habit: Habit, monthKey: string): Ratio {
  const today = todayKey()
  const created = habit.createdAt.slice(0, 10)
  const set = new Set(habit.completions)
  const days = monthDayKeys(monthKey).filter(
    (day) => diffDays(day, today) >= 0 && day >= created,
  )
  return ratio(days.filter((day) => set.has(day)).length, days.length)
}

export function habitMonthSeries(
  habits: Habit[],
  count = 6,
): { key: string; label: string; value: number }[] {
  const list = activeHabits(habits)
  return lastNMonthKeys(count).map((month) => ({
    key: month,
    label: monthShortName(month),
    value: list.length === 0
      ? 0
      : average(list.map((habit) => habitMonthRatio(habit, month).pct)),
  }))
}

export interface WeekPoint {
  key: string
  label: string
  value: number
}

export function weekSeries(
  tasks: Task[],
  habits: Habit[],
  count = 8,
): WeekPoint[] {
  const today = todayKey()
  const currentWeek = startOfWeekKey(today)
  return Array.from({ length: count }, (_, index) => {
    const start = addDaysKey(currentWeek, -7 * (count - 1 - index))
    const days = weekKeys(start).filter((day) => diffDays(day, today) >= 0)
    const values = days.map((day) => dayCompletion(tasks, habits, day).value)
    const startDate = start.slice(8).replace(/^0/, '')
    const month = monthShortName(monthKeyOf(start))
    return {
      key: start,
      label: `${startDate} ${month}`,
      value: average(values),
    }
  })
}

export function monthSeries(
  tasks: Task[],
  habits: Habit[],
  count = 6,
): { key: string; label: string; value: number }[] {
  const today = todayKey()
  return lastNMonthKeys(count).map((month) => {
    const days = monthDayKeys(month).filter(
      (day) => diffDays(day, today) >= 0,
    )
    return {
      key: month,
      label: monthShortName(month),
      value: average(days.map((day) => dayCompletion(tasks, habits, day).value)),
    }
  })
}

export interface Summary {
  income: number
  expense: number
  net: number
  savings: number
}

export function summarizeTransactions(list: Transaction[]): Summary {
  let income = 0
  let expense = 0
  let savings = 0
  for (const entry of list) {
    if (entry.kind === 'income') {
      income += entry.amount
    } else {
      expense += entry.amount
      if (entry.category === SAVINGS_CATEGORY) savings += entry.amount
    }
  }
  return { income, expense, net: income - expense, savings }
}

export function monthTransactions(
  list: Transaction[],
  monthKey: string,
): Transaction[] {
  return list.filter((entry) => monthKeyOf(entry.date) === monthKey)
}

export function transactionsBetween(
  list: Transaction[],
  from: string,
  to: string,
): Transaction[] {
  return list.filter((entry) => entry.date >= from && entry.date <= to)
}

export function currentBalance(list: Transaction[]): number {
  return summarizeTransactions(list).net
}

export function savedThisMonth(list: Transaction[], monthKey: string): number {
  return monthTransactions(list, monthKey)
    .filter(
      (entry) =>
        entry.kind === 'expense' && entry.category === SAVINGS_CATEGORY,
    )
    .reduce((sum, entry) => sum + entry.amount, 0)
}

export function categorySpend(
  list: Transaction[],
  monthKey: string,
): { category: string; amount: number }[] {
  const totals = new Map<string, number>()
  for (const entry of monthTransactions(list, monthKey)) {
    if (entry.kind !== 'expense') continue
    totals.set(entry.category, (totals.get(entry.category) ?? 0) + entry.amount)
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount)
}

export interface CashflowPoint {
  key: string
  label: string
  income: number
  expense: number
  net: number
}

export function monthlyCashflow(
  list: Transaction[],
  count = 6,
): CashflowPoint[] {
  return lastNMonthKeys(count).map((month) => {
    const summary = summarizeTransactions(
      monthTransactions(list, month),
    )
    return {
      key: month,
      label: monthShortName(month),
      income: summary.income,
      expense: summary.expense,
      net: summary.net,
    }
  })
}

export function monthlySavings(
  list: Transaction[],
  count = 6,
): { key: string; label: string; saved: number }[] {
  return lastNMonthKeys(count).map((month) => ({
    key: month,
    label: monthShortName(month),
    saved: savedThisMonth(list, month),
  }))
}

export interface BudgetRow {
  category: string
  budget: number
  spent: number
  pct: number
  over: boolean
  remaining: number
}

export function budgetRows(data: AppData, monthKey: string): BudgetRow[] {
  const spend = new Map<string, number>()
  for (const entry of monthTransactions(data.transactions, monthKey)) {
    if (entry.kind !== 'expense') continue
    spend.set(entry.category, (spend.get(entry.category) ?? 0) + entry.amount)
  }

  return data.expenseCategories
    .map((category) => {
      const budget = data.budgets[category] ?? 0
      const spent = spend.get(category) ?? 0
      return {
        category,
        budget,
        spent,
        pct: budget > 0 ? (spent / budget) * 100 : spent > 0 ? 100 : 0,
        over: budget > 0 && spent > budget,
        remaining: budget - spent,
      }
    })
}

export interface Discipline {
  within: number
  total: number
  pct: number
  overspent: BudgetRow[]
  savings: number
  savingsPct: number
}

export function financialDiscipline(
  data: AppData,
  monthKey: string,
): Discipline {
  const rows = budgetRows(data, monthKey).filter((row) => row.budget > 0)
  const within = rows.filter((row) => row.spent <= row.budget).length
  const savings = savedThisMonth(data.transactions, monthKey)
  return {
    within,
    total: rows.length,
    pct: rows.length === 0 ? 0 : (within / rows.length) * 100,
    overspent: rows.filter((row) => row.over),
    savings,
    savingsPct:
      data.savingsTarget > 0 ? (savings / data.savingsTarget) * 100 : 0,
  }
}

export interface GoalProgress {
  done: number
  total: number
  pct: number
  achieved: boolean
  overdue: boolean
  daysLeft: number
}

export function goalProgress(goal: Goal, today = todayKey()): GoalProgress {
  const total = goal.milestones.length
  const done = goal.milestones.filter((milestone) => milestone.done).length
  const daysLeft = diffDays(today, goal.targetDate)
  return {
    done,
    total,
    pct: total === 0 ? 0 : (done / total) * 100,
    achieved: total > 0 && done === total,
    overdue: daysLeft < 0 && !(total > 0 && done === total),
    daysLeft,
  }
}

export interface GoalStats {
  active: number
  archived: number
  achieved: number
  averagePct: number
}

export function goalStats(goals: Goal[]): GoalStats {
  const active = activeGoals(goals)
  return {
    active: active.length,
    archived: goals.filter((goal) => goal.archived).length,
    achieved: goals.filter((goal) => goalProgress(goal).achieved).length,
    averagePct: average(active.map((goal) => goalProgress(goal).pct)),
  }
}

export function bestStreak(habits: Habit[]): { name: string; current: number } {
  return activeHabits(habits).reduce(
    (top, habit) => {
      const streak = habitStreak(habit)
      return streak.current > top.current
        ? { name: habit.name, current: streak.current }
        : top
    },
    { name: '—', current: 0 },
  )
}

export function weekdayConsistency(
  habits: Habit[],
  tasks: Task[],
  days = 7,
): number {
  const keys = lastNDayKeys(days)
  return average(
    keys.map((key) => dayCompletion(tasks, habits, key).value),
  )
}
