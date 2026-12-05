import type { CurrencyCode } from './types'

interface CurrencyConfig {
  code: CurrencyCode
  label: string
  prefix: string
  decimals: number
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  TZS: {
    code: 'TZS',
    label: 'Tanzanian Shilling',
    prefix: 'TZS ',
    decimals: 0,
  },
  KES: { code: 'KES', label: 'Kenyan Shilling', prefix: 'KSh ', decimals: 0 },
  USD: { code: 'USD', label: 'US Dollar', prefix: '$', decimals: 2 },
  EUR: { code: 'EUR', label: 'Euro', prefix: '€', decimals: 2 },
  GBP: { code: 'GBP', label: 'British Pound', prefix: '£', decimals: 2 },
}

export const CURRENCY_OPTIONS = Object.values(CURRENCIES)

export function formatMoney(
  value: number,
  currency: CurrencyCode,
  options: { signed?: boolean } = {},
): string {
  const config = CURRENCIES[currency] ?? CURRENCIES.TZS
  const safe = Number.isFinite(value) ? value : 0
  const absolute = Math.abs(safe)
  const formatted = absolute.toLocaleString('en-US', {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  })
  const sign = options.signed ? (safe < 0 ? '−' : '+') : safe < 0 ? '−' : ''
  return `${sign}${config.prefix}${formatted}`
}

export function formatCompactMoney(value: number, currency: CurrencyCode): string {
  const config = CURRENCIES[currency] ?? CURRENCIES.TZS
  const absolute = Math.abs(value)
  const sign = value < 0 ? '−' : ''
  const units: { size: number; suffix: string }[] = [
    { size: 1_000_000_000, suffix: 'B' },
    { size: 1_000_000, suffix: 'M' },
    { size: 1_000, suffix: 'K' },
  ]
  const unit = units.find((entry) => absolute >= entry.size)
  if (!unit) {
    return `${sign}${config.prefix}${absolute.toLocaleString('en-US', {
      maximumFractionDigits: 0,
    })}`
  }
  const scaled = absolute / unit.size
  const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 1
  return `${sign}${config.prefix}${scaled.toFixed(digits)}${unit.suffix}`
}

export function formatPercent(value: number, digits = 0): string {
  const safe = Number.isFinite(value) ? value : 0
  return `${safe.toFixed(digits)}%`
}

export function formatNumber(value: number): string {
  return (Number.isFinite(value) ? value : 0).toLocaleString('en-US')
}

export function formatSignedPercent(value: number): string {
  const rounded = Math.round(value)
  if (rounded > 0) return `+${rounded}%`
  return `${rounded}%`
}
