import { useState } from 'react'
import { api, isLowStock, type Category, type Product, type ProductInput, type Supplier } from '../api'
import { useAuth } from '../auth/context'
import { ErrorText, FormDialog } from '../components/FormDialog'
import { Field, PageHeader, Pending, StockGauge } from '../components/ui'
import { formatMoney, nameOf } from '../format'
import { useLoad } from '../hooks/useLoad'

async function load() {
  const [products, categories, suppliers] = await Promise.all([
    api.products.list(),
    api.categories.list(),
    api.suppliers.list(),
  ])
  return { products, categories, suppliers }
}

type Status = 'active' | 'low' | 'inactive' | 'all'

function matches(product: Product, search: string, status: Status) {
  const text = search.trim().toLowerCase()
  if (!`${product.code} ${product.name}`.toLowerCase().includes(text)) return false
  if (status === 'all') return true
  if (status === 'inactive') return !product.active
  return product.active && (status === 'active' || isLowStock(product))
}

export function ProductsPage() {
  const isAdmin = useAuth().user?.role === 'ADMIN'
  const { data, error, reload } = useLoad(load)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<Status>('all')
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [toggling, setToggling] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)

  if (!data) return <Pending error={error} />
  const { products, categories, suppliers } = data
  const visible = products.filter((p) => matches(p, search, status))

  return (
    <>
      <PageHeader title="Products">
        {isAdmin && (
          <button type="button" className="button primary" onClick={() => setEditing('new')}>
            Add product
          </button>
        )}
      </PageHeader>
      {error && <ErrorText>{error}</ErrorText>}

      <div className="filters">
        <Field label="Search">
          <input type="search" placeholder="Name or code" value={search} onChange={(e) => setSearch(e.target.value)} />
        </Field>
        <Field label="Show">
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            <option value="all">All products</option>
            <option value="active">Active</option>
            <option value="low">Low stock</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </div>

      {visible.length === 0 ? (
        <p className="empty">No products match. Try another search or filter.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Supplier</th>
              <th className="number">Price</th>
              <th>Stock</th>
              {isAdmin && <th><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((product) => (
              <tr key={product.id} className={product.active ? undefined : 'inactive'}>
                <td>
                  <strong>{product.name}</strong>
                  <span className="muted">{product.code}{!product.active && ', inactive'}</span>
                </td>
                <td data-label="Category">{nameOf(categories, product.categoryId)}</td>
                <td data-label="Supplier">{nameOf(suppliers, product.supplierId)}</td>
                <td data-label="Price" className="number">{formatMoney(product.price)}</td>
                <td data-label="Stock"><StockGauge product={product} /></td>
                {isAdmin && (
                  <td className="actions">
                    <button type="button" aria-label={`Edit ${product.name}`} onClick={() => setEditing(product)}>Edit</button>
                    <button type="button" aria-label={`${product.active ? 'Deactivate' : 'Activate'} ${product.name}`} onClick={() => setToggling(product)}>
                      {product.active ? 'Deactivate' : 'Activate'}
                    </button>
                    {!product.hasMovements && (
                      <button type="button" aria-label={`Delete ${product.name}`} onClick={() => setDeleting(product)}>Delete</button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {editing && (
        <ProductDialog
          product={editing === 'new' ? null : editing}
          categories={categories}
          suppliers={suppliers}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
      {toggling && (
        <FormDialog
          title={`${toggling.active ? 'Deactivate' : 'Activate'} ${toggling.name}?`}
          submitLabel={toggling.active ? 'Deactivate' : 'Activate'}
          onClose={() => setToggling(null)}
          onSubmit={async () => {
            await api.products.update(toggling.id, { ...toggling, active: !toggling.active })
            reload()
          }}
        >
          <p>
            {toggling.active
              ? 'Its history stays, but operators can no longer record new movements for it.'
              : 'Operators can record movements for it again.'}
          </p>
        </FormDialog>
      )}
      {deleting && (
        <FormDialog
          title={`Delete ${deleting.name}?`}
          submitLabel="Delete"
          onClose={() => setDeleting(null)}
          onSubmit={async () => {
            await api.products.remove(deleting.id)
            reload()
          }}
        >
          <p>This can't be undone.</p>
        </FormDialog>
      )}
    </>
  )
}

interface ProductDialogProps {
  product: Product | null
  categories: Category[]
  suppliers: Supplier[]
  onClose(): void
  onSaved(): void
}

function ProductDialog({ product, categories, suppliers, onClose, onSaved }: ProductDialogProps) {
  async function save(form: FormData) {
    const input: ProductInput = {
      code: String(form.get('code')),
      name: String(form.get('name')),
      price: Number(form.get('price')),
      minimumStock: Number(form.get('minimumStock')),
      categoryId: Number(form.get('categoryId')),
      supplierId: Number(form.get('supplierId')),
      active: product?.active ?? true,
    }
    await (product ? api.products.update(product.id, input) : api.products.create(input))
    onSaved()
  }

  return (
    <FormDialog
      title={product ? `Edit ${product.name}` : 'Add product'}
      submitLabel={product ? 'Save changes' : 'Add product'}
      onSubmit={save}
      onClose={onClose}
    >
      <Field label="Name"><input name="name" required defaultValue={product?.name} /></Field>
      <Field label="Code"><input name="code" required defaultValue={product?.code} /></Field>
      <div className="field-row">
        <Field label="Price (R$)">
          <input name="price" type="number" min="0" step="0.01" required defaultValue={product?.price} />
        </Field>
        <Field label="Minimum stock">
          <input name="minimumStock" type="number" min="0" step="1" required defaultValue={product?.minimumStock} />
        </Field>
      </div>
      <Field label="Category">
        <select name="categoryId" required defaultValue={product?.categoryId ?? ''}>
          <option value="" disabled>Choose a category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Supplier">
        <select name="supplierId" required defaultValue={product?.supplierId ?? ''}>
          <option value="" disabled>Choose a supplier</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Field>
    </FormDialog>
  )
}
