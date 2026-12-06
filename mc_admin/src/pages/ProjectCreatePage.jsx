import { useState } from 'react'
import ProjectFormPage from '../components/projects/ProjectFormPage.jsx'
import { apiRequest } from '../services/api.js'

export default function ProjectCreatePage() {
  const [saving, setSaving] = useState(false)

  async function save(form) {
    setSaving(true)
    try {
      return await apiRequest('/projects', { method: 'POST', body: form })
    } finally {
      setSaving(false)
    }
  }

  return <ProjectFormPage onSave={save} saving={saving} pageTitle="Add project" />
}