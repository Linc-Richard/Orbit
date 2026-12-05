import { useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Plus,
  Repeat2,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Modal,
  PageHeader,
  Select,
  StatTile,
  TextArea,
  TextInput,
} from '../components/ui'
import { useToast } from '../components/Toast'
import { Celebration } from '../components/motion/Celebration'
import { CountUp } from '../components/motion/CountUp'
import { cn } from '../lib/cn'
import { useCelebration } from '../lib/motion'
import {
  activeHabits,
  average,
  bestStreak,
  dayCompletion,
  habitStats,
  habitStreak,
  weekCount,
} from '../lib/compute'
import {
  addDaysKey,
  addMonthsKey,
  diffDays,
  formatDayMedium,
  formatDayNumeric,
  formatMonth,
  lastNDayKeys,
  monthDayKeys,
  monthKeyOf,
  startOfWeekKey,
  todayKey,
  weekdayIndex,
  weekdayNarrow,
  weekKeys,
} from '../lib/date'
import { HABIT_COLORS, HABIT_COLOR_HEX } from '../lib/defaults'
import { formatPercent } from '../lib/format'
import { newId } from '../lib/id'
import { useData, useStore } from '../store/AppStore'
import type { Habit, HabitColor } from '../lib/types'

interface HabitFormValues {
  name: string
  description: string
  color: HabitColor
  targetPerWeek: number
}

function HabitFormModal({
  initial,
  onClose,
  onSubmit,
}: {
  initial: Habit | null
  onClose: () => void
  onSubmit: (values: HabitFormValues) => void
}) {
  const [values, setValues] = useState<HabitFormValues>(() =>
    initial
      ? {
          name: initial.name,
          description: initial.description,
          color: initial.color,
          targetPerWeek: initial.targetPerWeek,
        }
      : {
          name: '',
          description: '',
          color: 'gold',
          targetPerWeek: 7,
        },
  )
  const [error, setError] = useState('')

  const submit = () => {
    if (!values.name.trim()) {
      setError('Give this habit a short, clear name.')
      return
    }
    onSubmit({
      ...values,
      name: values.name.trim(),
      description: values.description.trim(),
    })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit habit' : 'New habit'}
      description="A habit you can repeat on an ordinary day."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            {initial ? 'Save changes' : 'Create habit'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label="Name"
          error={
            error === 'Give this habit a short, clear name.' ? error : undefined
          }
        >
          <TextInput
            value={values.name}
            autoFocus
            invalid={!values.name.trim() && Boolean(error)}
            placeholder="Read twenty pages"
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                submit()
              }
            }}
          />
        </Field>

        <Field label="Description" hint="Why this habit matters, in one line.">
          <TextArea
            value={values.description}
            placeholder="A quiet start to the evening."
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
          />
        </Field>

        <Field label="Colour">
          <div className="flex flex-wrap gap-2">
            {HABIT_COLORS.map((color) => {
              const active = values.color === color.value
              return (
                <button
                  key={color.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setValues((current) => ({
                      ...current,
                      color: color.value,
                    }))
                  }
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                    active
                      ? 'border-gold/50 bg-goldsoft text-ink'
                      : 'border-line bg-elevated text-muted hover:text-ink',
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: HABIT_COLOR_HEX[color.value] }}
                  />
                  {color.label}
                </button>
              )
            })}
          </div>
        </Field>

        <Field
          label="Target per week"
          hint="How many days a week this habit should happen."
        >
          <Select
            value={String(values.targetPerWeek)}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                targetPerWeek: Number(event.target.value),
              }))
            }
          >
            {[1, 2, 3, 4, 5, 6, 7].map((days) => (
              <option key={days} value={days}>
                {days} day{days === 1 ? '' : 's'} a week
              </option>
            ))}
          </Select>
        </Field>

        {error && error !== 'Give this habit a short, clear name.' ? (
          <p className="text-xs text-rose">{error}</p>
        ) : null}
      </div>
    </Modal>
  )
}

function lastNDaysRatio(habit: Habit, days: number, today: string) {
  const keys = lastNDayKeys(days, today).filter(
    (day) => day >= habit.createdAt.slice(0, 10),
  )
  const set = new Set(habit.completions)
  const done = keys.filter((day) => set.has(day)).length
  return {
    done,
    total: keys.length,
    pct: keys.length === 0 ? 0 : (done / keys.length) * 100,
  }
}

function HabitCard({
  habit,
  today,
  onToggleToday,
  onEdit,
  onDelete,
}: {
  habit: Habit
  today: string
  onToggleToday: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const streak = habitStreak(habit, today)
  const month = lastNDaysRatio(habit, 30, today)
  const doneToday = habit.completions.includes(today)
  const history = lastNDayKeys(28, today)
  const set = new Set(habit.completions)

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: HABIT_COLOR_HEX[habit.color] }}
            />
            <p className="truncate text-sm font-medium text-ink">
              {habit.name}
            </p>
          </div>
          {habit.description ? (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {habit.description}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-1">
          <IconButton label={`Edit ${habit.name}`} onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Delete ${habit.name}`}
            className="hover:text-rose"
            onClick={onDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px] tracking-wide text-faint uppercase">
            Streak
          </p>
          <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-ink tabular-nums">
            <Flame className="h-3.5 w-3.5 text-gold" />
            {streak.current}
            <span className="text-[11px] font-normal text-faint">
              / best {streak.best}
            </span>
          </p>
        </div>
        <div>
          <p className="text-[10px] tracking-wide text-faint uppercase">
            30 days
          </p>
          <p className="mt-1 text-sm font-semibold text-ink tabular-nums">
            {formatPercent(month.pct)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-1"
          aria-label={`Last 28 days of ${habit.name}`}
        >
          {history.map((day) => (
            <span
              key={day}
              title={`${formatDayMedium(day)} — ${
                set.has(day) ? 'completed' : 'missed'
              }`}
              className="h-2 w-2 rounded-sm"
              style={{
                background: set.has(day)
                  ? HABIT_COLOR_HEX[habit.color]
                  : 'var(--app-line)',
              }}
            />
          ))}
        </div>
        <Button
          size="sm"
          variant={doneToday ? 'subtle' : 'primary'}
          onClick={onToggleToday}
        >
          {doneToday ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Done today
            </>
          ) : (
            'Mark today'
          )}
        </Button>
      </div>
    </Card>
  )
}

function HabitDayToggle({
  habit,
  day,
  today,
  onToggle,
  fluid = false,
}: {
  habit: Habit
  day: string
  today: string
  onToggle: (habit: Habit, day: string) => void
  fluid?: boolean
}) {
  const done = habit.completions.includes(day)
  const future = diffDays(day, today) > 0
  return (
    <button
      type="button"
      disabled={future}
      aria-label={`${done ? 'Undo' : 'Mark'} ${habit.name} on ${formatDayMedium(day)}`}
      aria-pressed={done}
      onClick={() => onToggle(habit, day)}
      className={cn(
        'flex items-center justify-center rounded-md border transition-colors focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
        fluid ? 'h-8 w-full' : 'mx-auto h-6 w-6',
        done
          ? 'border-transparent text-goldink'
          : future
            ? 'cursor-not-allowed border-line/60 text-transparent'
            : 'border-line text-transparent hover:border-gold/60',
        day === today && !done ? 'ring-1 ring-gold/30' : '',
      )}
      style={done ? { background: HABIT_COLOR_HEX[habit.color] } : undefined}
    >
      <Check
        className={cn('h-3 w-3', done && 'check-pop')}
        strokeWidth={3}
      />
    </button>
  )
}

export function HabitsPage() {
  const data = useData()
  const { mutate } = useStore()
  const { push } = useToast()
  const today = todayKey()

  const [weekOffset, setWeekOffset] = useState(0)
  const [month, setMonth] = useState(monthKeyOf(today))
  const [editor, setEditor] = useState<{ habit: Habit | null } | null>(null)
  const [deleting, setDeleting] = useState<Habit | null>(null)

  const habits = activeHabits(data.habits)

  const weekBase = addDaysKey(startOfWeekKey(today), weekOffset * 7)
  const weekDays = weekKeys(weekBase)

  const todayStats = habitStats(data.habits, today)
  const allDone = todayStats.total > 0 && todayStats.done === todayStats.total
  const celebrate = useCelebration(allDone)
  const streakLeader = bestStreak(data.habits)
  const weekAverage = average(
    lastNDayKeys(7, today).map(
      (day) => dayCompletion(data.tasks, data.habits, day).habit.pct,
    ),
  )

  const monthDays = monthDayKeys(month)
  const leading = (weekdayIndex(`${month}-01`) + 6) % 7
  const isCurrentMonth = month >= monthKeyOf(today)

  const toggleHabitOn = (habit: Habit, day: string) => {
    if (diffDays(day, today) > 0) return
    mutate((current) => ({
      ...current,
      habits: current.habits.map((entry) => {
        if (entry.id !== habit.id) return entry
        const done = entry.completions.includes(day)
        return {
          ...entry,
          completions: done
            ? entry.completions.filter((value) => value !== day)
            : [...entry.completions, day].sort(),
        }
      }),
    }))
  }

  const handleSubmit = (values: HabitFormValues) => {
    if (editor?.habit) {
      const id = editor.habit.id
      mutate((current) => ({
        ...current,
        habits: current.habits.map((entry) =>
          entry.id === id ? { ...entry, ...values } : entry,
        ),
      }))
      push({
        title: 'Habit updated',
        description: values.name,
        variant: 'success',
      })
      return
    }
    mutate((current) => ({
      ...current,
      habits: [
        ...current.habits,
        {
          id: newId(),
          ...values,
          createdAt: new Date().toISOString(),
          completions: [],
          archived: false,
        },
      ],
    }))
    push({
      title: 'Habit created',
      description: 'Mark it today to start the streak.',
      variant: 'success',
    })
  }

  const removeHabit = () => {
    if (!deleting) return
    const name = deleting.name
    mutate((current) => ({
      ...current,
      habits: current.habits.filter((entry) => entry.id !== deleting.id),
    }))
    push({
      title: 'Habit deleted',
      description: `${name} and its history were removed.`,
      variant: 'info',
    })
    setDeleting(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Habits"
        title="Small actions, repeated"
        description="Track the habits that quietly build the person you are becoming. Missing a day is data, not failure."
        actions={
          <Button variant="primary" onClick={() => setEditor({ habit: null })}>
            <Plus className="h-4 w-4" />
            New habit
          </Button>
        }
      />

      {celebrate ? (
        <Celebration
          title="Every habit is done today"
          detail={`${todayStats.total} of ${todayStats.total} ticked. That is consistency, not luck — let the day close clean.`}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Today"
          value={
            <CountUp value={todayStats.pct} format={formatPercent} />
          }
          hint={`${todayStats.done} of ${todayStats.total} habits`}
          icon={<Repeat2 className="h-4 w-4" />}
        />
        <StatTile
          label="Active habits"
          value={habits.length}
          hint="Being tracked right now"
          icon={<Flame className="h-4 w-4" />}
          tone="blue"
        />
        <StatTile
          label="Best streak"
          value={streakLeader.current === 0 ? '—' : `${streakLeader.current}d`}
          hint={streakLeader.current === 0 ? 'Start one today' : streakLeader.name}
          icon={<Flame className="h-4 w-4" />}
          tone="sage"
        />
        <StatTile
          label="          7-day consistency"
          value={<CountUp value={weekAverage} format={formatPercent} />}
          hint="Across every habit"
          icon={<Check className="h-4 w-4" />}
          tone="violet"
        />
      </div>

      {habits.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={<Repeat2 className="h-4 w-4" />}
            title="No habits yet"
            description="Start with one habit you can repeat on a normal day — reading, walking, or saving a little money."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => setEditor({ habit: null })}
              >
                Create your first habit
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="min-w-0 p-5 lg:col-span-3">
              <CardHeader
                title="Weekly check-in"
                subtitle={`${formatDayNumeric(weekDays[0])} – ${formatDayNumeric(weekDays[6])}`}
                action={
                  <div className="flex items-center gap-1">
                    <IconButton
                      label="Previous week"
                      onClick={() => setWeekOffset((offset) => offset - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label="Next week"
                      disabled={weekOffset >= 0}
                      onClick={() =>
                        setWeekOffset((offset) => Math.min(0, offset + 1))
                      }
                    >
                      <ChevronRight className="h-4 w-4" />
                    </IconButton>
                  </div>
                }
              />
              <div className="mt-4 md:hidden">
                <div className="grid grid-cols-7 gap-1.5 text-center text-[9px] tracking-wide text-faint uppercase">
                  {weekDays.map((day) => (
                    <span key={day}>
                      {weekdayNarrow(day)}
                      <span className="mt-0.5 block text-[9px] text-faint normal-case">
                        {Number(day.slice(8))}
                      </span>
                    </span>
                  ))}
                </div>
                <div className="mt-2 space-y-3">
                  {habits.map((habit) => (
                    <div key={habit.id}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              background: HABIT_COLOR_HEX[habit.color],
                            }}
                          />
                          <span className="truncate text-xs text-ink">
                            {habit.name}
                          </span>
                        </span>
                        <span
                          className={cn(
                            'shrink-0 text-[11px] tabular-nums',
                            weekCount(habit, weekBase) >= habit.targetPerWeek
                              ? 'text-sage'
                              : 'text-muted',
                          )}
                        >
                          {weekCount(habit, weekBase)}/{habit.targetPerWeek}
                        </span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
                        {weekDays.map((day) => (
                          <HabitDayToggle
                            key={day}
                            habit={habit}
                            day={day}
                            today={today}
                            onToggle={toggleHabitOn}
                            fluid
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 hidden overflow-x-auto md:block">
                <div className="min-w-[340px]">
                  <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,1.75rem)_2.5rem] items-end gap-1.5 text-[10px] tracking-wide text-faint uppercase xl:grid-cols-[minmax(0,1fr)_repeat(7,2rem)_2.75rem]">
                    <span>Habit</span>
                    {weekDays.map((day) => (
                      <span key={day} className="text-center">
                        {weekdayNarrow(day)}
                        <span className="mt-0.5 block text-[9px] text-faint normal-case">
                          {Number(day.slice(8))}
                        </span>
                      </span>
                    ))}
                    <span className="text-right">Week</span>
                  </div>
                  {habits.map((habit) => (
                    <div
                      key={habit.id}
                      className="grid grid-cols-[minmax(0,1fr)_repeat(7,1.75rem)_2.5rem] items-center gap-1.5 border-t border-line py-2 xl:grid-cols-[minmax(0,1fr)_repeat(7,2rem)_2.75rem]"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ background: HABIT_COLOR_HEX[habit.color] }}
                        />
                        <span className="truncate text-xs text-ink">
                          {habit.name}
                        </span>
                      </span>
                      {weekDays.map((day) => (
                        <HabitDayToggle
                          key={day}
                          habit={habit}
                          day={day}
                          today={today}
                          onToggle={toggleHabitOn}
                        />
                      ))}
                      <span
                        className={cn(
                          'text-right text-[11px] tabular-nums',
                          weekCount(habit, weekBase) >= habit.targetPerWeek
                            ? 'text-sage'
                            : 'text-muted',
                        )}
                      >
                        {weekCount(habit, weekBase)}/{habit.targetPerWeek}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-[11px] text-faint">
                Tap any past or current day. Future days stay open until they
                arrive.
              </p>
            </Card>

            <Card className="p-5 lg:col-span-2">
              <CardHeader
                title={formatMonth(month)}
                subtitle="Habit completion for the month"
                action={
                  <div className="flex items-center gap-1">
                    <IconButton
                      label="Previous month"
                      onClick={() => setMonth(addMonthsKey(month, -1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label="Next month"
                      disabled={isCurrentMonth}
                      onClick={() =>
                        setMonth((value) =>
                          value >= monthKeyOf(today)
                            ? value
                            : addMonthsKey(value, 1),
                        )
                      }
                    >
                      <ChevronRight className="h-4 w-4" />
                    </IconButton>
                  </div>
                }
              />
              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] text-faint">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, index) => (
                  <span key={`${label}-${index}`}>{label}</span>
                ))}
                {Array.from({ length: leading }).map((_, index) => (
                  <span key={`leading-${index}`} />
                ))}
                {monthDays.map((day) => {
                  const pct = dayCompletion(data.tasks, data.habits, day).habit.pct
                  const future = diffDays(day, today) > 0
                  return (
                    <div
                      key={day}
                      title={`${formatDayMedium(day)} — ${formatPercent(pct)}`}
                      className="flex aspect-square items-center justify-center rounded-md border text-[10px]"
                      style={{
                        background:
                          pct > 0
                            ? `color-mix(in srgb, var(--app-gold) ${Math.min(pct, 100) * 0.4}%, transparent)`
                            : undefined,
                        borderColor:
                          day === today
                            ? 'var(--app-gold)'
                            : 'var(--app-line)',
                        color: future ? 'var(--app-faint)' : 'var(--app-ink)',
                        opacity: future ? 0.55 : 1,
                      }}
                    >
                      {Number(day.slice(8))}
                    </div>
                  )
                })}
              </div>
              <div className="mt-4 flex items-center justify-between text-[10px] text-faint">
                <span>Less</span>
                <div className="flex gap-1">
                  {[0.15, 0.4, 0.7, 1].map((level) => (
                    <span
                      key={level}
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{
                        background: `color-mix(in srgb, var(--app-gold) ${level * 40}%, var(--app-line))`,
                      }}
                    />
                  ))}
                </div>
                <span>More</span>
              </div>
            </Card>
          </div>

          <div className="flex items-center justify-between gap-3">
            <h2 className="type-display text-[15px] text-ink">
              Your habits
            </h2>
            <Badge tone="neutral">{habits.length} tracked</Badge>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                today={today}
                onToggleToday={() => toggleHabitOn(habit, today)}
                onEdit={() => setEditor({ habit })}
                onDelete={() => setDeleting(habit)}
              />
            ))}
          </div>
        </>
      )}

      {editor !== null ? (
        <HabitFormModal
          key={editor.habit?.id ?? 'new-habit'}
          initial={editor.habit}
          onClose={() => setEditor(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this habit?"
        description={
          deleting
            ? `${deleting.name} and its full completion history will be removed.`
            : ''
        }
        confirmLabel="Delete habit"
        onConfirm={removeHabit}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
