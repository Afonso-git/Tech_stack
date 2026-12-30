export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')

const TOKEN_KEY = 'log_analyzer_token'

export const getToken = () => window.localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => window.localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => window.localStorage.removeItem(TOKEN_KEY)

/** Fired when the API rejects the stored token, so the app can return to the login screen. */
export const AUTH_EXPIRED_EVENT = 'auth:expired'

function formatError(detail, status) {
  if (Array.isArray(detail)) {
    // FastAPI validation errors: [{loc: [..., 'password'], msg: '...'}]
    return detail.map((item) => `${item.loc?.at(-1)}: ${item.msg}`).join('; ')
  }
  return detail || `Request failed (${status})`
}

export async function apiRequest(path, options = {}) {
  // Online demo: answered in the browser with recorded reports, without a backend.
  if (import.meta.env.VITE_DEMO === 'true') {
    const { demoRequest } = await import('./demo/demoApi')
    return demoRequest(path, options)
  }

  const token = getToken()
  const headers = { ...(options.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 && token) {
      clearToken()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    throw new Error(formatError(error.detail, response.status))
  }
  return response.status === 204 ? null : response.json()
}

export async function login(username, password) {
  const body = new URLSearchParams({ username, password })
  const data = await apiRequest('/auth/login', { method: 'POST', body })
  setToken(data.access_token)
  return apiRequest('/auth/me')
}

export async function register(username, email, password) {
  await apiRequest('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  })
  return login(username, password)
}
