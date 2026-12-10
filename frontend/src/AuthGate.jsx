import { useEffect, useState } from 'react'
import App from './App'
import AuthScreen from './AuthScreen'
import { AUTH_EXPIRED_EVENT, apiRequest, clearToken, getToken } from './api'

export default function AuthGate() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(Boolean(getToken()))
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    if (getToken()) {
      apiRequest('/auth/me')
        .then(setUser)
        .catch(() => clearToken())
        .finally(() => setChecking(false))
    }

    const onExpired = () => {
      setUser(null)
      setNotice('Your session has expired. Please sign in again.')
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  const logout = () => {
    clearToken()
    setUser(null)
    setNotice(null)
  }

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading…</div>
  }

  if (!user) {
    return (
      <AuthScreen
        notice={notice}
        onAuthenticated={(u) => {
          setUser(u)
          setNotice(null)
        }}
      />
    )
  }

  return <App user={user} onLogout={logout} />
}
