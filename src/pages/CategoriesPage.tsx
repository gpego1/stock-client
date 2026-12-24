import { api } from '../api'
import { CrudPage } from '../components/CrudPage'
import { Field } from '../components/ui'

export function CategoriesPage() {
  return (
    <CrudPage
      title="Categories"
      noun="category"
      resource={api.categories}
      columns={[{ label: 'Description', render: (c) => c.description }]}
      fields={(category) => (
        <>
          <Field label="Name"><input name="name" required maxLength={30} defaultValue={category?.name} /></Field>
          <Field label="Description">
            <input name="description" required maxLength={255} defaultValue={category?.description} />
          </Field>
        </>
      )}
      toInput={(form) => ({
        name: String(form.get('name')),
        description: String(form.get('description')),
      })}
    />
  )
}
