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

export const productsApi = {
  bootstrap: () => apiRequest('/products/bootstrap'),

  createProduct: (payload) => apiRequest('/products', { method: 'POST', body: payload }),
  updateProduct: (id, payload) => apiRequest(`/products/${id}`, { method: 'PUT', body: payload }),
  updateReorder: (id, payload) => apiRequest(`/products/${id}/reorder`, { method: 'PATCH', body: payload }),
  deleteProduct: (id) => apiRequest(`/products/${id}`, { method: 'DELETE' }),
  deleteByCategory: (categoryId) => apiRequest(`/products/by-category/${categoryId}`, { method: 'DELETE' }),

  createCategory: (payload) => apiRequest('/products/categories', { method: 'POST', body: payload }),
  updateCategory: (id, payload) => apiRequest(`/products/categories/${id}`, { method: 'PUT', body: payload }),
  deleteCategory: (id) => apiRequest(`/products/categories/${id}`, { method: 'DELETE' }),

  createBrand: (payload) => apiRequest('/products/brands', { method: 'POST', body: payload }),
  updateBrand: (id, payload) => apiRequest(`/products/brands/${id}`, { method: 'PUT', body: payload }),
  deleteBrand: (id) => apiRequest(`/products/brands/${id}`, { method: 'DELETE' }),

  createUnit: (payload) => apiRequest('/products/units', { method: 'POST', body: payload }),
  updateUnit: (id, payload) => apiRequest(`/products/units/${id}`, { method: 'PUT', body: payload }),
  deleteUnit: (id) => apiRequest(`/products/units/${id}`, { method: 'DELETE' }),

  createManufacturer: (payload) => apiRequest('/products/manufacturers', { method: 'POST', body: payload }),
  updateManufacturer: (id, payload) => apiRequest(`/products/manufacturers/${id}`, { method: 'PUT', body: payload }),
  deleteManufacturer: (id) => apiRequest(`/products/manufacturers/${id}`, { method: 'DELETE' }),

  createAttribute: (payload) => apiRequest('/products/attributes', { method: 'POST', body: payload }),
  updateAttribute: (id, payload) => apiRequest(`/products/attributes/${id}`, { method: 'PUT', body: payload }),
  deleteAttribute: (id) => apiRequest(`/products/attributes/${id}`, { method: 'DELETE' }),

  createWarehouse: (payload) => apiRequest('/products/warehouses', { method: 'POST', body: payload }),
  updateWarehouse: (id, payload) => apiRequest(`/products/warehouses/${id}`, { method: 'PUT', body: payload }),
  deleteWarehouse: (id) => apiRequest(`/products/warehouses/${id}`, { method: 'DELETE' }),

  createLocation: (payload) => apiRequest('/products/locations', { method: 'POST', body: payload }),
  updateLocation: (id, payload) => apiRequest(`/products/locations/${id}`, { method: 'PUT', body: payload }),
  deleteLocation: (id) => apiRequest(`/products/locations/${id}`, { method: 'DELETE' }),

  createAdjustment: (payload) => apiRequest('/products/adjustments', { method: 'POST', body: payload }),
  deleteAdjustment: (id) => apiRequest(`/products/adjustments/${id}`, { method: 'DELETE' }),

  createPriceGroup: (payload) => apiRequest('/products/price-groups', { method: 'POST', body: payload }),
  updatePriceGroup: (id, payload) => apiRequest(`/products/price-groups/${id}`, { method: 'PUT', body: payload }),
  deletePriceGroup: (id, payload) => apiRequest(`/products/price-groups/${id}`, { method: 'DELETE' }),

  savePricingMatrix: (payload) => apiRequest('/products/pricing-matrix', { method: 'POST', body: payload }),
}
