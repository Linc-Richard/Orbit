import { useMemo, useState } from 'react'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flag,
  Pencil,
  Plus,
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
  Progress,
  Segmented,
  Select,
  StatTile,
  TextArea,
  TextInput,
} from '../components/ui'
import { useToast } from '../components/Toast'
import { cn } from '../lib/cn'
import { taskStats, tasksOn, sortTasks } from '../lib/compute'
import { addDaysKey, formatDayLong, timeLabel, todayKey } from '../lib/date'
import { PRIORITIES, TASK_CATEGORIES } from '../lib/defaults'
import { formatPercent } from '../lib/format'
import { newId } from '../lib/id'
import { useData, useStore } from '../store/AppStore'
import type { Priority, Task } from '../lib/types'

type Filter = 'all' | 'pending' | 'done'

interface TaskFormValues {
  title: string
  notes: string
  date: string
  time: string
  category: string
  priority: Priority
}

const priorityTone: Record<Priority, 'rose' | 'gold' | 'neutral'> = {
  high: 'rose',
  medium: 'gold',
  low: 'neutral',
}

const priorityLabel: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

function TaskFormModal({
  initial,
  defaultDate,
  onClose,
  onSubmit,
}: {
  initial: Task | null
  defaultDate: string
  onClose: () => void
  onSubmit: (values: TaskFormValues) => void
}) {
  const [values, setValues] = useState<TaskFormValues>(() =>
    initial
      ? {
          title: initial.title,
          notes: initial.notes,
          date: initial.date,
          time: initial.time,
          category: initial.category,
          priority: initial.priority,
        }
      : {
          title: '',
          notes: '',
          date: defaultDate,
          time: '',
          category: TASK_CATEGORIES[0],
          priority: 'medium',
        },
  )
  const [error, setError] = useState('')

  const submit = () => {
    if (!values.title.trim()) {
      setError('Give the task a short, clear title.')
      return
    }
    if (!values.date) {
      setError('Choose a date for this task.')
      return
    }
    onSubmit({
      ...values,
      title: values.title.trim(),
      notes: values.notes.trim(),
    })
    onClose()
  }

  const titleError =
    error === 'Give the task a short, clear title.' ? error : undefined

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit task' : 'New task'}
      description="Specific enough to finish, small enough to start."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            {initial ? 'Save changes' : 'Add task'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Title" error={titleError}>
          <TextInput
            value={values.title}
            invalid={Boolean(titleError)}
            autoFocus
            placeholder="Review the monthly budget"
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                title: event.target.value,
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

        <Field label="Notes" hint="Optional context or the first step.">
          <TextArea
            value={values.notes}
            placeholder="What does done look like?"
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                notes: event.target.value,
              }))
            }
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date">
            <TextInput
              type="date"
              value={values.date}
              invalid={error === 'Choose a date for this task.'}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
            />
          </Field>
          <Field label="Due time" hint="Optional.">
            <TextInput
              type="time"
              value={values.time}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  time: event.target.value,
                }))
              }
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category">
            <Select
              value={values.category}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  category: event.target.value,
                }))
              }
            >
              {TASK_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select
              value={values.priority}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  priority: event.target.value as Priority,
                }))
              }
            >
              {PRIORITIES.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label} — {priority.hint}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {error && error !== titleError ? (
          <p className="text-xs text-rose">{error}</p>
        ) : null}
      </div>
    </Modal>
  )
}

export function MyDayPage() {
  const data = useData()
  const { mutate } = useStore()
  const { push } = useToast()
  const today = todayKey()

  const [date, setDate] = useState(today)
  const [filter, setFilter] = useState<Filter>('all')
  const [editor, setEditor] = useState<{ task: Task | null } | null>(null)
  const [deleting, setDeleting] = useState<Task | null>(null)

  const dayTasks = useMemo(
    () => sortTasks(tasksOn(data.tasks, date)),
    [data.tasks, date],
  )
  const stats = taskStats(data.tasks, date)
  const highPending = dayTasks.filter(
    (task) => !task.done && task.priority === 'high',
  ).length

  const visible = dayTasks.filter((task) =>
    filter === 'all' ? true : filter === 'done' ? task.done : !task.done,
  )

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

  const handleSubmit = (values: TaskFormValues) => {
    if (editor?.task) {
      const id = editor.task.id
      mutate((current) => ({
        ...current,
        tasks: current.tasks.map((entry) =>
          entry.id === id ? { ...entry, ...values } : entry,
        ),
      }))
      push({ title: 'Task updated', description: values.title, variant: 'success' })
      return
    }
    mutate((current) => ({
      ...current,
      tasks: [
        {
          id: newId(),
          ...values,
          done: false,
          createdAt: new Date().toISOString(),
          completedAt: null,
        },
        ...current.tasks,
      ],
    }))
    push({
      title: 'Task added',
      description: values.title,
      variant: 'success',
    })
  }

  const removeTask = () => {
    if (!deleting) return
    const title = deleting.title
    mutate((current) => ({
      ...current,
      tasks: current.tasks.filter((entry) => entry.id !== deleting.id),
    }))
    push({ title: 'Task deleted', description: title, variant: 'info' })
    setDeleting(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My Day"
        title={date === today ? 'Today' : formatDayLong(date)}
        description={
          stats.total === 0
            ? 'A clear day. Add what actually matters and keep it light.'
            : `${stats.done} of ${stats.total} tasks complete — ${formatPercent(stats.pct)} of the day.`
        }
        actions={
          <>
            {date !== today ? (
              <Button variant="subtle" onClick={() => setDate(today)}>
                Back to today
              </Button>
            ) : null}
            <Button variant="primary" onClick={() => setEditor({ task: null })}>
              <Plus className="h-4 w-4" />
              Add task
            </Button>
          </>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-1">
          <IconButton
            label="Previous day"
            onClick={() => setDate(addDaysKey(date, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </IconButton>
          <div className="px-2">
            <p className="text-sm font-medium text-ink">
              {formatDayLong(date)}
            </p>
            <p className="text-[11px] text-faint">
              {date === today ? 'Planning today' : 'Planning ahead'}
            </p>
          </div>
          <IconButton
            label="Next day"
            onClick={() => setDate(addDaysKey(date, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="flex items-center gap-2">
          <TextInput
            type="date"
            aria-label="Jump to a date"
            value={date}
            className="w-auto py-1.5 text-xs"
            onChange={(event) => {
              if (event.target.value) setDate(event.target.value)
            }}
          />
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile
          label="Completion score"
          value={formatPercent(stats.pct)}
          hint={`${stats.done} of ${stats.total} done`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatTile
          label="Remaining"
          value={stats.total - stats.done}
          hint="Pending for this day"
          icon={<CalendarDays className="h-4 w-4" />}
          tone="blue"
        />
        <StatTile
          label="High priority open"
          value={highPending}
          hint={highPending === 0 ? 'Nothing urgent left' : 'Finish these first'}
          icon={<Flag className="h-4 w-4" />}
          tone={highPending > 0 ? 'rose' : 'sage'}
        />
      </div>

      <Card className="p-5">
        <CardHeader
          title="Tasks"
          subtitle={`${visible.length} shown · ${dayTasks.filter((task) => task.done).length} completed`}
          action={
            <Segmented
              ariaLabel="Filter tasks"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'pending', label: 'Pending' },
                { value: 'done', label: 'Completed' },
              ]}
            />
          }
        />
        <Progress value={stats.pct} className="mt-4" />
        <div className="mt-1.5 flex justify-between text-[11px] text-faint">
          <span>{formatPercent(stats.pct)} complete</span>
          <span>{stats.total} total</span>
        </div>

        <div className="mt-4 space-y-2">
          {visible.map((task) => (
            <div
              key={task.id}
              className="group flex items-start gap-3 rounded-xl border border-line bg-elevated/40 p-3 transition-colors hover:border-strong"
            >
              <button
                type="button"
                onClick={() => toggleTask(task)}
                aria-label={`${task.done ? 'Reopen' : 'Complete'} ${task.title}`}
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
                  task.done
                    ? 'border-gold bg-gold text-goldink'
                    : 'border-strong text-transparent hover:border-gold',
                )}
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </button>

              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    'text-sm leading-snug',
                    task.done ? 'text-faint line-through' : 'text-ink',
                  )}
                >
                  {task.title}
                </p>
                {task.notes ? (
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {task.notes}
                  </p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone="neutral">{task.category}</Badge>
                  <Badge tone={priorityTone[task.priority]}>
                    {priorityLabel[task.priority]}
                  </Badge>
                  {task.time ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-faint">
                      <Clock3 className="h-3 w-3" />
                      {timeLabel(task.time)}
                    </span>
                  ) : null}
                  {task.done && task.completedAt ? (
                    <span className="text-[11px] text-faint">Completed</span>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                <IconButton
                  label={`Edit ${task.title}`}
                  onClick={() => setEditor({ task })}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  label={`Delete ${task.title}`}
                  className="hover:text-rose"
                  onClick={() => setDeleting(task)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </div>
          ))}

          {visible.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-4 w-4" />}
              title={
                dayTasks.length === 0
                  ? 'This day is empty'
                  : filter === 'done'
                    ? 'Nothing completed yet'
                    : 'Everything is done'
              }
              description={
                dayTasks.length === 0
                  ? 'Add the first task. Two or three is usually enough for a good day.'
                  : filter === 'done'
                    ? 'Finish a task and it will appear here.'
                    : 'Every task for this day is complete. Rest, or get ahead on tomorrow.'
              }
              action={
                dayTasks.length === 0 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setEditor({ task: null })}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add a task
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setFilter('all')}
                  >
                    Show all tasks
                  </Button>
                )
              }
            />
          ) : null}
        </div>
      </Card>

      {editor !== null ? (
        <TaskFormModal
          key={editor.task?.id ?? 'new-task'}
          initial={editor.task}
          defaultDate={date}
          onClose={() => setEditor(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this task?"
        description={
          deleting
            ? `“${deleting.title}” will be removed from ${formatDayLong(deleting.date)}.`
            : ''
        }
        confirmLabel="Delete task"
        onConfirm={removeTask}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
