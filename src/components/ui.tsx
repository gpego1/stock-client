import type { ReactNode } from 'react'
import { isLowStock, type Product } from '../api'
import { ErrorText } from './FormDialog'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {children}
    </header>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

/** What a page shows until its data arrives. */
export function Pending({ error }: { error: string | null }) {
  return error ? <ErrorText>{error}</ErrorText> : <p className="muted">Loading…</p>
}

/** A shelf: the fill is the current stock, the upright post is the minimum. */
export function StockGauge({ product }: { product: Product }) {
  const { currentStock, minimumStock } = product
  const low = product.active && isLowStock(product)
  const scale = Math.max(currentStock, minimumStock * 2, 1)
  return (
    <div className={low ? 'gauge low' : 'gauge'}>
      <span className="gauge-count">{currentStock}</span>
      <span className="gauge-shelf" aria-hidden="true">
        <span className="gauge-fill" style={{ width: `${(currentStock / scale) * 100}%` }} />
        <span className="gauge-post" style={{ left: `${(minimumStock / scale) * 100}%` }} />
      </span>
      <span className="gauge-note">
        {low && <strong>Low, </strong>}min {minimumStock}
      </span>
    </div>
  )
}
