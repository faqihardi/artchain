import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, session } from '../lib/api'
import type { ApiError } from '../types/api'
import type { User } from '../types/api'

interface AuthValue {
  user: User | null
  loading: boolean
  signIn: (token: string, user: User) => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!session.getToken()) {
      setLoading(false)
      return
    }
    api.get<{ data: User }>('/user')
      .then((response) => setUser(response.data))
      .catch((error: ApiError) => {
        if (error.status === 401) {
          session.clear()
          setUser(null)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const signIn = useCallback((token: string, nextUser: User) => {
    session.setToken(token)
    setUser(nextUser)
  }, [])

  const signOut = useCallback(async () => {
    try {
      if (session.getToken()) await api.post('/logout')
    } finally {
      session.clear()
      setUser(null)
    }
  }, [])

  const value = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
