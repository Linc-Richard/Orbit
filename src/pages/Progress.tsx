import { useMemo } from 'react'
import {
  CheckCircle2,
  Flame,
  Repeat2,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Progress,
  StatTile,
} from '../components/ui'
import { CountUp } from '../components/motion/CountUp'
import {
  ConsistencyChart,
  HabitMonthChart,
  ProductivityChart,
} from '../components/Charts'
import {
  activeGoals,
  activeHabits,
  average,
  bestStreak,
  dayCompletion,
  daySeries,
  financialDiscipline,
  goalProgress,
  habitMonthRatio,
  habitMonthSeries,
  habitStreak,
  tasksOn,
  weekCount,
  weekSeries,
} from '../lib/compute'
import {
  formatDayMedium,
  lastNDayKeys as recentKeys,
  monthKeyOf,
  todayKey,
} from '../lib/date'
import { HABIT_COLOR_HEX } from '../lib/defaults'
import { formatMoney, formatPercent } from '../lib/format'
import { navigate } from '../lib/router'
import { useData } from '../store/AppStore'

export function ProgressPage() {
  const data = useData()
  const today = todayKey()
  const currency = data.preferences.currency
  const monthKey = monthKeyOf(today)

  const week = recentKeys(7)
  const month = recentKeys(30)

  const todayScore = dayCompletion(data.tasks, data.habits, today)
  const weekAverage = average(
    week.map((day) => dayCompletion(data.tasks, data.habits, day).value),
  )
  const taskWeekAverage = average(
    week.map((day) => dayCompletion(data.tasks, data.habits, day).task.pct),
  )
  const monthAverage = average(
    month.map((day) => dayCompletion(data.tasks, data.habits, day).value),
  )
  const streakLeader = bestStreak(data.habits)
  const discipline = financialDiscipline(data, monthKey)

  const monthTaskCounts = month.reduce(
    (totals, day) => {
      const dayTasks = tasksOn(data.tasks, day)
      return {
        done: totals.done + dayTasks.filter((task) => task.done).length,
        total: totals.total + dayTasks.length,
      }
    },
    { done: 0, total: 0 },
  )
  const monthTaskPct =
    monthTaskCounts.total === 0
      ? 0
      : (monthTaskCounts.done / monthTaskCounts.total) * 100

  const productivity = useMemo(
    () => daySeries(data.tasks, data.habits, recentKeys(14)),
    [data.tasks, data.habits],
  )
  const weeklyConsistency = useMemo(
    () => weekSeries(data.tasks, data.habits, 8),
    [data.tasks, data.habits],
  )
  const monthHabits = useMemo(
    () => habitMonthSeries(data.habits, 6),
    [data.habits],
  )
  const habits = activeHabits(data.habits)
  const goals = activeGoals(data.goals)

  const passedGoalCount = data.goals.filter(
    (goal) => goalProgress(goal).achieved,
  ).length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Consistency, not intensity"
        description="A calm scoreboard built from what you actually did. It rewards steady effort and never punishes a single missed day."
        actions={
          <Button variant="subtle" onClick={() => navigate('habits')}>
            <Repeat2 className="h-4 w-4" />
            Review habits
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile
          label="Today"
          value={
            <CountUp value={todayScore.value} format={formatPercent} />
          }
          hint={`${todayScore.task.done}/${todayScore.task.total} tasks · ${todayScore.habit.done}/${todayScore.habit.total} habits`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatTile
          label="7-day average"
          value={<CountUp value={weekAverage} format={formatPercent} />}
          hint={`Tasks at ${formatPercent(taskWeekAverage)} over 7 days`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="blue"
        />
        <StatTile
          label="30-day average"
          value={<CountUp value={monthAverage} format={formatPercent} />}
          hint="The trend that matters"
          icon={<TrendingUp className="h-4 w-4" />}
          tone="violet"
        />
        <StatTile
          label="Task completion"
          value={<CountUp value={monthTaskPct} format={formatPercent} />}
          hint={`${monthTaskCounts.done} of ${monthTaskCounts.total} tasks in 30 days`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="gold"
        />
        <StatTile
          label="Best current streak"
          value={streakLeader.current === 0 ? '—' : `${streakLeader.current}d`}
          hint={streakLeader.current === 0 ? 'Start a streak today' : streakLeader.name}
          icon={<Flame className="h-4 w-4" />}
          tone="sage"
        />
        <StatTile
          label="Financial discipline"
          value={
            discipline.total === 0 ? (
              '—'
            ) : (
              <CountUp value={discipline.pct} format={formatPercent} />
            )
          }
          hint={
            discipline.total === 0
              ? 'Set budgets to track this'
              : `${discipline.within} of ${discipline.total} categories within budget`
          }
          icon={<Wallet className="h-4 w-4" />}
          tone={discipline.pct >= 80 ? 'sage' : 'rose'}
        />
      </div>

      <Card className="p-5">
        <CardHeader
          title="Daily productivity"
          subtitle="Task and habit completion over the last fourteen days"
          action={
            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-gold" />
                Tasks
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sage" />
                Habits
              </span>
            </div>
          }
        />
        <div className="mt-4">
          <ProductivityChart data={productivity} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-faint">
          <span>
            Today: {formatDayMedium(today)} ·{' '}
            {formatPercent(todayScore.value)} complete
          </span>
          <span>Missing a day lowers a number, never your worth.</span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Weekly consistency"
            subtitle="Average completion for each of the last eight weeks"
          />
          <div className="mt-4">
            <ConsistencyChart data={weeklyConsistency} />
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Monthly habit completion"
            subtitle="How much of each habit you completed per month"
          />
          <div className="mt-4">
            <HabitMonthChart data={monthHabits} />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Goal achievement"
            subtitle="Milestones completed on active goals"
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
                <div key={goal.id}>
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="min-w-0 truncate text-ink">{goal.title}</span>
                    <span className="shrink-0 text-muted tabular-nums">
                      {formatPercent(progress.pct)}
                    </span>
                  </div>
                  <Progress
                    value={progress.pct}
                    tone={progress.achieved ? 'sage' : 'gold'}
                    className="mt-1.5"
                  />
                  <p className="mt-1 text-[11px] text-faint">
                    {progress.done}/{progress.total} milestones ·{' '}
                    {progress.achieved
                      ? 'every milestone complete'
                      : progress.overdue
                        ? 'past the target date'
                        : `${progress.daysLeft} days left`}
                  </p>
                </div>
              )
            })}
            {goals.length === 0 ? (
              <EmptyState
                icon={<Target className="h-4 w-4" />}
                title="No active goals"
                description="A goal with three milestones gives this section something real to measure."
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
            {passedGoalCount > 0 ? (
              <p className="rounded-xl border border-sage/25 bg-sage/5 px-3 py-2 text-[11px] text-sage">
                {passedGoalCount} goal{passedGoalCount === 1 ? '' : 's'} with
                every milestone complete. Archive{' '}
                {passedGoalCount === 1 ? 'it' : 'them'} when you are ready.
              </p>
            ) : null}
          </div>
        </Card>

        <Card className="min-w-0 p-5">
          <CardHeader
            title="Habit streaks"
            subtitle="Current run, best run, and 30-day completion"
          />
          {habits.length === 0 ? (
            <EmptyState
              className="mt-4"
              icon={<Flame className="h-4 w-4" />}
              title="No habits to measure"
              description="Streaks appear once you are tracking at least one habit."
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
          ) : (
            <>
            <div className="mt-4 space-y-3 md:hidden">
              {habits.map((habit) => {
                const streak = habitStreak(habit)
                const monthRatio = habitMonthRatio(habit, monthKey)
                const week = weekCount(habit, today)
                return (
                  <div
                    key={habit.id}
                    className="border-t border-line pt-3 first:border-t-0 first:pt-0"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: HABIT_COLOR_HEX[habit.color] }}
                      />
                      <span className="min-w-0 truncate text-xs text-ink">
                        {habit.name}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      <div>
                        <p className="text-[9px] tracking-wide text-faint uppercase">
                          Now
                        </p>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">
                          {streak.current}d
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] tracking-wide text-faint uppercase">
                          Best
                        </p>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">
                          {streak.best}d
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] tracking-wide text-faint uppercase">
                          30 days
                        </p>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">
                          {formatPercent(monthRatio.pct)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] tracking-wide text-faint uppercase">
                          This week
                        </p>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">
                          {week}/{habit.targetPerWeek}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] tracking-wide text-faint uppercase">
                    <th className="pb-2 font-medium">Habit</th>
                    <th className="pb-2 font-medium">Current</th>
                    <th className="pb-2 font-medium">Best</th>
                    <th className="pb-2 font-medium">30 days</th>
                    <th className="pb-2 text-right font-medium">Week</th>
                  </tr>
                </thead>
                <tbody>
                  {habits.map((habit) => {
                    const streak = habitStreak(habit)
                    const monthRatio = habitMonthRatio(habit, monthKey)
                    const week = weekCount(habit, today)
                    return (
                      <tr key={habit.id} className="border-t border-line">
                        <td className="py-2 pr-2">
                          <span className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{
                                background: HABIT_COLOR_HEX[habit.color],
                              }}
                            />
                            <span className="truncate text-ink">
                              {habit.name}
                            </span>
                          </span>
                        </td>
                        <td className="py-2 text-muted tabular-nums">
                          {streak.current}d
                        </td>
                        <td className="py-2 text-muted tabular-nums">
                          {streak.best}d
                        </td>
                        <td className="py-2 text-muted tabular-nums">
                          {formatPercent(monthRatio.pct)}
                        </td>
                        <td className="py-2 text-right text-muted tabular-nums">
                          {week}/{habit.targetPerWeek}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <CardHeader
          title="How this is measured"
          subtitle="No points, no coins, no streaks you can buy"
        />
        <div className="mt-3 grid gap-3 text-xs leading-relaxed text-muted sm:grid-cols-3">
          <p>
            Daily completion combines your tasks for the day with your active
            habits, so a quiet day with one important task still counts.
          </p>
          <p>
            Financial discipline is the share of budgeted categories you stayed
            within this month. It moves with real spending, not guesses.
          </p>
          <p>
            A missed habit reduces a percentage — it never resets your worth.
            The trend across days is the signal, not any single day.
          </p>
        </div>
        <p className="mt-4 text-[11px] text-faint">
          Currently saving {formatMoney(discipline.savings, currency)} of{' '}
          {formatMoney(data.savingsTarget, currency)} this month.
        </p>
      </Card>
    </div>
  )
}
