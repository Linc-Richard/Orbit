import {
  activeHabits,
  bestStreak,
  financialDiscipline,
  goalProgress,
  habitStats,
  savedThisMonth,
  taskStats,
} from './compute'
import {
  diffDays,
  greeting as timeGreeting,
  lastNDayKeys,
  monthKeyOf,
  todayKey,
} from './date'
import { formatMoney } from './format'
import type { AppData, Section } from './types'

export type CoachTone = 'attention' | 'neutral' | 'positive'

export interface CoachMessage {
  id: string
  tone: CoachTone
  title: string
  body: string
  section: Section
  cta: string
}

export interface CoachBrief {
  greeting: string
  headline: string
  motivation: string
  messages: CoachMessage[]
}

const MOTIVATIONS = [
  'Consistency is quiet. Keep showing up.',
  'You do not need a perfect day — only an honest one.',
  'Small, repeated effort compounds. Trust the process.',
  'Protect your mornings and the rest follows.',
  'Discipline is choosing what you want most over what you want now.',
  'A missed day is data, not a verdict.',
  'Do the next small thing well.',
  'Money clarity is self-respect in practice.',
  'Progress hides inside ordinary days like this one.',
  'Start where you are. Use what you have.',
  'Rest is part of the work, not a reward for it.',
  'The habit is the goal. Outcomes follow.',
]

export function dailyMotivation(key: string): string {
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) % 100_000
  }
  return MOTIVATIONS[hash % MOTIVATIONS.length]
}

function firstName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return 'Friend'
  return trimmed.split(/\s+/)[0]
}

export function buildCoach(
  data: AppData,
  now: Date = new Date(),
): CoachBrief {
  const today = todayKey()
  const currency = data.preferences.currency
  const tasks = taskStats(data.tasks, today)
  const habits = activeHabits(data.habits)
  const habitDay = habitStats(data.habits, today)
  const pendingToday = data.tasks.filter(
    (task) => task.date === today && !task.done,
  )
  const highPriority = pendingToday
    .filter((task) => task.priority === 'high')
    .sort((a, b) => a.time.localeCompare(b.time))

  const messages: CoachMessage[] = []

  if (highPriority.length > 0) {
    const extra =
      highPriority.length > 1
        ? ` ${highPriority.length - 1} more high-priority task${
            highPriority.length > 2 ? 's are' : ' is'
          } also open.`
        : ''
    messages.push({
      id: 'priority',
      tone: 'attention',
      title: 'Your priority is still open',
      body: `“${highPriority[0].title}” is waiting.${extra} Move it first — everything after it gets easier.`,
      section: 'day',
      cta: 'Open My Day',
    })
  }

  const remainingTasks = tasks.total - tasks.done
  if (remainingTasks > 0 && highPriority.length === 0) {
    messages.push({
      id: 'tasks-left',
      tone: 'neutral',
      title: `${remainingTasks} task${remainingTasks === 1 ? '' : 's'} left today`,
      body:
        remainingTasks <= 2
          ? 'You are close. Finish the small ones before the day drifts.'
          : 'Pick the two that matter most and let the rest wait.',
      section: 'day',
      cta: 'Open My Day',
    })
  }

  const habitsLeft = habitDay.total - habitDay.done
  if (habitsLeft > 0) {
    messages.push({
      id: 'habits-left',
      tone: 'neutral',
      title: `${habitsLeft} habit${habitsLeft === 1 ? '' : 's'} still open`,
      body:
        habitsLeft === 1
          ? 'One tick keeps the chain alive. It takes a minute.'
          : 'Two or three ticks would protect the streaks you have built.',
      section: 'habits',
      cta: 'Open Habits',
    })
  }

  const week = lastNDayKeys(7)
  const inconsistent = habits
    .map((habit) => {
      const set = new Set(habit.completions)
      const done = week.filter((day) => set.has(day)).length
      return { habit, done, target: habit.targetPerWeek }
    })
    .filter(
      (entry) =>
        entry.target > 0 &&
        diffDays(entry.habit.createdAt.slice(0, 10), today) >= 7 &&
        entry.done < entry.target * 0.6,
    )
    .sort((a, b) => a.done / a.target - b.done / b.target)

  if (inconsistent.length > 0) {
    const names = inconsistent
      .slice(0, 2)
      .map((entry) => `${entry.habit.name} (${entry.done}/${entry.target})`)
      .join(' and ')
    messages.push({
      id: 'habits-inconsistent',
      tone: 'attention',
      title: 'One habit is slipping',
      body: `${names} this week. If the target is unrealistic right now, lower it for a week instead of abandoning it.`,
      section: 'habits',
      cta: 'Review habits',
    })
  }

  const streak = bestStreak(habits)
  if (streak.current >= 3) {
    messages.push({
      id: 'streak',
      tone: 'positive',
      title: `${streak.current}-day streak on ${streak.name}`,
      body: 'That is the real work — showing up when it is not exciting. Keep the bar low and the chain unbroken.',
      section: 'progress',
      cta: 'See progress',
    })
  }

  const habitsComplete = habitDay.total === 0 || habitDay.done === habitDay.total
  if (tasks.done > 0 && remainingTasks === 0 && habitsComplete) {
    messages.push({
      id: 'day-finished',
      tone: 'positive',
      title: 'Everything planned today is done',
      body: `${tasks.done} task${tasks.done === 1 ? '' : 's'} closed and every habit ticked. That is a finished day — let it be one.`,
      section: 'progress',
      cta: 'See progress',
    })
  }

  const achievedGoals = data.goals.filter(
    (goal) => goalProgress(goal).achieved,
  )
  if (achievedGoals.length > 0) {
    const goal = achievedGoals[achievedGoals.length - 1]
    messages.push({
      id: 'goal-achieved',
      tone: 'positive',
      title: `You finished “${goal.title}”`,
      body: goal.archived
        ? 'It is archived, and the next goal is already better shaped because of it.'
        : 'Every milestone is complete. Archive it to free your attention for the next one.',
      section: 'goals',
      cta: 'Open Goals',
    })
  }

  const periodKey = monthKeyOf(today)
  const discipline = financialDiscipline(data, periodKey)
  if (discipline.overspent.length > 0) {
    const row = discipline.overspent[0]
    messages.push({
      id: 'budget-over',
      tone: 'attention',
      title: `${row.category} is over budget`,
      body: `${formatMoney(row.spent - row.budget, currency)} past the limit this month. Reduce the next spend there instead of resetting the whole budget.`,
      section: 'money',
      cta: 'Open Money',
    })
  } else if (discipline.total > 0 && discipline.within === discipline.total) {
    messages.push({
      id: 'budget-clean',
      tone: 'positive',
      title: 'Every category is within budget',
      body: 'That is financial discipline you can feel. Protect the margin — pads the next month.',
      section: 'money',
      cta: 'Open Money',
    })
  }

  if (data.savingsTarget > 0) {
    const saved = savedThisMonth(data.transactions, periodKey)
    const gap = data.savingsTarget - saved
    if (saved > 0 && gap > 0) {
      messages.push({
        id: 'savings-progress',
        tone: 'neutral',
        title: 'Savings are moving',
        body: `${formatMoney(saved, currency)} set aside, ${formatMoney(gap, currency)} to reach the monthly target.`,
        section: 'money',
        cta: 'Open Money',
      })
    } else if (saved >= data.savingsTarget) {
      messages.push({
        id: 'savings-met',
        tone: 'positive',
        title: 'Monthly savings target met',
        body: 'Anything more this month is a bonus. Keep it out of reach and let it grow.',
        section: 'money',
        cta: 'Open Money',
      })
    }
  }

  if (tasks.total === 0 && habitDay.total === 0) {
    messages.push({
      id: 'empty-day',
      tone: 'neutral',
      title: 'A blank day',
      body: 'Choose one task and one habit. Two small actions are enough to start a good week.',
      section: 'day',
      cta: 'Plan the day',
    })
  }

  if (messages.length === 0) {
    messages.push({
      id: 'steady',
      tone: 'positive',
      title: 'Nothing is asking for attention',
      body: 'The day is clean. Either rest properly, or move one long-term goal forward while it is quiet.',
      section: 'goals',
      cta: 'Open Goals',
    })
  }

  let headline: string
  const remainingHabits = habitDay.total - habitDay.done
  if (tasks.total === 0 && habitDay.total === 0) {
    headline = 'A blank day. Choose what matters and begin.'
  } else if (remainingTasks === 0 && remainingHabits === 0) {
    headline = 'Your day is complete. Rest is part of the plan.'
  } else {
    const segments: string[] = []
    if (remainingTasks > 0) {
      segments.push(`${remainingTasks} task${remainingTasks === 1 ? '' : 's'}`)
    }
    if (remainingHabits > 0) {
      segments.push(`${remainingHabits} habit${remainingHabits === 1 ? '' : 's'}`)
    }
    headline = `${segments.join(' and ')} left today.`
  }

  return {
    greeting: `${timeGreeting(now)}, ${firstName(data.preferences.name)}`,
    headline,
    motivation: dailyMotivation(today),
    messages,
  }
}
