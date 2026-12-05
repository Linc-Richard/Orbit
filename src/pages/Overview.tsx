import { useMemo } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  Flame,
  Sparkles,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Progress,
  Ring,
} from '../components/ui'
import { CountUp } from '../components/motion/CountUp'
import { buildCoach } from '../lib/coach'
import { cn } from '../lib/cn'
import {
  activeGoals,
  activeHabits,
  average,
  bestStreak,
  currentBalance,
  dayCompletion,
  daySeries,
  goalProgress,
  habitStreak,
  monthTransactions,
  savedThisMonth,
  sortTasks,
  summarizeTransactions,
  tasksOn,
} from '../lib/compute'
import {
  formatDayLong,
  formatMonth,
  lastNDayKeys,
  monthKeyOf,
  timeLabel,
  todayKey,
  weekdayShort,
} from '../lib/date'
import { HABIT_COLOR_HEX } from '../lib/defaults'
import { formatMoney, formatPercent } from '../lib/format'
import { navigate } from '../lib/router'
import { useData, useStore } from '../store/AppStore'
import type { Habit, Task } from '../lib/types'

export function OverviewPage() {
  const data = useData()
  const { mutate } = useStore()
  const today = todayKey()
  const currency = data.preferences.currency

  const brief = useMemo(() => buildCoach(data), [data])
  const tasks = useMemo(
    () => sortTasks(tasksOn(data.tasks, today)),
    [data.tasks, today],
  )
  const week = useMemo(
    () => daySeries(data.tasks, data.habits, lastNDayKeys(7)),
    [data.tasks, data.habits],
  )
  const habits = activeHabits(data.habits)
  const completion = dayCompletion(data.tasks, data.habits, today)
  const weeklyAverage = average(week.map((point) => point.value))
  const monthConsistency = average(
    daySeries(data.tasks, data.habits, lastNDayKeys(30)).map(
      (point) => point.value,
    ),
  )
  const streakLeader = bestStreak(habits)
  const goals = activeGoals(data.goals).slice(0, 3)
  const month = monthKeyOf(today)
  const monthSummary = summarizeTransactions(
    monthTransactions(data.transactions, month),
  )
  const balance = currentBalance(data.transactions)
  const saved = savedThisMonth(data.transactions, month)
  const savingsPct =
    data.savingsTarget > 0 ? (saved / data.savingsTarget) * 100 : 0

  const toggleTask = (task: Task) => {
    mutate((current) => ({
      ...current,
      tasks: current.tasks.map((entry) =>
        entry.id === task.id
          ? {
              ...entry,
              done: !entry.done,
              completedAt: entry.done ? null : new Date().toISOString(),
            }
          : entry,
      ),
    }))
  }

  const toggleHabit = (habit: Habit) => {
    mutate((current) => ({
      ...current,
      habits: current.habits.map((entry) => {
        if (entry.id !== habit.id) return entry
        const done = entry.completions.includes(today)
        return {
          ...entry,
          completions: done
            ? entry.completions.filter((day) => day !== today)
            : [...entry.completions, today].sort(),
        }
      }),
    }))
  }

  return (
    <div className="space-y-6">
      <section className="focus-panel p-6 sm:p-7">
        <div className="relative z-10 grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <p className="eyebrow">{brief.greeting}</p>
            <h1 className="type-display mt-2 text-[27px] leading-[1.1] text-ink sm:text-[34px]">
              {formatDayLong(today)}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
              {brief.headline}
            </p>
            <p className="mt-3 flex max-w-md items-start gap-2 text-xs leading-relaxed text-muted italic">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
              “{brief.motivation}”
            </p>

            <dl className="mt-6 grid max-w-md grid-cols-3 gap-4 border-t border-line/70 pt-4">
              <div>
                <dt className="text-[10px] tracking-[0.16em] text-faint uppercase">
                  Tasks
                </dt>
                <dd className="numeral mt-1 text-[15px] text-ink">
                  {completion.task.done}
                  <span className="text-faint">/{completion.task.total}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.16em] text-faint uppercase">
                  Habits
                </dt>
                <dd className="numeral mt-1 text-[15px] text-ink">
                  {completion.habit.done}
                  <span className="text-faint">/{completion.habit.total}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.16em] text-faint uppercase">
                  Streak
                </dt>
                <dd className="numeral mt-1 flex items-center gap-1 text-[15px] text-ink">
                  <Flame className="h-3.5 w-3.5 text-gold" />
                  {streakLeader.current === 0
                    ? '—'
                    : `${streakLeader.current}d`}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col items-center gap-5 lg:items-end">
            <Ring value={completion.value} size={148} stroke={10}>
              <CountUp
                value={completion.value}
                format={formatPercent}
                className="numeral text-[34px] leading-none text-ink"
              />
              <span className="mt-1 text-[10px] tracking-[0.18em] text-faint uppercase">
                today
              </span>
            </Ring>
            <Button
              variant="primary"
              onClick={() => navigate('day')}
              className="w-full sm:w-auto"
            >
              Plan the day
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Weekly performance"
            subtitle="Last seven days"
            action={
              <span className="text-xs font-medium text-gold tabular-nums">
                <CountUp value={weeklyAverage} format={formatPercent} /> avg
              </span>
            }
          />
          <div className="mt-5 flex h-32 items-end gap-1.5">
            {week.map((point, index) => (
              <div
                key={point.key}
                className="week-bar-group flex h-full flex-1 items-end"
                title={`${point.label}: ${formatPercent(point.value)}`}
              >
                <div
                  className="week-bar w-full rounded-t-md bg-gold/80"
                  style={{
                    height: `${Math.max(point.value, 3)}%`,
                    animationDelay: `${index * 45}ms`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-1.5">
            {week.map((point) => (
              <span
                key={point.key}
                className="flex-1 text-center text-[10px] text-faint"
              >
                {weekdayShort(point.key).slice(0, 2)}
              </span>
            ))}
          </div>
          <p className="mt-3 flex items-baseline justify-between border-t border-line pt-2.5 text-[11px] text-faint">
            <span>30-day consistency</span>
            <span className="font-medium text-muted tabular-nums">
              <CountUp value={monthConsistency} format={formatPercent} />
            </span>
          </p>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Money snapshot"
            subtitle={formatMonth(month)}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('money')}>
                Open
              </Button>
            }
          />
          <p className="mt-4 text-[10px] tracking-[0.16em] text-faint uppercase">
            Current balance
          </p>
          <CountUp
            value={balance}
            format={(value) => formatMoney(value, currency)}
            className="mt-1 block text-2xl font-semibold tracking-tight text-ink tabular-nums"
          />
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-faint">Income</p>
              <CountUp
                value={monthSummary.income}
                format={(value) => formatMoney(value, currency)}
                className="mt-0.5 block font-medium text-sage tabular-nums"
              />
            </div>
            <div>
              <p className="text-faint">Expenses</p>
              <CountUp
                value={monthSummary.expense}
                format={(value) => formatMoney(value, currency)}
                className="mt-0.5 block font-medium text-gold tabular-nums"
              />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline justify-between text-[11px]">
              <span className="text-muted">Savings this month</span>
              <span className="text-ink tabular-nums">
                <CountUp
                  value={Math.min(savingsPct, 100)}
                  format={formatPercent}
                />
              </span>
            </div>
            <Progress value={savingsPct} tone="sage" className="mt-1.5" />
            <p className="mt-1.5 text-[11px] text-faint">
              {formatMoney(saved, currency)} of{' '}
              {formatMoney(data.savingsTarget, currency)} target
            </p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="min-w-0 p-5 lg:col-span-3">
          <CardHeader
            title="Today's tasks"
            subtitle={`${completion.task.done} of ${completion.task.total} complete`}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('day')}>
                Open My Day
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />
          <div className="mt-4 space-y-1">
            {tasks.slice(0, 6).map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task)}
                className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-elevated focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
                aria-label={`${task.done ? 'Reopen' : 'Complete'} ${task.title}`}
              >
                <span
                  className={cn(
                    'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors',
                    task.done
                      ? 'border-gold bg-gold text-goldink'
                      : 'border-strong text-transparent group-hover:border-gold/60',
                    task.done && 'check-pop',
                  )}
                >
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate text-sm',
                    task.done ? 'text-faint line-through' : 'text-ink',
                  )}
                >
                  {task.title}
                </span>
                {task.priority === 'high' && !task.done ? (
                  <Badge tone="rose">High</Badge>
                ) : null}
                {task.time ? (
                  <span className="shrink-0 text-[11px] text-faint tabular-nums">
                    {timeLabel(task.time)}
                  </span>
                ) : null}
              </button>
            ))}
            {tasks.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-4 w-4" />}
                title="Nothing planned for today"
                description="Add one or two tasks you can realistically finish."
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate('day')}
                  >
                    Add a task
                  </Button>
                }
              />
            ) : null}
          </div>
          {tasks.length > 6 ? (
            <p className="mt-3 text-[11px] text-faint">
              +{tasks.length - 6} more waiting in My Day
            </p>
          ) : null}
        </Card>

        <Card className="min-w-0 p-5 lg:col-span-2">
          <CardHeader
            title="Habits today"
            subtitle={`${completion.habit.done} of ${completion.habit.total} done`}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('habits')}
              >
                Open
              </Button>
            }
          />
          <div className="mt-4 space-y-1">
            {habits.slice(0, 6).map((habit) => {
              const done = habit.completions.includes(today)
              const streak = habitStreak(habit)
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => toggleHabit(habit)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-elevated focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
                  aria-label={`${done ? 'Undo' : 'Complete'} ${habit.name} for today`}
                >
                  <span
                    className={cn(
                      'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border',
                      done && 'check-pop',
                    )}
                    style={{
                      borderColor: done
                        ? HABIT_COLOR_HEX[habit.color]
                        : 'var(--app-line-strong)',
                      background: done
                        ? HABIT_COLOR_HEX[habit.color]
                        : 'transparent',
                    }}
                  >
                    {done ? (
                      <Check
                        className="h-3 w-3 text-goldink"
                        strokeWidth={3}
                      />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate text-sm',
                      done ? 'text-muted' : 'text-ink',
                    )}
                  >
                    {habit.name}
                  </span>
                  {streak.current > 0 ? (
                    <span className="flex shrink-0 items-center gap-1 text-[11px] text-faint">
                      <Flame className="h-3 w-3" />
                      {streak.current}
                    </span>
                  ) : null}
                </button>
              )
            })}
            {habits.length === 0 ? (
              <EmptyState
                icon={<Flame className="h-4 w-4" />}
                title="No habits yet"
                description="Start with one habit you can repeat daily."
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate('habits')}
                  >
                    Create a habit
                  </Button>
                }
              />
            ) : null}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Goals in focus"
            subtitle="Active goals and their progress"
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('goals')}
              >
                Open Goals
              </Button>
            }
          />
          <div className="mt-4 space-y-4">
            {goals.map((goal) => {
              const progress = goalProgress(goal)
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => navigate('goals')}
                  className="block w-full rounded-lg text-left focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 truncate text-sm text-ink">{goal.title}</p>
                    <span className="shrink-0 text-xs text-muted tabular-nums">
                      <CountUp value={progress.pct} format={formatPercent} />
                    </span>
                  </div>
                  <Progress
                    className="mt-2"
                    value={progress.pct}
                    tone={progress.achieved ? 'sage' : 'gold'}
                  />
                  <p className="mt-1.5 text-[11px] text-faint">
                    {progress.done}/{progress.total} milestones ·{' '}
                    {progress.overdue
                      ? 'past the target date'
                      : `${Math.max(0, progress.daysLeft)} days left`}
                  </p>
                </button>
              )
            })}
            {goals.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-4 w-4" />}
                title="No active goals"
                description="Set one short-term goal with three measurable milestones."
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate('goals')}
                  >
                    Create a goal
                  </Button>
                }
              />
            ) : null}
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Your coach"
            subtitle="Grounded in your own data"
            action={<Badge tone="gold">Local rules</Badge>}
          />
          <div className="mt-4 space-y-2.5">
            {brief.messages.slice(0, 3).map((message) => (
              <button
                key={message.id}
                type="button"
                onClick={() => navigate(message.section)}
                className={cn(
                  'w-full rounded-xl border p-3 text-left transition-[transform,background-color,border-color] duration-200 focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none hover:-translate-y-0.5',
                  message.tone === 'attention'
                    ? 'border-rose/25 bg-rose/5 hover:bg-rose/10'
                    : message.tone === 'positive'
                      ? 'border-sage/25 bg-sage/5 hover:bg-sage/10'
                      : 'border-line bg-elevated hover:border-strong',
                )}
              >
                <p className="text-xs font-semibold text-ink">
                  {message.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {message.body}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-gold">
                  {message.cta}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
