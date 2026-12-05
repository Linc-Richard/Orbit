import { useMemo, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  Check,
  Flag,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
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
import { goalProgress, goalStats } from '../lib/compute'
import { addDaysKey, formatDayMedium, todayKey } from '../lib/date'
import { HORIZON_LABELS } from '../lib/defaults'
import { formatPercent } from '../lib/format'
import { newId } from '../lib/id'
import { useData, useStore } from '../store/AppStore'
import type { Goal, GoalHorizon, Milestone } from '../lib/types'

interface GoalDraft {
  title: string
  description: string
  horizon: GoalHorizon
  targetDate: string
  milestones: Milestone[]
}

export interface GoalFormValues {
  title: string
  description: string
  horizon: GoalHorizon
  targetDate: string
  milestones: Milestone[]
}

function GoalFormModal({
  initial,
  onClose,
  onSubmit,
}: {
  initial: Goal | null
  onClose: () => void
  onSubmit: (values: GoalFormValues) => void
}) {
  const [values, setValues] = useState<GoalDraft>(() =>
    initial
      ? {
          title: initial.title,
          description: initial.description,
          horizon: initial.horizon,
          targetDate: initial.targetDate,
          milestones: initial.milestones.map((milestone) => ({
            ...milestone,
          })),
        }
      : {
          title: '',
          description: '',
          horizon: 'short',
          targetDate: addDaysKey(todayKey(), 30),
          milestones: [{ id: newId(), title: '', done: false }],
        },
  )
  const [error, setError] = useState('')

  const submit = () => {
    if (!values.title.trim()) {
      setError('Name the goal in a single clear line.')
      return
    }
    if (!values.targetDate) {
      setError('Choose a target date so progress has a horizon.')
      return
    }
    const milestones = values.milestones
      .map((milestone) => ({
        ...milestone,
        title: milestone.title.trim(),
      }))
      .filter((milestone) => milestone.title.length > 0)

    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      horizon: values.horizon,
      targetDate: values.targetDate,
      milestones,
    })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit goal' : 'New goal'}
      description="Measurable milestones keep a goal honest."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            {initial ? 'Save changes' : 'Create goal'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label="Goal"
          error={
            error === 'Name the goal in a single clear line.'
              ? error
              : undefined
          }
        >
          <TextInput
            value={values.title}
            autoFocus
            invalid={!values.title.trim() && Boolean(error)}
            placeholder="Ship ORBIT v1"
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

        <Field label="Description" hint="What finishing this actually means.">
          <TextArea
            value={values.description}
            placeholder="A calm, reliable personal system that works offline."
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Horizon">
            <Select
              value={values.horizon}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  horizon: event.target.value as GoalHorizon,
                }))
              }
            >
              <option value="short">Short-term</option>
              <option value="long">Long-term</option>
            </Select>
          </Field>
          <Field
            label="Target date"
            error={
              error === 'Choose a target date so progress has a horizon.'
                ? error
                : undefined
            }
          >
            <TextInput
              type="date"
              value={values.targetDate}
              invalid={
                !values.targetDate &&
                error === 'Choose a target date so progress has a horizon.'
              }
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  targetDate: event.target.value,
                }))
              }
            />
          </Field>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-medium tracking-wide text-muted uppercase">
            Milestones
          </p>
          <div className="space-y-2">
            {values.milestones.map((milestone, index) => (
              <div key={milestone.id} className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line text-[10px] text-faint tabular-nums">
                  {index + 1}
                </span>
                <TextInput
                  value={milestone.title}
                  placeholder={`Milestone ${index + 1}`}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      milestones: current.milestones.map((entry) =>
                        entry.id === milestone.id
                          ? { ...entry, title: event.target.value }
                          : entry,
                      ),
                    }))
                  }
                />
                <IconButton
                  label="Remove milestone"
                  className="hover:text-rose"
                  onClick={() =>
                    setValues((current) => ({
                      ...current,
                      milestones: current.milestones.filter(
                        (entry) => entry.id !== milestone.id,
                      ),
                    }))
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            ))}
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="mt-2"
            onClick={() =>
              setValues((current) => ({
                ...current,
                milestones: [
                  ...current.milestones,
                  { id: newId(), title: '', done: false },
                ],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Add milestone
          </Button>
          <p className="mt-1 text-[11px] text-faint">
            Empty milestones are ignored when saving.
          </p>
        </div>

        {error &&
        error !== 'Name the goal in a single clear line.' &&
        error !== 'Choose a target date so progress has a horizon.' ? (
          <p className="text-xs text-rose">{error}</p>
        ) : null}
      </div>
    </Modal>
  )
}

function GoalCard({
  goal,
  onToggleMilestone,
  onAddMilestone,
  onRemoveMilestone,
  onEdit,
  onDelete,
  onArchive,
}: {
  goal: Goal
  onToggleMilestone: (milestoneId: string) => void
  onAddMilestone: (title: string) => void
  onRemoveMilestone: (milestoneId: string) => void
  onEdit: () => void
  onDelete: () => void
  onArchive: () => void
}) {
  const [draft, setDraft] = useState('')
  const progress = goalProgress(goal)
  const today = todayKey()

  const add = () => {
    const title = draft.trim()
    if (!title) return
    onAddMilestone(title)
    setDraft('')
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="type-display text-[15px] text-ink">{goal.title}</p>
            <Badge tone={goal.horizon === 'long' ? 'violet' : 'blue'}>
              {HORIZON_LABELS[goal.horizon]}
            </Badge>
            {progress.achieved ? <Badge tone="sage">Achieved</Badge> : null}
            {progress.overdue ? <Badge tone="rose">Past target</Badge> : null}
          </div>
          {goal.description ? (
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              {goal.description}
            </p>
          ) : null}
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-faint">
            <CalendarDays className="h-3 w-3" />
            Target {formatDayMedium(goal.targetDate)}
            {!progress.overdue && !progress.achieved
              ? ` · ${progress.daysLeft} days left`
              : progress.daysLeft < 0 && !progress.achieved
                ? ` · ${Math.abs(progress.daysLeft)} days late`
                : ''}
          </p>
        </div>

        <div className="flex shrink-0 gap-1">
          <IconButton
            label={`${goal.archived ? 'Restore' : 'Archive'} ${goal.title}`}
            onClick={onArchive}
          >
            {goal.archived ? (
              <ArchiveRestore className="h-3.5 w-3.5" />
            ) : (
              <Archive className="h-3.5 w-3.5" />
            )}
          </IconButton>
          <IconButton label={`Edit ${goal.title}`} onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Delete ${goal.title}`}
            className="hover:text-rose"
            onClick={onDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-xs">
          <span className="text-muted">
            {progress.done} of {progress.total} milestones
          </span>
          <span className="font-medium text-ink tabular-nums">
            {formatPercent(progress.pct)}
          </span>
        </div>
        <Progress
          value={progress.pct}
          tone={progress.achieved ? 'sage' : 'gold'}
          className="mt-1.5"
        />
      </div>

      <div className="mt-4 space-y-1.5">
        {goal.milestones.length === 0 ? (
          <p className="text-xs text-faint">
            No milestones yet — add the first measurable step below.
          </p>
        ) : null}
        {goal.milestones.map((milestone) => (
          <div
            key={milestone.id}
            className="group flex items-center gap-2.5 rounded-lg px-1 py-1 transition-colors hover:bg-elevated"
          >
            <button
              type="button"
              aria-label={`${milestone.done ? 'Reopen' : 'Complete'} ${milestone.title}`}
              onClick={() => onToggleMilestone(milestone.id)}
              className={cn(
                'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
                milestone.done
                  ? 'border-gold bg-gold text-goldink'
                  : 'border-strong text-transparent hover:border-gold',
              )}
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </button>
            <span
              className={cn(
                'min-w-0 flex-1 text-xs',
                milestone.done ? 'text-faint line-through' : 'text-ink',
              )}
            >
              {milestone.title}
            </span>
            <IconButton
              label={`Remove ${milestone.title}`}
              className="transition-opacity hover:text-rose [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:focus-visible:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
              onClick={() => onRemoveMilestone(milestone.id)}
            >
              <Trash2 className="h-3 w-3" />
            </IconButton>
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <TextInput
          value={draft}
          placeholder="Add a measurable milestone"
          aria-label="New milestone"
          className="py-1.5 text-xs"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              add()
            }
          }}
        />
        <Button size="sm" variant="subtle" onClick={add}>
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </div>

      {progress.achieved && !goal.archived ? (
        <p className="mt-3 rounded-lg border border-sage/25 bg-sage/5 px-3 py-2 text-[11px] text-sage">
          Every milestone is complete as of {formatDayMedium(today)}. Archive it
          to make room for the next goal.
        </p>
      ) : null}
    </Card>
  )
}

export function GoalsPage() {
  const data = useData()
  const { mutate } = useStore()
  const { push } = useToast()

  const [view, setView] = useState<'active' | 'archived'>('active')
  const [horizon, setHorizon] = useState<'all' | GoalHorizon>('all')
  const [editor, setEditor] = useState<{ goal: Goal | null } | null>(null)
  const [deleting, setDeleting] = useState<Goal | null>(null)

  const stats = goalStats(data.goals)

  const visible = useMemo(() => {
    return data.goals
      .filter((goal) => goal.archived === (view === 'archived'))
      .filter((goal) => horizon === 'all' || goal.horizon === horizon)
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
  }, [data.goals, view, horizon])

  const handleSubmit = (values: GoalFormValues) => {
    if (editor?.goal) {
      const id = editor.goal.id
      mutate((current) => ({
        ...current,
        goals: current.goals.map((goal) =>
          goal.id === id
            ? {
                ...goal,
                title: values.title,
                description: values.description,
                horizon: values.horizon,
                targetDate: values.targetDate,
                milestones: values.milestones,
              }
            : goal,
        ),
      }))
      push({
        title: 'Goal updated',
        description: values.title,
        variant: 'success',
      })
      return
    }
    mutate((current) => ({
      ...current,
      goals: [
        {
          id: newId(),
          ...values,
          archived: false,
          createdAt: new Date().toISOString(),
        },
        ...current.goals,
      ],
    }))
    push({
      title: 'Goal created',
      description: values.title,
      variant: 'success',
    })
  }

  const updateGoal = (
    goalId: string,
    updater: (goal: Goal) => Goal,
  ) => {
    mutate((current) => ({
      ...current,
      goals: current.goals.map((goal) =>
        goal.id === goalId ? updater(goal) : goal,
      ),
    }))
  }

  const toggleMilestone = (goalId: string, milestoneId: string) => {
    updateGoal(goalId, (goal) => ({
      ...goal,
      milestones: goal.milestones.map((milestone) =>
        milestone.id === milestoneId
          ? { ...milestone, done: !milestone.done }
          : milestone,
      ),
    }))
  }

  const addMilestone = (goalId: string, title: string) => {
    updateGoal(goalId, (goal) => ({
      ...goal,
      milestones: [
        ...goal.milestones,
        { id: newId(), title, done: false },
      ],
    }))
    push({ title: 'Milestone added', description: title, variant: 'success' })
  }

  const removeMilestone = (goalId: string, milestoneId: string) => {
    const goal = data.goals.find((entry) => entry.id === goalId)
    const milestone = goal?.milestones.find(
      (entry) => entry.id === milestoneId,
    )
    updateGoal(goalId, (entry) => ({
      ...entry,
      milestones: entry.milestones.filter(
        (item) => item.id !== milestoneId,
      ),
    }))
    push({
      title: 'Milestone removed',
      description: milestone?.title,
      variant: 'info',
    })
  }

  const toggleArchive = (goal: Goal) => {
    updateGoal(goal.id, (entry) => ({
      ...entry,
      archived: !entry.archived,
    }))
    push({
      title: goal.archived ? 'Goal restored' : 'Goal archived',
      description: goal.title,
      variant: 'success',
    })
  }

  const removeGoal = () => {
    if (!deleting) return
    const title = deleting.title
    mutate((current) => ({
      ...current,
      goals: current.goals.filter((goal) => goal.id !== deleting.id),
    }))
    push({ title: 'Goal deleted', description: title, variant: 'info' })
    setDeleting(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Goals"
        title="What you are building toward"
        description="Short-term targets and long-term direction, broken into milestones you can actually mark complete."
        actions={
          <Button variant="primary" onClick={() => setEditor({ goal: null })}>
            <Plus className="h-4 w-4" />
            New goal
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Active goals"
          value={stats.active}
          hint="Currently in focus"
          icon={<Target className="h-4 w-4" />}
        />
        <StatTile
          label="Average progress"
          value={formatPercent(stats.averagePct)}
          hint="Across active goals"
          icon={<Flag className="h-4 w-4" />}
          tone="blue"
        />
        <StatTile
          label="Achieved"
          value={stats.achieved}
          hint="All milestones complete"
          icon={<Check className="h-4 w-4" />}
          tone="sage"
        />
        <StatTile
          label="Archived"
          value={stats.archived}
          hint="Kept for the record"
          icon={<Archive className="h-4 w-4" />}
          tone="violet"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          ariaLabel="Goal view"
          value={view}
          onChange={setView}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'archived', label: 'Archived' },
          ]}
        />
        <Segmented
          ariaLabel="Goal horizon"
          value={horizon}
          onChange={setHorizon}
          options={[
            { value: 'all', label: 'All' },
            { value: 'short', label: 'Short-term' },
            { value: 'long', label: 'Long-term' },
          ]}
        />
      </div>

      {visible.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={<Target className="h-4 w-4" />}
            title={
              view === 'archived' ? 'No archived goals' : 'No goals here yet'
            }
            description={
              view === 'archived'
                ? 'Completed and archived goals are kept here so you can see what you finished.'
                : 'Start with one meaningful goal and three milestones that prove progress.'
            }
            action={
              view === 'active' ? (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => setEditor({ goal: null })}
                >
                  Create a goal
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onToggleMilestone={(milestoneId) =>
                toggleMilestone(goal.id, milestoneId)
              }
              onAddMilestone={(title) => addMilestone(goal.id, title)}
              onRemoveMilestone={(milestoneId) =>
                removeMilestone(goal.id, milestoneId)
              }
              onEdit={() => setEditor({ goal })}
              onDelete={() => setDeleting(goal)}
              onArchive={() => toggleArchive(goal)}
            />
          ))}
        </div>
      )}

      {editor !== null ? (
        <GoalFormModal
          key={editor.goal?.id ?? 'new-goal'}
          initial={editor.goal}
          onClose={() => setEditor(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this goal?"
        description={
          deleting
            ? `“${deleting.title}” and all of its milestones will be removed. Archiving keeps it instead.`
            : ''
        }
        confirmLabel="Delete goal"
        onConfirm={removeGoal}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
