import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { CashflowPoint, DayPoint, WeekPoint } from '../lib/compute'
import {
  formatCompactMoney,
  formatMoney,
  formatPercent,
} from '../lib/format'
import type { CurrencyCode, ResolvedTheme } from '../lib/types'
import { usePrefersReducedMotion } from '../lib/motion'
import { useStore } from '../store/AppStore'

export interface Palette {
  grid: string
  axis: string
  gold: string
  sage: string
  blue: string
  rose: string
  violet: string
  muted: string
  surface: string
}

const PALETTES: Record<ResolvedTheme, Palette> = {
  dark: {
    grid: '#1f2937',
    axis: '#8b99ab',
    gold: '#d2b47a',
    sage: '#8fb59a',
    blue: '#8fb3d3',
    rose: '#d99aa0',
    violet: '#b4a6d4',
    muted: '#5f6f82',
    surface: '#10161f',
  },
  light: {
    grid: '#e7e2d7',
    axis: '#6b7280',
    gold: '#9c7737',
    sage: '#527a60',
    blue: '#41678c',
    rose: '#a4505a',
    violet: '#6f5d9a',
    muted: '#a3a8b2',
    surface: '#ffffff',
  },
}

export function usePalette(): Palette {
  const { theme } = useStore()
  return PALETTES[theme]
}

export function donutColors(palette: Palette): string[] {
  return [
    palette.gold,
    palette.blue,
    palette.sage,
    palette.rose,
    palette.violet,
    palette.muted,
  ]
}

interface TooltipEntry {
  name?: string | number
  value?: string | number
  color?: string
  dataKey?: string | number
}

function ChartTooltip({
  active,
  payload,
  label,
  currency,
  percent,
}: {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
  currency?: CurrencyCode
  percent?: boolean
}) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2.5 text-xs shadow-xl">
      {label !== undefined ? (
        <p className="mb-1.5 text-[10px] font-medium tracking-[0.16em] text-faint uppercase">
          {String(label)}
        </p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, index) => (
          <div
            key={`${entry.dataKey ?? entry.name ?? index}`}
            className="flex items-center gap-2"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: entry.color ?? 'var(--app-gold)' }}
            />
            <span className="text-muted">{String(entry.name ?? '')}</span>
            <span className="ml-4 font-medium text-ink tabular-nums">
              {percent
                ? formatPercent(Number(entry.value))
                : formatMoney(Number(entry.value), currency ?? 'TZS')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const axisTick = (fill: string) => ({
  fill,
  fontSize: 11,
  fontFamily: 'inherit',
})

/**
 * Charts animate through JS, so they need their own reduced-motion check.
 * One duration across every chart keeps the feeling consistent.
 */
function useChartMotion() {
  const reduced = usePrefersReducedMotion()
  return {
    isAnimationActive: !reduced,
    animationDuration: 700,
    animationEasing: 'ease-out' as const,
  }
}

export function CashflowChart({
  data,
  currency,
}: {
  data: CashflowPoint[]
  currency: CurrencyCode
}) {
  const palette = usePalette()
  const motion = useChartMotion()
  return (
    <ResponsiveContainer width="100%" height={252}>
      <BarChart data={data} barGap={4} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 6" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={axisTick(palette.axis)}
          dy={6}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={62}
          tick={axisTick(palette.axis)}
          tickFormatter={(value: number) => formatCompactMoney(value, currency)}
        />
        <Tooltip
          cursor={{ fill: palette.grid, opacity: 0.3 }}
          content={<ChartTooltip currency={currency} />}
        />
        <Bar
          {...motion}
          dataKey="income"
          name="Income"
          fill={palette.sage}
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
        />
        <Bar
          {...motion}
          dataKey="expense"
          name="Expenses"
          fill={palette.gold}
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function SavingsChart({
  data,
  target,
  currency,
}: {
  data: { key: string; label: string; saved: number }[]
  target: number
  currency: CurrencyCode
}) {
  const palette = usePalette()
  const motion = useChartMotion()
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 6" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={axisTick(palette.axis)}
          dy={6}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={62}
          tick={axisTick(palette.axis)}
          tickFormatter={(value: number) => formatCompactMoney(value, currency)}
        />
        <Tooltip content={<ChartTooltip currency={currency} />} />
        {target > 0 ? (
          <ReferenceLine
            y={target}
            stroke={palette.gold}
            strokeDasharray="5 5"
            strokeOpacity={0.55}
          />
        ) : null}
        <Line
          {...motion}
          type="monotone"
          dataKey="saved"
          name="Saved"
          stroke={palette.sage}
          strokeWidth={2.5}
          dot={{ r: 3, fill: palette.sage, strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function SpendingDonut({
  data,
  currency,
}: {
  data: { category: string; amount: number }[]
  currency: CurrencyCode
}) {
  const palette = usePalette()
  const motion = useChartMotion()
  const colors = donutColors(palette)
  const total = data.reduce((sum, entry) => sum + entry.amount, 0)
  return (
    <div className="relative h-[232px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            {...motion}
            data={data}
            dataKey="amount"
            nameKey="category"
            innerRadius={62}
            outerRadius={92}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell
                key={entry.category}
                fill={colors[index % colors.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip currency={currency} />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] tracking-[0.18em] text-faint uppercase">
          Spent
        </span>
        <span className="mt-1 text-sm font-semibold text-ink tabular-nums">
          {formatCompactMoney(total, currency)}
        </span>
      </div>
    </div>
  )
}

export function ProductivityChart({ data }: { data: DayPoint[] }) {
  const palette = usePalette()
  const motion = useChartMotion()
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 6" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={axisTick(palette.axis)}
          dy={6}
        />
        <YAxis
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          width={40}
          tick={axisTick(palette.axis)}
          tickFormatter={(value: number) => `${value}%`}
        />
        <Tooltip content={<ChartTooltip percent />} />
        <Line
          {...motion}
          type="monotone"
          dataKey="taskPct"
          name="Tasks"
          stroke={palette.gold}
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5 }}
        />
        <Line
          {...motion}
          type="monotone"
          dataKey="habitPct"
          name="Habits"
          stroke={palette.sage}
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function ConsistencyChart({ data }: { data: WeekPoint[] }) {
  const palette = usePalette()
  const motion = useChartMotion()
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 6" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={axisTick(palette.axis)}
          dy={6}
          interval="preserveStartEnd"
        />
        <YAxis
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          width={40}
          tick={axisTick(palette.axis)}
          tickFormatter={(value: number) => `${value}%`}
        />
        <Tooltip
          cursor={{ fill: palette.grid, opacity: 0.3 }}
          content={<ChartTooltip percent />}
        />
        <Bar
          {...motion}
          dataKey="value"
          name="Consistency"
          fill={palette.gold}
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function HabitMonthChart({
  data,
}: {
  data: { key: string; label: string; value: number }[]
}) {
  const palette = usePalette()
  const motion = useChartMotion()
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 6" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={axisTick(palette.axis)}
          dy={6}
        />
        <YAxis
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          width={40}
          tick={axisTick(palette.axis)}
          tickFormatter={(value: number) => `${value}%`}
        />
        <Tooltip
          cursor={{ fill: palette.grid, opacity: 0.3 }}
          content={<ChartTooltip percent />}
        />
        <Bar
          {...motion}
          dataKey="value"
          name="Habit completion"
          fill={palette.sage}
          radius={[4, 4, 0, 0]}
          maxBarSize={40}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
