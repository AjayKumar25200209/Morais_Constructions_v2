const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

if (!API_BASE) {
  console.error('VITE_API_BASE_URL is not configured.')
}

export async function apiRequest(path, options = {}) {
  const {
    auth = true,
    dispatchUnauthorized = true,
    headers = {},
    ...requestOptions
  } = options
  const token = localStorage.getItem('morais_admin_access_token')
  const response = await fetch(`${API_BASE}${path}`, {
    ...requestOptions,
    headers: {
      ...(requestOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })

  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && auth && dispatchUnauthorized) {
      window.dispatchEvent(new CustomEvent('morais:unauthorized'))
    }
    const detail = payload?.detail
    throw new Error(typeof detail === 'string' ? detail : 'The request could not be completed.')
  }

  return payload
}

export function projectFormData(fields, coverFile, imageFiles = []) {
  const form = new FormData()
  const nullableTextFields = new Set(['district', 'address', 'client_name'])
  Object.entries(fields).forEach(([key, value]) => {
    if (value === null || value === undefined) return
    if (value === '' && !nullableTextFields.has(key)) return
    form.append(key, String(value))
  })
  if (coverFile) form.append('cover_file', coverFile)
  imageFiles.forEach((file) => form.append('image_files', file))
  return form
}

export { API_BASE }