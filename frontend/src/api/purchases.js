import { ApiError, getStoredCompanyId, getToken } from './auth.js'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function apiRequest(path, { method = 'GET', body } = {}) {
  const token = getToken()
  if (!token) {
    throw new ApiError('Authentication required. Please sign in.', 401)
  }

  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  }
  const companyId = getStoredCompanyId()
  if (companyId) headers['X-Company-Id'] = String(companyId)
  if (body !== undefined) headers['Content-Type'] = 'application/json'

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
      data?.message || `Request failed (${response.status}). Please try again.`,
      response.status,
      data?.errors,
    )
  }

  return data ?? {}
}

export const purchasesApi = {
  bootstrap: () => apiRequest('/purchases/bootstrap'),
  create: (type, payload) => apiRequest(`/purchases/${type}`, { method: 'POST', body: payload }),
  update: (type, id, payload) =>
    apiRequest(`/purchases/${type}/${id}`, { method: 'PUT', body: payload }),
  remove: (type, id) => apiRequest(`/purchases/${type}/${id}`, { method: 'DELETE' }),
}
