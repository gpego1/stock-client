import { useEffect, useState, type ReactNode } from 'react'
import { api, type User } from '../api'
import { AuthContext } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined while the session is still being read
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    api.session.current().then(setUser)
  }, [])

  if (user === undefined) return null

  return (
    <AuthContext
      value={{
        user,
        signIn: async (userId) => setUser(await api.session.signIn(userId)),
        signOut: async () => {
          await api.session.signOut()
          setUser(null)
        },
        refresh: async () => setUser(await api.session.current()),
      }}
    >
      {children}
    </AuthContext>
  )
}
