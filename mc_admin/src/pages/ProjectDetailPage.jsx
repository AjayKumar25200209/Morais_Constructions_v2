
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  FiArrowLeft,
  FiCalendar,
  FiEdit2,
  FiMapPin,
  FiMaximize,
  FiTrash2,
  FiUser,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiImage,
  FiAlertTriangle,
  FiCheck,
  FiClock,
} from 'react-icons/fi'

import { apiRequest } from '../services/api.js'
import LoadingState from '../components/ui/LoadingState.jsx'

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] font-normal text-slate-500">
        {label}
      </p>

      <p className="mt-0.5 break-words text-xs font-medium leading-5 text-slate-800">
        {value || '—'}
      </p>
    </div>
  )
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="flex min-h-[76px] min-w-0 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(31,41,55,0.03)]">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-[#243E80]/[0.07] text-[#243E80]">
        <Icon size={17} strokeWidth={1.8} />
      </div>

      <div className="min-w-0">
        <p className="text-[12px] font-normal text-slate-500">
          {label}
        </p>

        <p className="mt-0.5 break-words text-sm font-medium leading-5 text-[#1F2937]">
          {value || 'Not specified'}
        </p>
      </div>
    </div>
  )
}

function Section({ title, children, className = '' }) {
  return (
    <section
      className={`overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(31,41,55,0.03)] ${className}`}
    >
      <div className="border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <h2 className="text-[13px] font-medium text-[#1F2937]">
          {title}
        </h2>
      </div>

      <div className="p-4 sm:p-5">
        {children}
      </div>
    </section>
  )
}

function StatusBadge({ published }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[10px] font-medium ${
        published ? 'text-emerald-700' : 'text-slate-500'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          published ? 'bg-emerald-500' : 'bg-slate-400'
        }`}
      />

      {published ? 'Published' : 'Hidden'}
    </span>
  )
}

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()

  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [coverImageError, setCoverImageError] = useState(false)

  useEffect(() => {
    let active = true

    async function loadProject() {
      setLoading(true)
      setError('')
      setProject(null)
      setSelectedImage(null)
      setCoverImageError(false)

      try {
        const data = await apiRequest(`/projects/${projectId}`)

        if (active) {
          setProject(data)
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError.message || 'Unable to load project details.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadProject()

    return () => {
      active = false
    }
  }, [projectId])

  const gallery = useMemo(() => {
    if (!Array.isArray(project?.images)) return []

    return project.images.filter(
      (image) => typeof image === 'string' && image.trim()
    )
  }, [project])

  const currentImageIndex = gallery.indexOf(selectedImage)

  const closeImagePreview = useCallback(() => {
    setSelectedImage(null)
  }, [])

  const showPreviousImage = useCallback(() => {
    if (!gallery.length) return

    const index = gallery.indexOf(selectedImage)
    const previousIndex =
      index <= 0 ? gallery.length - 1 : index - 1

    setSelectedImage(gallery[previousIndex])
  }, [gallery, selectedImage])

  const showNextImage = useCallback(() => {
    if (!gallery.length) return

    const index = gallery.indexOf(selectedImage)
    const nextIndex =
      index >= gallery.length - 1 ? 0 : index + 1

    setSelectedImage(gallery[nextIndex])
  }, [gallery, selectedImage])

  useEffect(() => {
    if (!selectedImage) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') closeImagePreview()
      if (event.key === 'ArrowLeft') showPreviousImage()
      if (event.key === 'ArrowRight') showNextImage()
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [
    selectedImage,
    closeImagePreview,
    showPreviousImage,
    showNextImage,
  ])

  async function handleDelete() {
    if (!project?.id) return

    setDeleting(true)

    try {
      await apiRequest(`/projects/${project.id}`, {
        method: 'DELETE',
      })

      navigate('/projects', {
        replace: true,
        state: {
          notice: 'Project deleted successfully.',
        },
      })
    } catch (requestError) {
      setError(
        requestError.message || 'Unable to delete this project.'
      )
      setShowDeleteDialog(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <LoadingState label="Loading project details..." />
  }

  if (error && !project) {
    return (
      <div className="grid w-full gap-5">
        <button
          type="button"
          onClick={() => navigate('/projects')}
          className="inline-flex w-fit items-center gap-2 text-xs font-medium text-slate-500 transition-colors hover:text-[#243E80]"
        >
          <FiArrowLeft size={15} />
          Back to projects
        </button>

        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          Unable to load project details: {error}
        </div>
      </div>
    )
  }

  if (!project) return null

  const location = [
    project.city,
    project.district,
    project.state,
    project.country,
  ]
    .filter(Boolean)
    .join(', ')

  const isPublished = Boolean(project.is_active)
  const isCompleted = project.completion_status === 'Completed'

  const formattedArea = project.area_sqft
    ? `${Number(project.area_sqft).toLocaleString('en-IN')} sq.ft`
    : 'Not specified'

  return (
    <div className="grid w-full gap-5 lg:gap-6">

      {/* Page Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
            Project details
          </p>

          <h1 className="mt-1 break-words text-[24px] font-semibold tracking-tight text-[#1F2937] sm:text-[26px]">
            {project.title}
          </h1>

          <p className="mt-1 text-xs text-slate-500 sm:text-[13px]">
            Review and manage your project information.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/projects')}
          className=" cursor-pointer inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-600  transition hover:bg-slate-50 hover:text-[#243E80] sm:self-auto"
          >
            <FiArrowLeft size={15} />
            Back to projects
          </button>

          <button
            type="button"
            onClick={() => navigate(`/projects/${project.id}/edit`)}
            className="cursor-pointer inline-flex h-10 items-center gap-2 rounded-md bg-[#243E80] px-4 text-xs font-medium text-white transition-colors hover:bg-[#223671]"
          >
            <FiEdit2 size={14} />
            Edit project
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteDialog(true)}
            className="cursor-pointer inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <FiTrash2 size={14} />
            Delete
          </button>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <div
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Cover Image */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(31,41,55,0.03)]">
        {project.cover_image && !coverImageError ? (
          <div className="relative h-[220px] bg-slate-100 sm:h-[280px] lg:h-[320px]">
            <img
              src={project.cover_image}
              alt={project.title}
              className="h-full w-full object-cover"
              onError={() => setCoverImageError(true)}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

            <div className="absolute bottom-4 left-5 right-5">
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/80">
                Project cover
              </p>

              <p className="mt-1 text-lg font-medium text-white">
                {project.title}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex h-[220px] flex-col items-center justify-center bg-[#F7F8FA] sm:h-[280px]">
            <FiImage size={32} className="text-slate-400" />

            <p className="mt-3 text-xs text-slate-500">
              No cover image available
            </p>
          </div>
        )}
      </section>

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={FiUser}
          label="Client"
          value={project.client_name || 'Not specified'}
        />

        <Metric
          icon={FiMaximize}
          label="Project area"
          value={formattedArea}
        />

        <Metric
          icon={isCompleted ? FiCheck : FiClock}
          label="Project status"
          value={project.completion_status || 'Not specified'}
        />

        <Metric
          icon={FiCalendar}
          label="Completion year"
          value={project.completion_year || 'Not specified'}
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

        {/* Left Column */}
        <div className="grid content-start gap-5 lg:col-span-2">

          <Section title="About this project">
            {project.description ? (
              <p className="whitespace-pre-line text-xs leading-6 text-slate-600 sm:text-[13px]">
                {project.description}
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                No project description has been added.
              </p>
            )}
          </Section>

          {/* Gallery */}
          <Section title="Project gallery">
            {gallery.length > 0 ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[11px] text-slate-500">
                    {gallery.length} {gallery.length === 1 ? 'image' : 'images'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {gallery.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(image)}
                      className="group relative aspect-[4/3] overflow-hidden rounded-md border border-slate-200 bg-slate-100"
                      aria-label={`View project image ${index + 1}`}
                    >
                      <img
                        src={image}
                        alt={`${project.title} image ${index + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                        <FiMaximize
                          size={19}
                          className="text-white opacity-0 transition-opacity group-hover:opacity-100"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-slate-200 bg-[#F7F8FA] py-10">
                <FiImage size={28} className="text-slate-400" />

                <p className="mt-3 text-xs text-slate-500">
                  No gallery images available
                </p>
              </div>
            )}
          </Section>
        </div>

        {/* Right Column */}
        <div className="grid content-start gap-5">

          <Section title="Project information">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Detail label="Project name" value={project.title} />
              <Detail label="Category" value={project.category} />
              <Detail label="Client name" value={project.client_name} />
              <Detail label="City" value={project.city} />
              <Detail label="District" value={project.district} />
              <Detail label="State" value={project.state} />
              <Detail label="Country" value={project.country} />
              <Detail label="Address" value={project.address} />

              <Detail
                label="Project area"
                value={formattedArea === 'Not specified' ? '—' : formattedArea}
              />

              <Detail
                label="Completion year"
                value={project.completion_year}
              />

              <Detail
                label="Completion status"
                value={project.completion_status}
              />

              <div className="min-w-0">
                <p className="text-[12px] font-normal text-slate-500">
                  Website visibility
                </p>

                <div className="mt-1">
                  <StatusBadge published={isPublished} />
                </div>
              </div>
            </div>
          </Section>

          <Section title="Record information">
            <div className="grid grid-cols-1 gap-4">
              <Detail
                label="Created on"
                value={formatDate(project.created_at)}
              />

              <Detail
                label="Last updated"
                value={formatDate(project.updated_at)}
              />
            </div>
          </Section>
        </div>
      </div>

      {/* Image Preview Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
          onClick={closeImagePreview}
          role="dialog"
          aria-modal="true"
          aria-label="Project image preview"
        >
          <button
            type="button"
            onClick={closeImagePreview}
            className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-md bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="Close image preview"
          >
            <FiX size={21} />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  showPreviousImage()
                }}
                className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-md bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-6"
                aria-label="Previous image"
              >
                <FiChevronLeft size={24} />
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  showNextImage()
                }}
                className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-md bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-6"
                aria-label="Next image"
              >
                <FiChevronRight size={24} />
              </button>
            </>
          )}

          <div
            className="flex max-h-[85vh] max-w-[90vw] flex-col items-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={selectedImage}
              alt="Project gallery preview"
              className="max-h-[78vh] max-w-full rounded-lg object-contain"
            />

            <p className="mt-3 text-xs text-white/80">
              {currentImageIndex >= 0
                ? `Image ${currentImageIndex + 1} of ${gallery.length}`
                : 'Project image'}
            </p>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {showDeleteDialog && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => !deleting && setShowDeleteDialog(false)}
        >
          <div
            className="w-full max-w-md   rounded-lg border border-slate-200 bg-white p-5 shadow-xl"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-project-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="grid h-10 w-10 place-items-center rounded-md bg-red-50 text-red-600">
              <FiAlertTriangle size={20} />
            </div>

            <h2
              id="delete-project-title"
              className="mt-3 text-[15px] font-medium text-[#1F2937]"
            >
              Delete project?
            </h2>

            <p className="mt-0 text-xs leading-6 text-slate-500">
              Are you sure you want to delete{' '}
              <span className="font-medium text-slate-700">
                {project.title}
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteDialog(false)}
                className=" cursor-pointer inline-flex h-9 items-center rounded-md border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="cursor-pointer inline-flex h-9 items-center gap-2 rounded-md bg-red-600 px-3.5 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FiTrash2 size={14} />
                {deleting ? 'Deleting...' : 'Delete project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
