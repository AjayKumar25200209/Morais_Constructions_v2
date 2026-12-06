import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ProjectFormPage from '../components/projects/ProjectFormPage.jsx'
import LoadingState from '../components/ui/LoadingState.jsx'
import { apiRequest } from '../services/api.js'

export default function ProjectEditPage() {
  const { projectId } = useParams()
  const [project, setProject] = useState(null)
  const [loadedProjectId, setLoadedProjectId] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiRequest(`/projects/${projectId}`)
      .then((data) => {
        if (!cancelled) {
          setProject(data)
          setError('')
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setProject(null)
          setError(requestError.message)
        }
      })
      .finally(() => { if (!cancelled) setLoadedProjectId(projectId) })
    return () => { cancelled = true }
  }, [projectId])

  async function save(form) {
    setSaving(true)
    try {
      return await apiRequest(`/projects/${projectId}`, { method: 'PUT', body: form })
    } finally {
      setSaving(false)
    }
  }

  if (loadedProjectId !== projectId) return <LoadingState label="Loading project details…" />
  return <ProjectFormPage key={projectId} project={project} loadError={error} onSave={save} saving={saving} pageTitle="Edit project" />
}