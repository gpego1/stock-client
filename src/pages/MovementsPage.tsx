import { useState } from 'react'
import { api, type MovementType, type Product, type StockMovement } from '../api'
import { useAuth } from '../auth/context'
import { ErrorText, FormDialog } from '../components/FormDialog'
import { Field, PageHeader, Pending } from '../components/ui'
import { formatDate, formatQuantity, nameOf, newestFirst } from '../format'
import { useLoad } from '../hooks/useLoad'

async function load() {
  const [movements, products, users] = await Promise.all([
    api.movements.list(),
    api.products.list(),
    api.users.list(),
  ])
  return { movements: movements.toSorted(newestFirst), products, users }
}

export function MovementsPage() {
  const isOperator = useAuth().user?.role === 'OPERATOR'
  const { data, error, reload } = useLoad(load)
  const [productId, setProductId] = useState('')
  const [type, setType] = useState<MovementType | ''>('')
  const [recording, setRecording] = useState(false)
  const [reversing, setReversing] = useState<StockMovement | null>(null)

  if (!data) return <Pending error={error} />
  const { movements, products, users } = data
  const reversedIds = new Set(movements.map((m) => m.reversalOfId))
  const visible = movements.filter(
    (m) => (!productId || m.productId === Number(productId)) && (!type || m.type === type),
  )

  return (
    <>
      <PageHeader title="Movements">
        {isOperator && (
          <button type="button" className="button primary" onClick={() => setRecording(true)}>
            Record movement
          </button>
        )}
      </PageHeader>
      {error && <ErrorText>{error}</ErrorText>}

      <div className="filters">
        <Field label="Product">
          <select value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">All products</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Type">
          <select value={type} onChange={(e) => setType(e.target.value as MovementType | '')}>
            <option value="">In and out</option>
            <option value="IN">In</option>
            <option value="OUT">Out</option>
          </select>
        </Field>
      </div>

      {visible.length === 0 ? (
        <p className="empty">No movements match these filters.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th className="number">Quantity</th>
              <th>Note</th>
              <th>Recorded by</th>
              <th>Date</th>
              {isOperator && <th><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((m) => {
              const reversed = reversedIds.has(m.id)
              return (
                <tr key={m.id}>
                  <td><strong>{nameOf(products, m.productId)}</strong></td>
                  <td data-label="Quantity" className="number">
                    <span className={`quantity ${m.type}`}>{formatQuantity(m)}</span>
                  </td>
                  <td data-label="Note">{m.note || 'None'}</td>
                  <td data-label="Recorded by">{nameOf(users, m.userId)}</td>
                  <td data-label="Date"><time dateTime={m.occurredAt}>{formatDate(m.occurredAt)}</time></td>
                  {isOperator && (
                    <td className="actions">
                      {reversed && <span className="muted">Reversed</span>}
                      {!reversed && m.reversalOfId === null && (
                        <button
                          type="button"
                          aria-label={`Reverse ${formatQuantity(m)} ${nameOf(products, m.productId)}`}
                          onClick={() => setReversing(m)}
                        >
                          Reverse
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {recording && (
        <MovementDialog
          products={products.filter((p) => p.active)}
          onClose={() => setRecording(false)}
          onSaved={reload}
        />
      )}
      {reversing && (
        <FormDialog
          title="Reverse this movement?"
          submitLabel="Reverse"
          onClose={() => setReversing(null)}
          onSubmit={async () => {
            await api.movements.reverse(reversing.id)
            reload()
          }}
        >
          <p>
            This records {reversing.quantity} × {nameOf(products, reversing.productId)} going{' '}
            {reversing.type === 'IN' ? 'out' : 'in'}. The original stays in the history.
          </p>
        </FormDialog>
      )}
    </>
  )
}

interface MovementDialogProps {
  products: Product[]
  onClose(): void
  onSaved(): void
}

function MovementDialog({ products, onClose, onSaved }: MovementDialogProps) {
  const [productId, setProductId] = useState('')
  const product = products.find((p) => p.id === Number(productId))

  async function save(form: FormData) {
    await api.movements.create({
      productId: Number(productId),
      type: form.get('type') as MovementType,
      quantity: Number(form.get('quantity')),
      note: String(form.get('note')),
    })
    onSaved()
  }

  return (
    <FormDialog title="Record movement" submitLabel="Record movement" onSubmit={save} onClose={onClose}>
      <Field label="Product" hint={product && `${product.currentStock} in stock, minimum ${product.minimumStock}`}>
        <select required value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="" disabled>Choose a product</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <fieldset className="direction">
        <legend>Direction</legend>
        <label><input type="radio" name="type" value="IN" defaultChecked /> In</label>
        <label><input type="radio" name="type" value="OUT" /> Out</label>
      </fieldset>
      <Field label="Quantity"><input name="quantity" type="number" min="1" step="1" required /></Field>
      <Field label="Note (optional)"><input name="note" /></Field>
    </FormDialog>
  )
}
