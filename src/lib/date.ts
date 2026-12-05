const DAY_MS = 86_400_000

export function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value)
}

export function dateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function todayKey(): string {
  return dateKey(new Date())
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year || 1970, (month || 1) - 1, day || 1)
}

export function addDaysKey(key: string, days: number): string {
  const date = parseDateKey(key)
  date.setDate(date.getDate() + days)
  return dateKey(date)
}

export function addMonthsKey(key: string, months: number): string {
  const date = parseDateKey(key)
  date.setDate(1)
  date.setMonth(date.getMonth() + months)
  return dateKey(date).slice(0, 7)
}

export function diffDays(from: string, to: string): number {
  return Math.round(
    (parseDateKey(to).getTime() - parseDateKey(from).getTime()) / DAY_MS,
  )
}

export function formatDayLong(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function formatDayMedium(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function formatDayNumeric(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

export function formatFullDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function weekdayNarrow(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', { weekday: 'narrow' })
}

export function weekdayShort(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', { weekday: 'short' })
}

export function monthKeyOf(key: string): string {
  return key.slice(0, 7)
}

export function formatMonth(monthKey: string): string {
  return parseDateKey(`${monthKey}-01`).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  })
}

export function formatMonthShort(monthKey: string): string {
  return parseDateKey(`${monthKey}-01`).toLocaleDateString('en-GB', {
    month: 'short',
    year: '2-digit',
  })
}

export function monthShortName(monthKey: string): string {
  return parseDateKey(`${monthKey}-01`).toLocaleDateString('en-GB', {
    month: 'short',
  })
}

/** Monday-based week start by default. */
export function startOfWeekKey(key: string, weekStartsOn = 1): string {
  const date = parseDateKey(key)
  const day = date.getDay()
  const offset = (day - weekStartsOn + 7) % 7
  date.setDate(date.getDate() - offset)
  return dateKey(date)
}

export function weekKeys(key: string, weekStartsOn = 1): string[] {
  const start = startOfWeekKey(key, weekStartsOn)
  return Array.from({ length: 7 }, (_, index) => addDaysKey(start, index))
}

export function lastNDayKeys(count: number, end: string = todayKey()): string[] {
  return Array.from({ length: count }, (_, index) =>
    addDaysKey(end, index - count + 1),
  )
}

export function rangeKeys(from: string, to: string): string[] {
  const size = diffDays(from, to)
  if (size < 0) return []
  return Array.from({ length: size + 1 }, (_, index) => addDaysKey(from, index))
}

export function lastNMonthKeys(count: number): string[] {
  const now = new Date()
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1)
    return dateKey(date).slice(0, 7)
  })
}

export function monthDayKeys(monthKey: string): string[] {
  const start = parseDateKey(`${monthKey}-01`)
  const daysInMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
  return Array.from({ length: daysInMonth }, (_, index) =>
    addDaysKey(dateKey(start), index),
  )
}

/** 0 = Sunday, 1 = Monday … */
export function weekdayIndex(key: string): number {
  return parseDateKey(key).getDay()
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours()
  if (hour < 5) return 'Late night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function timeLabel(time: string): string {
  if (!time) return ''
  const [rawHour, rawMinute] = time.split(':').map(Number)
  if (Number.isNaN(rawHour)) return ''
  const suffix = rawHour < 12 ? 'AM' : 'PM'
  const hour = rawHour % 12 === 0 ? 12 : rawHour % 12
  return `${hour}:${pad2(rawMinute || 0)} ${suffix}`
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'just now'
  const seconds = Math.round((Date.now() - then) / 1000)
  if (seconds < 20) return 'just now'
  if (seconds < 90) return 'a minute ago'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatDayMedium(dateKey(new Date(then)))
}
