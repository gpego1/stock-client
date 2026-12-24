import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth/context'
import { FormDialog } from './FormDialog'

export function Layout() {
  const { user, signOut, refresh } = useAuth()
  const [resetting, setResetting] = useState(false)

  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="brand">Stock control</p>
        <nav aria-label="Main">
          <NavLink to="/" end>Overview</NavLink>
          <NavLink to="/products">Products</NavLink>
          <NavLink to="/movements">Movements</NavLink>
          {user?.role === 'ADMIN' && (
            <>
              <NavLink to="/categories">Categories</NavLink>
              <NavLink to="/suppliers">Suppliers</NavLink>
              <NavLink to="/users">Users</NavLink>
            </>
          )}
        </nav>
        <div className="account">
          <p>
            <strong>{user?.name}</strong>
            <span>{user?.role === 'ADMIN' ? 'Admin' : 'Operator'}</span>
          </p>
          <button type="button" onClick={signOut}>Sign out</button>
          <button type="button" onClick={() => setResetting(true)}>Reset demo data</button>
        </div>
      </aside>
      <main>
        <Outlet />
      </main>
      {resetting && (
        <FormDialog
          title="Reset demo data?"
          submitLabel="Reset demo data"
          onClose={() => setResetting(false)}
          onSubmit={async () => {
            await api.resetDemoData()
            await refresh()
          }}
        >
          <p>Everything you added or changed is replaced by the original demo data, and you are signed out.</p>
        </FormDialog>
      )}
    </div>
  )
}
