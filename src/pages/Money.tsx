import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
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
  TextInput,
} from '../components/ui'
import {
  CashflowChart,
  SavingsChart,
  SpendingDonut,
  donutColors,
  usePalette,
} from '../components/Charts'
import { useToast } from '../components/Toast'
import { cn } from '../lib/cn'
import {
  budgetRows,
  categorySpend,
  currentBalance,
  monthTransactions,
  monthlyCashflow,
  monthlySavings,
  savedThisMonth,
  summarizeTransactions,
  transactionsBetween,
} from '../lib/compute'
import {
  addDaysKey,
  addMonthsKey,
  formatDayMedium,
  formatMonth,
  monthKeyOf,
  startOfWeekKey,
  todayKey,
} from '../lib/date'
import { INCOME_CATEGORIES, SAVINGS_CATEGORY } from '../lib/defaults'
import { formatMoney, formatPercent } from '../lib/format'
import { newId } from '../lib/id'
import { useData, useStore } from '../store/AppStore'
import type { Transaction, TransactionKind } from '../lib/types'

type Period = 'day' | 'week' | 'month'
type TxFilter = 'all' | 'income' | 'expense'

interface TransactionFormValues {
  kind: TransactionKind
  amount: number
  category: string
  note: string
  date: string
}

function BudgetInput({
  value,
  label,
  onSave,
}: {
  value: number
  label: string
  onSave: (next: number) => void
}) {
  const [draft, setDraft] = useState(value > 0 ? String(value) : '')

  const commit = () => {
    const parsed = Number(draft.replace(/[^0-9.]/g, ''))
    const next = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0
    if (next === value) return
    onSave(next)
  }

  return (
    <input
      aria-label={label}
      inputMode="numeric"
      placeholder="0"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      className="field w-28 py-1.5 text-right text-xs tabular-nums"
    />
  )
}

function TransactionFormModal({
  initial,
  expenseCategories,
  onClose,
  onSubmit,
}: {
  initial: Transaction | null
  expenseCategories: string[]
  onClose: () => void
  onSubmit: (values: TransactionFormValues) => void
}) {
  const [kind, setKind] = useState<TransactionKind>(
    initial?.kind ?? 'expense',
  )
  const [amount, setAmount] = useState(
    initial ? String(initial.amount) : '',
  )
  const [category, setCategory] = useState(
    initial?.category ??
      (initial?.kind === 'income'
        ? INCOME_CATEGORIES[0]
        : expenseCategories[0] ?? 'Other'),
  )
  const [note, setNote] = useState(initial?.note ?? '')
  const [date, setDate] = useState(initial?.date ?? todayKey())
  const [error, setError] = useState('')

  const options = kind === 'income' ? INCOME_CATEGORIES : expenseCategories

  const switchKind = (next: TransactionKind) => {
    setKind(next)
    const nextOptions = next === 'income' ? INCOME_CATEGORIES : expenseCategories
    if (!nextOptions.includes(category)) {
      setCategory(nextOptions[0] ?? 'Other')
    }
  }

  const submit = () => {
    const parsed = Number(amount.replace(/,/g, ''))
    if (!amount.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    if (!date) {
      setError('Choose the date this happened.')
      return
    }
    if (!options.includes(category)) {
      setError('Choose a category for this entry.')
      return
    }
    onSubmit({
      kind,
      amount: Math.round(parsed),
      category,
      note: note.trim(),
      date,
    })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit transaction' : 'New transaction'}
      description="Record it as it happened — no rounding down the truth."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            {initial ? 'Save changes' : 'Save entry'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Segmented
          ariaLabel="Transaction type"
          className="w-full"
          value={kind}
          onChange={switchKind}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Amount"
            error={
              error === 'Enter an amount greater than zero.'
                ? error
                : undefined
            }
          >
            <TextInput
              value={amount}
              autoFocus
              inputMode="decimal"
              invalid={error === 'Enter an amount greater than zero.'}
              placeholder="0"
              onChange={(event) => setAmount(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submit()
                }
              }}
            />
          </Field>
          <Field label="Date">
            <TextInput
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
        </div>

        <Field label="Category">
          <Select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Note" hint="What was this for?">
          <TextInput
            value={note}
            placeholder={
              kind === 'income' ? 'Monthly salary' : 'Groceries for the week'
            }
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>

        {error &&
        error !== 'Enter an amount greater than zero.' ? (
          <p className="text-xs text-rose">{error}</p>
        ) : null}
      </div>
    </Modal>
  )
}

export function MoneyPage() {
  const data = useData()
  const { mutate } = useStore()
  const { push } = useToast()
  const palette = usePalette()
  const today = todayKey()
  const currency = data.preferences.currency

  const [month, setMonth] = useState(monthKeyOf(today))
  const [period, setPeriod] = useState<Period>('month')
  const [typeFilter, setTypeFilter] = useState<TxFilter>('all')
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState<{ transaction: Transaction | null } | null>(
    null,
  )
  const [deleting, setDeleting] = useState<Transaction | null>(null)
  const [newCategory, setNewCategory] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [removingCategory, setRemovingCategory] = useState<string | null>(null)
  const [categoryNotice, setCategoryNotice] = useState('')

  const monthKey = monthKeyOf(today)
  const canGoNext = month < monthKey

  const monthTx = useMemo(
    () => monthTransactions(data.transactions, month),
    [data.transactions, month],
  )
  const monthSummary = summarizeTransactions(monthTx)
  const balance = currentBalance(data.transactions)
  const savings = savedThisMonth(data.transactions, month)
  const savingsPct =
    data.savingsTarget > 0 ? (savings / data.savingsTarget) * 100 : 0

  const range = useMemo(() => {
    if (period === 'day') {
      return {
        from: today,
        to: today,
        caption: 'Today',
        label: formatDayMedium(today),
      }
    }
    if (period === 'week') {
      const start = startOfWeekKey(today)
      const end = addDaysKey(start, 6)
      return {
        from: start,
        to: end,
        caption: 'This week',
        label: `${formatDayMedium(start)} – ${formatDayMedium(end)}`,
      }
    }
    const start = `${monthKey}-01`
    const end = addDaysKey(`${addMonthsKey(start, 1)}-01`, -1)
    return {
      from: start,
      to: end,
      caption: 'This month',
      label: formatMonth(monthKey),
    }
  }, [period, today, monthKey])

  const periodTx = useMemo(
    () => transactionsBetween(data.transactions, range.from, range.to),
    [data.transactions, range.from, range.to],
  )
  const periodSummary = summarizeTransactions(periodTx)
  const periodMax = Math.max(periodSummary.income, periodSummary.expense, 1)

  const cashflow = useMemo(
    () => monthlyCashflow(data.transactions, 6),
    [data.transactions],
  )
  const savingsSeries = useMemo(
    () => monthlySavings(data.transactions, 6),
    [data.transactions],
  )
  const categories = useMemo(
    () => categorySpend(data.transactions, month),
    [data.transactions, month],
  )
  const donutPalette = donutColors(palette)
  const rows = budgetRows(data, month)

  const filtered = monthTx.filter((transaction) => {
    if (typeFilter !== 'all' && transaction.kind !== typeFilter) return false
    if (!search.trim()) return true
    const term = search.trim().toLowerCase()
    return (
      transaction.note.toLowerCase().includes(term) ||
      transaction.category.toLowerCase().includes(term)
    )
  })

  const setBudget = (category: string, value: number) => {
    mutate((current) => ({
      ...current,
      budgets: { ...current.budgets, [category]: value },
    }))
  }

  const handleSubmit = (values: TransactionFormValues) => {
    if (editor?.transaction) {
      const id = editor.transaction.id
      mutate((current) => ({
        ...current,
        transactions: current.transactions.map((entry) =>
          entry.id === id ? { ...entry, ...values } : entry,
        ),
      }))
      push({
        title: 'Transaction updated',
        description: formatMoney(values.amount, currency),
        variant: 'success',
      })
      return
    }
    mutate((current) => ({
      ...current,
      transactions: [
        {
          id: newId(),
          ...values,
          createdAt: new Date().toISOString(),
        },
        ...current.transactions,
      ],
    }))
    push({
      title: values.kind === 'income' ? 'Income recorded' : 'Expense recorded',
      description: `${formatMoney(values.amount, currency)} · ${values.category}`,
      variant: 'success',
    })
  }

  const removeTransaction = () => {
    if (!deleting) return
    const label = deleting.note || deleting.category
    mutate((current) => ({
      ...current,
      transactions: current.transactions.filter(
        (entry) => entry.id !== deleting.id,
      ),
    }))
    push({
      title: 'Transaction deleted',
      description: label,
      variant: 'info',
    })
    setDeleting(null)
  }

  const addCategory = () => {
    const name = newCategory.trim()
    if (!name) {
      setCategoryError('Give the category a name.')
      return
    }
    if (
      data.expenseCategories.some(
        (category) => category.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setCategoryError('That category already exists.')
      return
    }
    mutate((current) => ({
      ...current,
      expenseCategories: [...current.expenseCategories, name],
      budgets: { ...current.budgets, [name]: 0 },
    }))
    setNewCategory('')
    setCategoryError('')
    push({ title: 'Category added', description: name, variant: 'success' })
  }

  const removeCategory = () => {
    if (!removingCategory) return
    const name = removingCategory
    mutate((current) => {
      const budgets = Object.fromEntries(
        Object.entries(current.budgets).filter(([key]) => key !== name),
      )
      return {
        ...current,
        expenseCategories: current.expenseCategories.filter(
          (category) => category !== name,
        ),
        budgets,
      }
    })
    push({
      title: 'Category removed',
      description: `${name} stays in past transactions.`,
      variant: 'info',
    })
    setRemovingCategory(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Money"
        title="Clarity on every shilling"
        description="Income, spending, savings and budgets — recorded locally and calculated exactly."
        actions={
          <Button
            variant="primary"
            onClick={() => setEditor({ transaction: null })}
          >
            <Plus className="h-4 w-4" />
            Add transaction
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Current balance"
          value={formatMoney(balance, currency)}
          hint="All income minus all expenses"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatTile
          label={`Income · ${formatMonth(month)}`}
          value={formatMoney(monthSummary.income, currency)}
          hint={`${monthTx.filter((entry) => entry.kind === 'income').length} entries`}
          icon={<ArrowDownLeft className="h-4 w-4" />}
          tone="sage"
        />
        <StatTile
          label={`Expenses · ${formatMonth(month)}`}
          value={formatMoney(monthSummary.expense, currency)}
          hint={`${monthTx.filter((entry) => entry.kind === 'expense').length} entries`}
          icon={<ArrowUpRight className="h-4 w-4" />}
          tone="gold"
        />
        <StatTile
          label="Savings this month"
          value={formatMoney(savings, currency)}
          hint={`${formatPercent(Math.min(savingsPct, 100))} of ${formatMoney(data.savingsTarget, currency)}`}
          icon={<PiggyBank className="h-4 w-4" />}
          tone="violet"
        />
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-1">
          <IconButton
            label="Previous month"
            onClick={() => setMonth(addMonthsKey(month, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </IconButton>
          <p className="px-2 text-sm font-medium text-ink">
            {formatMonth(month)}
          </p>
          <IconButton
            label="Next month"
            disabled={!canGoNext}
            onClick={() => {
              if (!canGoNext) return
              setMonth((value) => {
                const next = addMonthsKey(value, 1)
                return next > monthKey ? value : next
              })
            }}
          >
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>
        <p className="text-[11px] text-faint">
          Budgets, spending and history follow this month
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Financial summary"
            subtitle={`${range.caption} · ${range.label}`}
            action={
              <Segmented
                ariaLabel="Summary period"
                value={period}
                onChange={setPeriod}
                options={[
                  { value: 'day', label: 'Day' },
                  { value: 'week', label: 'Week' },
                  { value: 'month', label: 'Month' },
                ]}
              />
            }
          />
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-elevated p-3">
              <p className="text-[10px] tracking-wide text-faint uppercase">
                Income
              </p>
              <p className="mt-1 text-base font-semibold text-sage tabular-nums">
                {formatMoney(periodSummary.income, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated p-3">
              <p className="text-[10px] tracking-wide text-faint uppercase">
                Expenses
              </p>
              <p className="mt-1 text-base font-semibold text-gold tabular-nums">
                {formatMoney(periodSummary.expense, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated p-3">
              <p className="text-[10px] tracking-wide text-faint uppercase">
                Net
              </p>
              <p
                className={cn(
                  'mt-1 text-base font-semibold tabular-nums',
                  periodSummary.net >= 0 ? 'text-ink' : 'text-rose',
                )}
              >
                {formatMoney(periodSummary.net, currency)}
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2">
              <Progress
                value={(periodSummary.income / periodMax) * 100}
                tone="sage"
                className="flex-1"
              />
              <span className="w-7 text-right text-[11px] text-faint">in</span>
            </div>
            <div className="flex items-center gap-2">
              <Progress
                value={(periodSummary.expense / periodMax) * 100}
                className="flex-1"
              />
              <span className="w-7 text-right text-[11px] text-faint">
                out
              </span>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-faint">
            {periodTx.length} transactions ·{' '}
            {formatMoney(periodSummary.savings, currency)} moved to savings
          </p>
        </Card>

        <Card className="p-5">
          <CardHeader
            title={`Spending by category`}
            subtitle={formatMonth(month)}
          />
          {categories.length === 0 ? (
            <EmptyState
              className="mt-4"
              icon={<PiggyBank className="h-4 w-4" />}
              title="No spending recorded"
              description="Add an expense and the breakdown will appear here."
            />
          ) : (
            <div className="mt-2 flex flex-col items-center gap-4 sm:flex-row">
              <div className="w-full sm:w-1/2">
                <SpendingDonut data={categories} currency={currency} />
              </div>
              <ul className="w-full space-y-1.5 sm:w-1/2">
                {categories.slice(0, 6).map((entry, index) => (
                  <li
                    key={entry.category}
                    className="flex items-center gap-2 text-xs"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        background:
                          donutPalette[index % donutPalette.length],
                      }}
                    />
                    <span className="min-w-0 flex-1 truncate text-muted">
                      {entry.category}
                    </span>
                    <span className="text-ink tabular-nums">
                      {formatMoney(entry.amount, currency)}
                    </span>
                  </li>
                ))}
                {categories.length > 6 ? (
                  <li className="text-[11px] text-faint">
                    +{categories.length - 6} more categories
                  </li>
                ) : null}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Income versus expenses"
            subtitle="Last six months"
            action={
              <div className="flex items-center gap-3 text-[11px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sage" />
                  Income
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-gold" />
                  Expenses
                </span>
              </div>
            }
          />
          <div className="mt-3">
            <CashflowChart data={cashflow} currency={currency} />
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Savings progress"
            subtitle={`Monthly target ${formatMoney(data.savingsTarget, currency)}`}
          />
          <div className="mt-3">
            <SavingsChart
              data={savingsSeries}
              target={data.savingsTarget}
              currency={currency}
            />
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <CardHeader
          title="Monthly budgets"
          subtitle={`${formatMonth(month)} · ${rows.filter((row) => row.over).length} over budget`}
        />
        <div className="mt-4 space-y-4">
          {rows.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-4 w-4" />}
              title="No budgets for this month"
              description="Set a limit for a category below to start tracking discipline."
            />
          ) : null}
          {rows.map((row) => (
            <div key={row.category}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-ink">{row.category}</span>
                  {row.over ? <Badge tone="rose">Over</Badge> : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted tabular-nums">
                    {formatMoney(row.spent, currency)} spent
                  </span>
                  <BudgetInput
                    key={`${row.category}-${row.budget}`}
                    value={row.budget}
                    label={`${row.category} monthly budget`}
                    onSave={(next) => setBudget(row.category, next)}
                  />
                  {row.category === SAVINGS_CATEGORY ? null : (
                    <IconButton
                      label={`Remove ${row.category} category`}
                      className="hover:text-rose"
                      onClick={() => setRemovingCategory(row.category)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  )}
                </div>
              </div>
              <Progress
                value={row.pct}
                tone={row.over ? 'rose' : row.pct > 80 ? 'gold' : 'sage'}
                className="mt-1.5"
              />
              <p className="mt-1 text-[11px] text-faint">
                {row.budget === 0
                  ? 'No budget set — add one to track this category.'
                  : row.over
                    ? `${formatMoney(row.spent - row.budget, currency)} over the limit`
                    : `${formatMoney(row.budget - row.spent, currency)} left this month`}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-2 border-t border-line pt-4">
          <div className="min-w-[180px] flex-1">
            <Field
              label="New expense category"
              error={categoryError || undefined}
            >
              <TextInput
                value={newCategory}
                placeholder="e.g. Family"
                onChange={(event) => {
                  setNewCategory(event.target.value)
                  setCategoryError('')
                  setCategoryNotice('')
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addCategory()
                  }
                }}
              />
            </Field>
          </div>
          <Button variant="subtle" onClick={addCategory}>
            <Plus className="h-4 w-4" />
            Add category
          </Button>
        </div>
        {categoryNotice ? (
          <p className="mt-2 text-xs text-gold">{categoryNotice}</p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-elevated p-3">
          <div>
            <p className="text-xs text-ink">Monthly savings target</p>
            <p className="text-[11px] text-faint">
              Drives the savings chart and the progress ring
            </p>
          </div>
          <BudgetInput
            key={`savings-${data.savingsTarget}`}
            value={data.savingsTarget}
            label="Monthly savings target"
            onSave={(next) =>
              mutate((current) => ({ ...current, savingsTarget: next }))
            }
          />
        </div>
      </Card>

      <Card className="p-5">
        <CardHeader
          title="Transaction history"
          subtitle={`${formatMonth(month)} · ${monthTx.length} entries`}
          action={
            <Button
              size="sm"
              variant="subtle"
              onClick={() => setEditor({ transaction: null })}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          }
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TextInput
            value={search}
            aria-label="Search transactions"
            placeholder="Search notes or categories"
            className="w-full py-1.5 text-xs sm:max-w-xs"
            onChange={(event) => setSearch(event.target.value)}
          />
          <Segmented
            ariaLabel="Transaction type filter"
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'income', label: 'Income' },
              { value: 'expense', label: 'Expenses' },
            ]}
          />
        </div>

        <div className="mt-3 divide-y divide-line">
          {filtered.map((transaction) => (
            <div
              key={transaction.id}
              className="group flex items-center gap-3 py-2.5"
            >
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                  transaction.kind === 'income'
                    ? 'border-sage/25 bg-sage/10 text-sage'
                    : 'border-line bg-elevated text-muted',
                )}
              >
                {transaction.kind === 'income' ? (
                  <ArrowDownLeft className="h-4 w-4" />
                ) : (
                  <ArrowUpRight className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-ink">
                  {transaction.note || transaction.category}
                </p>
                <p className="text-[11px] text-faint">
                  {transaction.category} ·{' '}
                  {formatDayMedium(transaction.date)}
                </p>
              </div>
              <span
                className={cn(
                  'shrink-0 text-sm font-medium tabular-nums',
                  transaction.kind === 'income' ? 'text-sage' : 'text-ink',
                )}
              >
                {transaction.kind === 'income' ? '+' : '−'}
                {formatMoney(transaction.amount, currency)}
              </span>
              <div className="flex shrink-0 gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                <IconButton
                  label={`Edit ${transaction.note || transaction.category}`}
                  onClick={() => setEditor({ transaction })}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  label={`Delete ${transaction.note || transaction.category}`}
                  className="hover:text-rose"
                  onClick={() => setDeleting(transaction)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </div>
          ))}
          {filtered.length === 0 ? (
            <EmptyState
              className="mt-3"
              icon={<Wallet className="h-4 w-4" />}
              title={
                monthTx.length === 0
                  ? 'Nothing recorded this month'
                  : 'No entries match'
              }
              description={
                monthTx.length === 0
                  ? 'Record income and expenses as they happen — a few seconds each.'
                  : 'Try a different filter or clear the search.'
              }
              action={
                monthTx.length === 0 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setEditor({ transaction: null })}
                  >
                    Record a transaction
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSearch('')
                      setTypeFilter('all')
                    }}
                  >
                    Clear filters
                  </Button>
                )
              }
            />
          ) : null}
        </div>
      </Card>

      {editor !== null ? (
        <TransactionFormModal
          key={editor.transaction?.id ?? 'new-transaction'}
          initial={editor.transaction}
          expenseCategories={data.expenseCategories}
          onClose={() => setEditor(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this transaction?"
        description={
          deleting
            ? `${deleting.note || deleting.category} — ${formatMoney(deleting.amount, currency)} on ${formatDayMedium(deleting.date)}.`
            : ''
        }
        confirmLabel="Delete entry"
        onConfirm={removeTransaction}
        onClose={() => setDeleting(null)}
      />

      <ConfirmDialog
        open={removingCategory !== null}
        title="Remove this category?"
        description={
          removingCategory
            ? `${removingCategory} will be removed from your budget list. Past transactions keep the label and still count in spending.`
            : ''
        }
        confirmLabel="Remove category"
        onConfirm={() => {
          if (removingCategory === SAVINGS_CATEGORY) {
            setCategoryNotice(
              'Savings stays available so your savings tracking keeps working.',
            )
            setRemovingCategory(null)
            return
          }
          removeCategory()
        }}
        onClose={() => setRemovingCategory(null)}
      />
    </div>
  )
}
