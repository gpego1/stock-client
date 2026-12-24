import { Link } from 'react-router'
import { api, isLowStock } from '../api'
import { PageHeader, Pending, StockGauge } from '../components/ui'
import { formatDate, formatQuantity, nameOf, newestFirst } from '../format'
import { useLoad } from '../hooks/useLoad'

const WEEK = 7 * 86_400_000

async function load() {
  const [products, movements] = await Promise.all([api.products.list(), api.movements.list()])
  const since = new Date(Date.now() - WEEK).toISOString()
  const active = products.filter((p) => p.active)
  return {
    products,
    activeCount: active.length,
    low: active.filter(isLowStock).sort((a, b) => a.currentStock - b.currentStock),
    units: products.reduce((total, p) => total + p.currentStock, 0),
    thisWeek: movements.filter((m) => m.occurredAt >= since).length,
    latest: movements.toSorted(newestFirst).slice(0, 5),
  }
}

export function DashboardPage() {
  const { data, error } = useLoad(load)
  if (!data) return <Pending error={error} />
  const { products, activeCount, low, units, thisWeek, latest } = data

  return (
    <>
      <PageHeader title="Overview" />
      <dl className="totals">
        <div><dt>Active products</dt><dd>{activeCount}</dd></div>
        <div><dt>Units in stock</dt><dd>{units}</dd></div>
        <div><dt>Movements in the last 7 days</dt><dd>{thisWeek}</dd></div>
      </dl>

      <section>
        <h2>
          {low.length === 0
            ? 'Every product is above its minimum'
            : `${low.length} ${low.length === 1 ? 'product is' : 'products are'} at or below the minimum`}
        </h2>
        <ul className="shelves">
          {low.map((product) => (
            <li key={product.id}>
              <div><strong>{product.name}</strong><span className="muted">{product.code}</span></div>
              <StockGauge product={product} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Latest movements</h2>
        {latest.length === 0 && <p className="muted">No movements recorded yet.</p>}
        <ul className="latest">
          {latest.map((m) => (
            <li key={m.id}>
              <span className={`quantity ${m.type}`}>{formatQuantity(m)}</span>
              <span>{nameOf(products, m.productId)}</span>
              <time className="muted" dateTime={m.occurredAt}>{formatDate(m.occurredAt)}</time>
            </li>
          ))}
        </ul>
        <Link to="/movements">See all movements</Link>
      </section>
    </>
  )
}
