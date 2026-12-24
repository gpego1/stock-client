import { api } from '../api'
import { useAuth } from '../auth/context'
import { Pending } from '../components/ui'
import { useLoad } from '../hooks/useLoad'

export function SignInPage() {
  const { signIn } = useAuth()
  const { data: users, error } = useLoad(api.session.demoUsers)

  return (
    <main className="sign-in">
      <h1>Stock control</h1>
      <p>Choose who to sign in as. This is a demo, so no password is needed.</p>
      {!users ? (
        <Pending error={error} />
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user.id}>
              <button type="button" onClick={() => signIn(user.id)}>
                <strong>{user.name}</strong>
                <span>
                  {user.role === 'ADMIN'
                    ? 'Admin: manages products, categories, suppliers and users'
                    : 'Operator: records stock going in and out'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
