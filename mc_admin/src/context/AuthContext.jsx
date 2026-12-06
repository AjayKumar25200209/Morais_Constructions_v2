import { useMemo, useState } from 'react'
import { AuthContext } from './auth-context.js'
import { apiRequest } from '../services/api.js'

const TOKEN_KEY = 'morais_admin_access_token'
const EMAIL_KEY = 'morais_admin_email'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [email, setEmail] = useState(() => localStorage.getItem(EMAIL_KEY) || '')
  const [isReady] = useState(true)

  async function login(credentials) {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
      auth: false,
    })
    localStorage.setItem(TOKEN_KEY, result.access_token)
    localStorage.setItem(EMAIL_KEY, credentials.email)
    setToken(result.access_token)
    setEmail(credentials.email)
  }

  async function logout() {
    const accessToken = localStorage.getItem(TOKEN_KEY)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
    setToken(null)
    setEmail('')

    if (!accessToken) return

    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        dispatchUnauthorized: false,
      })
    } catch {
      // The browser is already logged out; API acknowledgement is best-effort.
    }
  }

  const value = useMemo(
    () => ({ token, email, isReady, login, logout }),
    [token, email, isReady],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}