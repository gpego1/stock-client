import { createContext, useContext } from 'react'
import type { User } from '../api'

export interface Auth {
  user: User | null
  signIn(userId: number): Promise<void>
  signOut(): Promise<void>
  /** Reads the session again, after something else changed it. */
  refresh(): Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}
