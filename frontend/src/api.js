const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '')

function authHeaders(token, extra = {}) {
  return { ...(token ? { Authorization: `Token ${token}` } : {}), ...extra }
}

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: authHeaders(token, options.headers || {}),
  })
  if (response.status === 204) return null
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const detail = data.detail || Object.entries(data).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`).join('\n') || `Request failed (${response.status})`
    throw new Error(detail)
  }
  return data
}

export const api = {
  login: (payload) => request('/auth/login/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  register: (payload) => request('/auth/register/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  me: (token) => request('/auth/me/', { token }),
  documents: (token) => request('/documents/', { token }),
  getDocument: (token, id) => request(`/documents/${id}/`, { token }),
  createDocument: (token, payload) => request('/documents/', { token, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  updateDocument: (token, id, payload) => request(`/documents/${id}/`, { token, method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  deleteDocument: (token, id) => request(`/documents/${id}/`, { token, method: 'DELETE' }),
  shares: (token, id) => request(`/documents/${id}/shares/`, { token }),
  shareDocument: (token, id, payload) => request(`/documents/${id}/shares/`, { token, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  revokeShare: (token, id, username) => request(`/documents/${id}/shares/?username=${encodeURIComponent(username)}`, { token, method: 'DELETE' }),
  importFile: (token, file) => {
    const form = new FormData(); form.append('file', file)
    return request('/import/', { token, method: 'POST', body: form })
  },
}

export const emptyDoc = { type: 'doc', content: [{ type: 'paragraph' }] }
