import type { AppData } from './types'

export function buildBackup(data: AppData): string {
  return JSON.stringify(
    {
      app: 'ORBIT',
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2,
  )
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`
}

export function buildTransactionsCsv(data: AppData): string {
  const header = [
    'Date',
    'Type',
    'Category',
    'Note',
    'Amount',
    'Currency',
  ]
  const rows = [...data.transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((transaction) => [
      transaction.date,
      transaction.kind,
      transaction.category,
      transaction.note,
      String(transaction.amount),
      data.preferences.currency,
    ])

  return [header, ...rows]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n')
}
