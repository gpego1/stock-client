import { api, type Role } from '../api'
import { useAuth } from '../auth/context'
import { CrudPage } from '../components/CrudPage'
import { Field } from '../components/ui'

export function UsersPage() {
  const { refresh } = useAuth()
  return (
    <CrudPage
      title="Users"
      noun="user"
      resource={api.users}
      onChanged={refresh}
      columns={[
        { label: 'Email', render: (u) => u.email },
        { label: 'Role', render: (u) => (u.role === 'ADMIN' ? 'Admin' : 'Operator') },
      ]}
      fields={(user) => (
        <>
          <Field label="Name"><input name="name" required maxLength={50} defaultValue={user?.name} /></Field>
          <Field label="Email"><input name="email" type="email" required maxLength={100} defaultValue={user?.email} /></Field>
          <Field label="Role">
            <select name="role" defaultValue={user?.role ?? 'OPERATOR'}>
              <option value="OPERATOR">Operator</option>
              <option value="ADMIN">Admin</option>
            </select>
          </Field>
          <Field label="Password" hint={user ? 'Leave blank to keep the current one' : 'At least 6 characters'}>
            <input name="password" type="password" minLength={6} required={!user} autoComplete="new-password" />
          </Field>
        </>
      )}
      toInput={(form) => ({
        name: String(form.get('name')),
        email: String(form.get('email')),
        role: form.get('role') as Role,
        password: String(form.get('password')),
      })}
    />
  )
}
