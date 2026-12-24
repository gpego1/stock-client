import { useState, type ReactNode } from 'react'
import type { Crud } from '../api'
import { useLoad } from '../hooks/useLoad'
import { ErrorText, FormDialog } from './FormDialog'
import { PageHeader, Pending } from './ui'

interface Row {
  id: number
  name: string
}

interface Props<T extends Row, Input> {
  title: string
  /** Singular and lower case: "category". */
  noun: string
  resource: Crud<T, Input>
  /** Shown after the name column. */
  columns: { label: string; render(row: T): ReactNode }[]
  /** `row` is null when creating. */
  fields(row: T | null): ReactNode
  toInput(form: FormData): Input
  onChanged?(): void
}

/** List, create, edit and delete for records that need nothing more than that. */
export function CrudPage<T extends Row, Input>(props: Props<T, Input>) {
  const { title, noun, resource, columns, fields, toInput, onChanged } = props
  const { data: rows, error, reload } = useLoad(resource.list)
  const [editing, setEditing] = useState<T | 'new' | null>(null)
  const [deleting, setDeleting] = useState<T | null>(null)

  if (!rows) return <Pending error={error} />
  const row = editing === 'new' ? null : editing

  function changed() {
    reload()
    onChanged?.()
  }

  return (
    <>
      <PageHeader title={title}>
        <button type="button" className="button primary" onClick={() => setEditing('new')}>
          Add {noun}
        </button>
      </PageHeader>
      {error && <ErrorText>{error}</ErrorText>}

      {rows.length === 0 ? (
        <p className="empty">Nothing here yet. Add the first {noun}.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              {columns.map((c) => <th key={c.label}>{c.label}</th>)}
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.name}</strong></td>
                {columns.map((c) => <td key={c.label} data-label={c.label}>{c.render(r)}</td>)}
                <td className="actions">
                  <button type="button" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r)}>Edit</button>
                  <button type="button" aria-label={`Delete ${r.name}`} onClick={() => setDeleting(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {editing && (
        <FormDialog
          title={row ? `Edit ${row.name}` : `Add ${noun}`}
          submitLabel={row ? 'Save changes' : `Add ${noun}`}
          onClose={() => setEditing(null)}
          onSubmit={async (form) => {
            const input = toInput(form)
            await (row ? resource.update(row.id, input) : resource.create(input))
            changed()
          }}
        >
          {fields(row)}
        </FormDialog>
      )}
      {deleting && (
        <FormDialog
          title={`Delete ${deleting.name}?`}
          submitLabel="Delete"
          onClose={() => setDeleting(null)}
          onSubmit={async () => {
            await resource.remove(deleting.id)
            changed()
          }}
        >
          <p>This can't be undone.</p>
        </FormDialog>
      )}
    </>
  )
}
