import { api } from '../api'
import { CrudPage } from '../components/CrudPage'
import { Field } from '../components/ui'
import { formatCnpj } from '../format'

export function SuppliersPage() {
  return (
    <CrudPage
      title="Suppliers"
      noun="supplier"
      resource={api.suppliers}
      columns={[
        { label: 'CNPJ', render: (s) => formatCnpj(s.cnpj) },
        { label: 'Phone', render: (s) => s.phone },
        { label: 'Email', render: (s) => s.email },
      ]}
      fields={(supplier) => (
        <>
          <Field label="Name"><input name="name" required maxLength={30} defaultValue={supplier?.name} /></Field>
          <Field label="CNPJ" hint={supplier ? "The CNPJ can't be changed." : '14 digits, with or without punctuation'}>
            <input
              name="cnpj"
              required
              readOnly={supplier !== null}
              defaultValue={supplier ? formatCnpj(supplier.cnpj) : undefined}
            />
          </Field>
          <Field label="Phone"><input name="phone" type="tel" required maxLength={30} defaultValue={supplier?.phone} /></Field>
          <Field label="Email"><input name="email" type="email" required maxLength={30} defaultValue={supplier?.email} /></Field>
        </>
      )}
      toInput={(form) => ({
        name: String(form.get('name')),
        cnpj: String(form.get('cnpj')),
        phone: String(form.get('phone')),
        email: String(form.get('email')),
      })}
    />
  )
}
