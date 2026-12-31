const API_BASE = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'lb_token'
const COMPANY_KEY = 'lb_company_id'

export class ApiError extends Error {
  constructor(message, status = 0, errors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors || {}
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Storage can be unavailable (e.g. private mode); the session still works until refresh.
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage errors while logging out.
  }
}

/** The company the user picked last (used to restore the active company on refresh). */
export function getStoredCompanyId() {
  try {
    return localStorage.getItem(COMPANY_KEY)
  } catch {
    return null
  }
}

export function setStoredCompanyId(id) {
  try {
    if (id === null || id === undefined) localStorage.removeItem(COMPANY_KEY)
    else localStorage.setItem(COMPANY_KEY, String(id))
  } catch {
    // Storage can be unavailable (e.g. private mode); switching still works for this visit.
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Unable to reach the server. Check your connection and try again.')
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || 'Something went wrong. Please try again.',
      response.status,
      data?.errors,
    )
  }

  return data ?? {}
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  me: (token) => request('/auth/me', { token }),
}

export const companyApi = {
  list: (token) => request('/company', { token }),
  create: (payload, token) => request('/company', { method: 'POST', body: payload, token }),
  update: (id, payload, token) => request(`/company/${id}`, { method: 'PUT', body: payload, token }),
}

export const settingsApi = {
  get: (companyId, token) => request(`/company/${companyId}/settings`, { token }),
  saveKey: (companyId, key, value, token) =>
    request(`/company/${companyId}/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: { value },
      token,
    }),
  clear: (companyId, token) => request(`/company/${companyId}/settings`, { method: 'DELETE', token }),
}
