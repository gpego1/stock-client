import type { StockMovement } from './api'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'BRL' })
const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export const formatMoney = (value: number) => money.format(value)
export const formatDate = (iso: string) => dateTime.format(new Date(iso))
export const formatQuantity = (m: StockMovement) => `${m.type === 'IN' ? '+' : '−'}${m.quantity}`
export const formatCnpj = (cnpj: string) =>
  cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')

export const newestFirst = (a: StockMovement, b: StockMovement) =>
  b.occurredAt.localeCompare(a.occurredAt) || b.id - a.id

export const nameOf = (rows: { id: number; name: string }[], id: number) =>
  rows.find((row) => row.id === id)?.name ?? 'Unknown'
