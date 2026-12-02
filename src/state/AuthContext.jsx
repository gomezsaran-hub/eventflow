import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient.js'
import { logout } from '../services/api/authService.js'

const AuthContext = createContext(null)

const VALID_ROLES = ['attendee', 'organizer', 'staff']

export function getRoleHomePath(role) {
  const routes = {
    attendee: '/',
    organizer: '/admin',
    staff: '/staff',
  }

  return routes[role] || null
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false)
      return undefined
    }

    let isMounted = true
    const supabase = getSupabaseClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession)
        setErrorMessage('')
      }
    })

    async function loadSession() {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (error) {
          throw error
        }
        if (isMounted) {
          setSession(data.session)
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(`No se pudo recuperar la sesión: ${error.message}`)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadSession()

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const user = session?.user ?? null
  const candidateRole = user?.user_metadata?.role
  const role = VALID_ROLES.includes(candidateRole) ? candidateRole : null

  const value = useMemo(
    () => ({
      session,
      user,
      role,
      isAuthenticated: Boolean(user),
      isLoading,
      errorMessage,
      signOut: logout,
    }),
    [session, user, role, isLoading, errorMessage],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.')
  }

  return context
}
