const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

if (!API_BASE) {
  console.error('VITE_API_BASE_URL is not configured.')
}

export async function getPublicProjects({ page = 1, limit = 12, category } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), is_active: 'true' })
  if (category) params.set('category', category)

  const response = await fetch(`${API_BASE}/projects?${params}`)
  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(result?.detail || 'Projects could not be loaded. Please try again.')
  }

  return result
}