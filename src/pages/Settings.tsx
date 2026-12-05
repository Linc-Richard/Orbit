import { useRef, useState } from 'react'
import {
  Database,
  Download,
  Moon,
  Sun,
  Upload,
  User,
  RotateCcw,
  Bell,
  Laptop,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Field,
  PageHeader,
  Select,
  Switch,
  TextArea,
  TextInput,
} from '../components/ui'
import { useToast } from '../components/Toast'
import { WallpaperManager } from '../components/wallpaper/WallpaperManager'
import { InstallCard } from '../components/pwa/InstallCard'
import { buildBackup, buildTransactionsCsv } from '../lib/exporters'
import { cn } from '../lib/cn'
import { CURRENCY_CHOICES } from '../lib/defaults'
import { formatMoney } from '../lib/format'
import {
  downloadFile,
  isAppData,
  normalizeData,
  stamp,
  STORAGE_KEY,
} from '../lib/storage'
import { createEmptyData } from '../lib/seed'
import { useData, useStore } from '../store/AppStore'
import type {
  CurrencyCode,
  Preferences,
  ThemePreference,
} from '../lib/types'

const THEME_OPTIONS: {
  value: ThemePreference
  label: string
  icon: typeof Sun
}[] = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Laptop },
]

export function SettingsPage() {
  const data = useData()
  const { mutate, replaceAll } = useStore()
  const { push } = useToast()

  const [resetOpen, setResetOpen] = useState(false)
  const [importError, setImportError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const storageSize = formatStorageSize(data)
  const taskCount = data.tasks.length
  const habitCount = data.habits.length
  const goalCount = data.goals.length
  const transactionCount = data.transactions.length

  const saveProfile = (name: string, focus: string) => {
    mutate((current) => ({
      ...current,
      preferences: {
        ...current.preferences,
        name,
        focus,
      },
    }))
    push({
      title: 'Profile updated',
      description: 'Your greeting and focus line changed.',
      variant: 'success',
    })
  }

  const saveCurrency = (currency: CurrencyCode) => {
    mutate((current) => ({
      ...current,
      preferences: { ...current.preferences, currency },
    }))
    push({
      title: 'Currency updated',
      description: `All amounts now display in ${currency}.`,
      variant: 'success',
    })
  }

  const saveTheme = (theme: ThemePreference) => {
    mutate((current) => ({
      ...current,
      preferences: { ...current.preferences, theme },
    }))
  }

  const setNotification = (
    key: keyof typeof data.preferences.notifications,
    value: boolean,
  ) => {
    mutate((current) => ({
      ...current,
      preferences: {
        ...current.preferences,
        notifications: {
          ...current.preferences.notifications,
          [key]: value,
        },
      },
    }))
  }

  const exportBackup = () => {
    downloadFile(
      `orbit-backup-${stamp()}.json`,
      buildBackup(data),
      'application/json',
    )
    push({
      title: 'Backup downloaded',
      description: 'Keep the JSON file somewhere safe.',
      variant: 'success',
    })
  }

  const exportCsv = () => {
    downloadFile(
      `orbit-transactions-${stamp()}.csv`,
      buildTransactionsCsv(data),
      'text/csv;charset=utf-8',
    )
    push({
      title: 'Transactions exported',
      description: `${data.transactions.length} entries in the CSV.`,
      variant: 'success',
    })
  }

  const handleFile = async (file: File) => {
    setImportError('')
    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      const candidate =
        parsed && typeof parsed === 'object' && 'data' in parsed
          ? (parsed as { data: unknown }).data
          : parsed
      if (!isAppData(candidate)) {
        setImportError(
          'That file is not an ORBIT backup. Choose the JSON file exported from this app.',
        )
        return
      }
      replaceAll(normalizeData(candidate))
      push({
        title: 'Backup restored',
        description: 'Your workspace now matches the imported file.',
        variant: 'success',
      })
    } catch {
      setImportError('That file could not be read as a valid ORBIT backup.')
    }
  }

  const resetData = () => {
    const preferences = { ...data.preferences }
    replaceAll(createEmptyData(preferences))
    setImportError('')
    push({
      title: 'Workspace reset',
      description: 'Tasks, habits, goals and money entries were cleared.',
      variant: 'info',
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Your profile, your data"
        description="ORBIT stores everything in this browser. Nothing leaves this device, and no account is required."
        actions={<Badge tone="gold">Offline-first</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <ProfileEditor
          key={`${data.preferences.name}|${data.preferences.focus}`}
          preferences={data.preferences}
          onSave={saveProfile}
        />

        <Card className="p-5">
          <CardHeader
            title="Preferences"
            subtitle="Currency and appearance"
          />
          <div className="mt-4 space-y-4">
            <Field
              label="Currency"
              hint={`Example: ${formatMoney(125000, data.preferences.currency)}`}
            >
              <Select
                value={data.preferences.currency}
                onChange={(event) =>
                  saveCurrency(event.target.value as CurrencyCode)
                }
              >
                {CURRENCY_CHOICES.map((currency) => (
                  <option key={currency.value} value={currency.value}>
                    {currency.label}
                  </option>
                ))}
              </Select>
            </Field>

            <div>
              <p className="mb-1.5 text-[11px] font-medium tracking-wide text-muted uppercase">
                Theme
              </p>
              <div className="grid grid-cols-3 gap-2">
                {THEME_OPTIONS.map((option) => {
                  const active = data.preferences.theme === option.value
                  const Icon = option.icon
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => saveTheme(option.value)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
                        active
                          ? 'border-gold/50 bg-goldsoft text-ink'
                          : 'border-line bg-elevated text-muted hover:text-ink',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {option.label}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-faint">
                “System” follows this device's light or dark setting.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <InstallCard />

      <WallpaperManager />

      <Card className="p-5">
        <CardHeader
          title="Notifications"
          subtitle="Preferences stored on this device"
          action={<Bell className="h-4 w-4 text-gold" />}
        />
        <div className="mt-4 divide-y divide-line">
          {(
            [
              {
                key: 'dailyReminder' as const,
                label: 'Daily planning reminder',
                hint: 'Nudge to plan the day in the morning.',
              },
              {
                key: 'habitNudges' as const,
                label: 'Habit nudges',
                hint: 'Remind me about habits still open in the evening.',
              },
              {
                key: 'weeklyReview' as const,
                label: 'Weekly review',
                hint: 'Prompt a look back at the week on Sunday.',
              },
              {
                key: 'budgetAlerts' as const,
                label: 'Budget alerts',
                hint: 'Warn me when a category goes over its limit.',
              },
            ]
          ).map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm text-ink">{item.label}</p>
                <p className="text-[11px] text-muted">{item.hint}</p>
              </div>
              <Switch
                label={item.label}
                checked={data.preferences.notifications[item.key]}
                onChange={(next) => setNotification(item.key, next)}
              />
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-faint">
          ORBIT does not send push notifications or emails — these preferences
          shape what your local coach highlights.
        </p>
      </Card>

      <Card className="p-5">
        <CardHeader
          title="Data"
          subtitle="Backup, export and restore"
          action={<Database className="h-4 w-4 text-gold" />}
        />

        <div className="mt-4 grid gap-2 text-xs text-muted sm:grid-cols-2">
          <p>
            {taskCount} tasks · {habitCount} habits · {goalCount} goals ·{' '}
            {transactionCount} transactions
          </p>
          <p className="sm:text-right">
            Stored in this browser as <code>{STORAGE_KEY}</code> ·{' '}
            {storageSize}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportBackup}>
            <Download className="h-4 w-4" />
            Download backup
          </Button>
          <Button variant="secondary" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export transactions (CSV)
          </Button>
          <Button
            variant="subtle"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            Restore from backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Choose an ORBIT backup file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void handleFile(file)
              event.target.value = ''
            }}
          />
        </div>
        {importError ? (
          <p className="mt-2 text-xs text-rose">{importError}</p>
        ) : null}
        <p className="mt-3 text-[11px] leading-relaxed text-faint">
          A backup file contains every task, habit, goal, transaction, budget
          and preference. Restoring replaces the current workspace, so download
          a backup before importing one.
        </p>
      </Card>

      <Card className="border-rose/25 p-5">
        <CardHeader
          title="Reset application data"
          subtitle="Start the workspace from a clean slate"
          action={<RotateCcw className="h-4 w-4 text-rose" />}
        />
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-muted">
          Removes every task, habit, goal, transaction and budget from this
          browser. Your profile, currency and theme stay as they are. This
          cannot be undone unless you downloaded a backup first.
        </p>
        <div className="mt-4">
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            <RotateCcw className="h-4 w-4" />
            Reset all data
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        title="Reset the whole workspace?"
        description="All tasks, habits, goals and money entries will be deleted from this browser. Preferences stay. This cannot be undone without a backup."
        confirmLabel="Reset workspace"
        onConfirm={resetData}
        onClose={() => setResetOpen(false)}
      />
    </div>
  )
}

function ProfileEditor({
  preferences,
  onSave,
}: {
  preferences: Preferences
  onSave: (name: string, focus: string) => void
}) {
  const [name, setName] = useState(preferences.name)
  const [focus, setFocus] = useState(preferences.focus)
  const [error, setError] = useState('')

  const save = () => {
    if (!name.trim()) {
      setError('Enter the name you want ORBIT to use.')
      return
    }
    setError('')
    onSave(name.trim(), focus.trim())
  }

  return (
    <Card className="p-5">
      <CardHeader
        title="Profile"
        subtitle="Used for your greeting and the sidebar card"
        action={<User className="h-4 w-4 text-gold" />}
      />
      <div className="mt-4 space-y-3">
        <Field
          label="Name"
          error={error || undefined}
          hint="Shown as “Good morning, …” on the dashboard."
        >
          <TextInput
            value={name}
            invalid={Boolean(error)}
            placeholder="Your first name"
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                save()
              }
            }}
          />
        </Field>
        <Field
          label="Focus line"
          hint="One sentence about what you are building."
        >
          <TextArea
            value={focus}
            placeholder="Show up quietly, every day."
            onChange={(event) => setFocus(event.target.value)}
          />
        </Field>
        <div className="flex justify-end">
          <Button variant="primary" onClick={save}>
            Save profile
          </Button>
        </div>
      </div>
    </Card>
  )
}

function formatStorageSize(data: unknown): string {
  try {
    const bytes = new Blob([JSON.stringify(data)]).size
    if (bytes < 1024) return `${bytes} B`
    return `${(bytes / 1024).toFixed(1)} KB`
  } catch {
    return 'unknown size'
  }
}
