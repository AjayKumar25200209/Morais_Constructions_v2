
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FiArrowLeft,
  FiImage,
  FiMapPin,
  FiBriefcase,
  FiUpload,
  FiX,
  FiCheckCircle,
  FiTrash2,
  FiPlus,
  FiRefreshCw,
} from 'react-icons/fi'

import { projectFormData } from '../../services/api.js'

const emptyProject = {
  title: '',
  description: '',
  category: 'Construction',
  country: '',
  state: '',
  district: '',
  city: '',
  address: '',
  client_name: '',
  area_sqft: '',
  completion_year: '',
  completion_status: 'Ongoing',
  is_active: true,
}

const inputClass =
  'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#243E80] focus:ring-2 focus:ring-[#243E80]/10'

const labelClass = 'mb-1.5 block text-xs font-medium text-slate-700'

const MAX_IMAGE_SIZE = 10 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function projectToForm(project) {
  return {
    title: project.title || '',
    description: project.description || '',
    category: project.category || 'Construction',
    country: project.country || '',
    state: project.state || '',
    district: project.district || '',
    city: project.city || '',
    address: project.address || '',
    client_name: project.client_name || '',
    area_sqft: project.area_sqft ?? '',
    completion_year: project.completion_year ?? '',
    completion_status: project.completion_status || 'Ongoing',
    is_active: project.is_active ?? true,
  }
}

function FormSection({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#243E80]/[0.07] text-[#243E80]">
          <Icon size={17} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-800">
            {title}
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="grid gap-5 p-5 sm:p-6">
        {children}
      </div>
    </section>
  )
}

function Field({ label, optional, children }) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>
        {label}
        {optional && (
          <span className="ml-1.5 text-[10px] font-normal text-slate-400">
            Optional
          </span>
        )}
      </span>
      {children}
    </label>
  )
}

function ImagePreview({
  src,
  name,
  onRemove,
  badge,
}) {
  return (
    <div className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-[#243E80]/40 hover:shadow-sm">
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        <img
          src={src}
          alt={name || 'Project image'}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />

        {badge && (
          <span className="absolute bottom-2 left-2 rounded-md bg-white/95 px-2 py-1 text-[9px] font-semibold text-[#243E80] shadow-sm">
            {badge}
          </span>
        )}

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name || 'image'}`}
          title="Remove image"
          className="absolute cursor-pointer right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/95 text-red-600 opacity-100 shadow-sm transition hover:bg-red-50 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <FiTrash2 size={13} />
        </button>
      </div>

      <div className="flex min-w-0 items-center justify-between gap-2 px-2.5 py-2">
        <p className="truncate text-[10px] font-medium text-slate-600" title={name}>
          {name}
        </p>
        <button
          type="button"
          onClick={onRemove}
          className="shrink-0 text-[10px] font-medium text-red-500 hover:text-red-700 sm:hidden"
        >
          Remove
        </button>
      </div>
    </div>
  )
}

function UploadBox({ icon: Icon, title, description, onChange, multiple }) {
  return (
    <div className="relative flex min-h-[105px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-4 py-5 text-center transition hover:border-[#243E80]/50 hover:bg-[#243E80]/[0.025]">
      <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#243E80]/[0.07] text-[#243E80]">
        <Icon size={17} />
      </div>

      <p className="mt-2 text-xs font-semibold text-slate-700">
        {title}
      </p>

      <p className="mt-1 text-[10px] text-slate-400">
        {description}
      </p>

      <input
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        onChange={onChange}
      />
    </div>
  )
}

export default function ProjectFormPage({
  project,
  loading = false,
  loadError = '',
  onSave,
  saving = false,
  pageTitle,
}) {
  const navigate = useNavigate()

  const [fields, setFields] = useState(() =>
    project ? projectToForm(project) : emptyProject
  )

  const [coverFile, setCoverFile] = useState(null)
  const [imageFiles, setImageFiles] = useState([])
  const [replaceImages, setReplaceImages] = useState(false)
  const [imagesToRemove, setImagesToRemove] = useState([])
  const [error, setError] = useState('')

  const [coverPreview, setCoverPreview] = useState('')
  const [galleryPreviews, setGalleryPreviews] = useState([])

  const existingImages = project?.images || []

  // Create and clean up the cover image preview URL.
  useEffect(() => {
    if (!coverFile) {
      setCoverPreview('')
      return
    }

    const previewUrl = URL.createObjectURL(coverFile)
    setCoverPreview(previewUrl)

    return () => URL.revokeObjectURL(previewUrl)
  }, [coverFile])

  // Create and clean up gallery image preview URLs.
  useEffect(() => {
    const previews = imageFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }))

    setGalleryPreviews(previews)

    return () => {
      previews.forEach(({ url }) => URL.revokeObjectURL(url))
    }
  }, [imageFiles])

  function updateField(event) {
    const { name, value, checked, type } = event.target

    setFields((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  function validateImages(files) {
    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        return `${file.name}: Only JPEG, PNG and WebP images are allowed.`
      }

      if (file.size > MAX_IMAGE_SIZE) {
        return `${file.name}: Image size must not exceed 10 MB.`
      }
    }

    return ''
  }

  function handleCoverChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    const validationError = validateImages([file])

    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setCoverFile(file)
  }

  function handleGalleryChange(event) {
    const selectedFiles = Array.from(event.target.files || [])
    event.target.value = ''

    if (!selectedFiles.length) return

    const validationError = validateImages(selectedFiles)

    if (validationError) {
      setError(validationError)
      return
    }

    setError('')

    // Append new files instead of replacing previously selected files.
    setImageFiles((current) => [...current, ...selectedFiles])
  }

  function removeNewImage(index) {
    setImageFiles((current) =>
      current.filter((_, currentIndex) => currentIndex !== index)
    )
  }

  function removeExistingImage(url) {
    setImagesToRemove((current) =>
      current.includes(url)
        ? current
        : [...current, url]
    )
  }

  function restoreExistingImage(url) {
    setImagesToRemove((current) =>
      current.filter((item) => item !== url)
    )
  }

  function handleReplaceGallery(checked) {
    setReplaceImages(checked)

    if (checked) {
      setImagesToRemove([])
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')

    if (!project && !coverFile) {
      setError('Please select a cover image before creating the project.')
      return
    }

    try {
      const form = projectFormData(fields, coverFile, imageFiles)

      if (project) {
        form.append('replace_images', String(replaceImages))

        imagesToRemove.forEach((url) => {
          form.append('images_to_remove', url)
        })
      }

      const savedProject = await onSave(form)

      navigate(
        project ? `/projects/${project.id}` : `/projects/${savedProject.id}`,
        { replace: true }
      )
    } catch (saveError) {
      setError(saveError.message || 'Unable to save the project.')
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        Loading project details...
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700">
        {loadError}
      </div>
    )
  }

  return (
    <div className="w-full min-w-0 space-y-5">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
            Portfolio management
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1F2937]">
            {pageTitle || (project ? 'Edit project' : 'New project')}
          </h1>

          <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
            {project
              ? 'Update project information, location and images.'
              : 'Add project information, location and images to your portfolio.'}
          </p>
        </div>

        <Link
          to={project ? `/projects/${project.id}` : '/projects'}
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#243E80] sm:self-auto"
        >
          <FiArrowLeft size={14} />
          {project ? 'Back to project' : 'Back to projects'}
        </Link>
      </div>

      <form onSubmit={submit} className="w-full min-w-0 space-y-5">

        {/* Project information */}
        <FormSection
          icon={FiBriefcase}
          title="Project information"
          description="Basic details and construction progress."
        >
          <Field label="Project title">
            <input
              className={inputClass}
              name="title"
              value={fields.title}
              onChange={updateField}
              placeholder="Enter project title"
              maxLength="255"
              required
            />
          </Field>

          <Field label="Project description">
            <textarea
              className={`${inputClass} min-h-[110px] resize-y py-3`}
              name="description"
              value={fields.description}
              onChange={updateField}
              placeholder="Describe the project, its scope and key details..."
              rows="4"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <select
                className={inputClass}
                name="category"
                value={fields.category}
                onChange={updateField}
              >
                {[
                  'Construction',
                  'Interior',
                  'Architecture',
                  'Renovation',
                  'Commercial',
                  'Residential',
                ].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Completion status">
              <select
                className={inputClass}
                name="completion_status"
                value={fields.completion_status}
                onChange={updateField}
              >
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
              </select>
            </Field>

            <Field label="Area (sq ft)" optional>
              <input
                className={inputClass}
                type="number"
                min="0.01"
                step="0.01"
                name="area_sqft"
                value={fields.area_sqft}
                onChange={updateField}
                placeholder="e.g. 2500"
              />
            </Field>

            <Field label="Completion year" optional>
              <input
                className={inputClass}
                type="number"
                min="1"
                max="9999"
                name="completion_year"
                value={fields.completion_year}
                onChange={updateField}
                placeholder="e.g. 2026"
              />
            </Field>
          </div>
        </FormSection>

        {/* Location and client */}
        <FormSection
          icon={FiMapPin}
          title="Location and client"
          description="Where the project is located and client information."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Country">
              <input
                className={inputClass}
                name="country"
                value={fields.country}
                onChange={updateField}
                placeholder="Enter country"
                required
              />
            </Field>

            <Field label="State">
              <input
                className={inputClass}
                name="state"
                value={fields.state}
                onChange={updateField}
                placeholder="Enter state"
                required
              />
            </Field>

            <Field label="City">
              <input
                className={inputClass}
                name="city"
                value={fields.city}
                onChange={updateField}
                placeholder="Enter city"
                required
              />
            </Field>

            <Field label="District" optional>
              <input
                className={inputClass}
                name="district"
                value={fields.district}
                onChange={updateField}
                placeholder="Enter district"
              />
            </Field>

            <Field label="Address" optional>
              <input
                className={inputClass}
                name="address"
                value={fields.address}
                onChange={updateField}
                placeholder="Enter project address"
              />
            </Field>

            <Field label="Client name" optional>
              <input
                className={inputClass}
                name="client_name"
                value={fields.client_name}
                onChange={updateField}
                placeholder="Enter client name"
              />
            </Field>
          </div>
        </FormSection>

        {/* Project images */}
        <FormSection
          icon={FiImage}
          title="Project images"
          description="Preview, upload and manage your project photographs."
        >

          {/* Cover image */}
          <div className="space-y-3">
            <Field label="Cover image">
              <UploadBox
                icon={FiUpload}
                title={coverFile ? 'Choose another cover image' : 'Upload cover image'}
                description="JPEG, PNG or WebP · Maximum 10 MB"
                onChange={handleCoverChange}
              />
            </Field>

            {(coverPreview || project?.cover_image) && (
              <div className="max-w-xs space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-slate-700">
                    {coverFile ? 'New cover preview' : 'Current cover image'}
                  </p>

                  {coverFile && (
                    <span className="text-[10px] font-medium text-emerald-600">
                      Ready to upload
                    </span>
                  )}
                </div>

                <div className="group relative overflow-hidden rounded-lg border border-slate-200">
                  <img
                    src={coverPreview || project.cover_image}
                    alt="Project cover preview"
                    className="h-40 w-full object-cover"
                  />

                  {coverFile && (
                    <button
                      type="button"
                      onClick={() => setCoverFile(null)}
                      className="absolute cursor-pointer right-2 top-2 inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/95 px-2.5 text-[10px] font-semibold text-red-600 shadow-sm transition hover:bg-red-50"
                    >
                      <FiTrash2 size={12} />
                      {/* Remove selection */}
                    </button>
                  )}
                </div>

                <p className="truncate text-[10px] text-slate-500">
                  {coverFile?.name || 'Saved project cover'}
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100" />

          {/* Gallery upload */}
          <div className="space-y-3">
            <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-xs font-semibold text-slate-800">
                  Gallery images
                </h3>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Select multiple photographs. You can remove individual images before saving.
                </p>
              </div>

              <span className="text-[10px] font-medium text-slate-500">
                {existingImages.length - (replaceImages ? existingImages.length : imagesToRemove.length) + imageFiles.length} images
              </span>
            </div>

            <UploadBox
              icon={FiImage}
              title="Add gallery images"
              description="Click to select images · JPEG, PNG or WebP · Maximum 10 MB each"
              multiple
              onChange={handleGalleryChange}
            />

            {/* Newly selected image previews */}
            {galleryPreviews.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-semibold text-slate-700">
                    Newly selected images
                  </h4>

                  <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">
                    {galleryPreviews.length} selected
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {galleryPreviews.map(({ file, url }, index) => (
                    <ImagePreview
                      key={`${file.name}-${file.lastModified}-${index}`}
                      src={url}
                      name={file.name}
                      badge="New image"
                      onRemove={() => removeNewImage(index)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Existing gallery */}
          {existingImages.length > 0 && (
            <>
              <div className="border-t border-slate-100" />

              <div className="space-y-3">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-800">
                      Existing gallery
                    </h3>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Remove specific images or replace the entire gallery.
                    </p>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-600">
                    <input
                      className="h-3.5 w-3.5 accent-[#243E80]"
                      type="checkbox"
                      checked={replaceImages}
                      onChange={(event) =>
                        handleReplaceGallery(event.target.checked)
                      }
                    />
                    <FiRefreshCw size={12} />
                    Replace entire gallery
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {existingImages.map((url, index) => {
                    const isRemoved = replaceImages || imagesToRemove.includes(url)

                    return (
                      <div
                        key={url}
                        className={`relative overflow-hidden rounded-lg border bg-white transition ${
                          isRemoved
                            ? 'border-red-300 opacity-50'
                            : 'border-slate-200 hover:border-[#243E80]/40'
                        }`}
                      >
                        <div className="relative aspect-square overflow-hidden bg-slate-100">
                          <img
                            src={url}
                            alt={`Existing project image ${index + 1}`}
                            className="h-full w-full object-cover"
                          />

                          {isRemoved && (
                            <div className="absolute inset-0 grid place-items-center bg-white/50">
                              <span className="rounded-md bg-red-600 px-2 py-1 text-[9px] font-semibold text-white">
                                {replaceImages ? 'Will be replaced' : 'Marked for removal'}
                              </span>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={replaceImages}
                            onClick={() =>
                              isRemoved
                                ? restoreExistingImage(url)
                                : removeExistingImage(url)
                            }
                            title={isRemoved ? 'Restore image' : 'Remove image'}
                            aria-label={isRemoved ? 'Restore image' : 'Remove image'}
                            className={`absolute cursor-pointer right-2 top-2 grid h-7 w-7 place-items-center rounded-full shadow-sm transition ${
                              isRemoved
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-white/95 text-red-600 hover:bg-red-50'
                            } disabled:cursor-not-allowed`}
                          >
                            {isRemoved ? <FiPlus size={14} /> : <FiTrash2 size={13} />}
                          </button>
                        </div>

                        <div className="px-2.5 py-2">
                          <p className="text-[10px] font-medium text-slate-600">
                            Image {String(index + 1).padStart(2, '0')}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {replaceImages && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                    The entire existing gallery will be replaced by the newly selected images when you save.
                  </p>
                )}

                {!replaceImages && imagesToRemove.length > 0 && (
                  <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[11px] text-red-600">
                    {imagesToRemove.length} existing image(s) marked for removal. Save changes to apply.
                  </p>
                )}
              </div>
            </>
          )}
        </FormSection>

        {/* Website visibility */}
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
              <FiCheckCircle size={17} />
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                Website visibility
              </h3>
              <p className="mt-1 text-[11px] text-slate-500">
                Control whether this project appears on the public website.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5">
            <input
              className="h-4 w-4 accent-[#243E80]"
              type="checkbox"
              name="is_active"
              checked={fields.is_active}
              onChange={updateField}
            />
            <span className="text-xs font-medium text-slate-700">
              Visible on website
            </span>
          </label>
        </section>

        {/* Error */}
        {error && (
          <div
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            role="alert"
          >
            <FiX size={15} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {/* Form actions */}
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-200 pt-4 sm:flex-row">
          <Link
            to={project ? `/projects/${project.id}` : '/projects'}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#243E80] px-6 text-xs font-semibold text-white shadow-sm transition hover:bg-[#223671] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Saving project...' : project ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </form>
    </div>
  )
}
