import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FiArrowLeft, FiMapPin } from 'react-icons/fi'
import { getPublicProjects } from '../services/api.js'

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const [project, setProject] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function findProject() {
      try {
        let currentPage = 1
        let match = null
        let pageResult
        do {
          pageResult = await getPublicProjects({ page: currentPage, limit: 100 })
          match = pageResult.items?.find((item) => item.id === projectId) || null
          currentPage += 1
        } while (!match && currentPage <= pageResult.total_pages)

        if (!match) throw new Error('This project could not be found or is not currently published.')
        if (!cancelled) setProject(match)
      } catch (requestError) {
        if (!cancelled) setError(requestError.message)
      } finally {
        if (!cancelled) setLoaded(true)
      }
    }
    findProject()
    return () => { cancelled = true }
  }, [projectId])

  if (!loaded) return <div className="grid min-h-80 place-items-center text-xs text-slate-500"><span className="flex items-center gap-3"><span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#243E80]" />Loading project…</span></div>
  if (error || !project) return <section className="mx-auto grid min-h-80 max-w-3xl place-items-center px-5 text-center"><div><p className="font-serif text-2xl text-[#22314E]">Project unavailable</p><p className="mt-2 text-xs text-slate-500">{error || 'This project is not currently published.'}</p><Link to="/portfolio" className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-[#243E80]"><FiArrowLeft /> Back to portfolio</Link></div></section>

  const location = [project.city, project.state, project.country].filter(Boolean).join(', ')
  const images = [project.cover_image, ...(project.images || [])].filter(Boolean)

  return (
    <article className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
      <Link to="/portfolio" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-[#243E80]"><FiArrowLeft /> All projects</Link>
      <header className="mt-7 border-b border-slate-200 pb-6"><span className="text-[10px] font-medium uppercase tracking-[.17em] text-[#557CB3]">{project.category}</span><h1 className="mt-2 max-w-3xl font-serif text-3xl font-normal leading-tight text-[#22314E] sm:text-4xl">{project.title}</h1><p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><FiMapPin />{location}</p></header>
      {project.cover_image && <img src={project.cover_image} alt={project.title} className="mt-6 max-h-[570px] w-full bg-[#E9EDF3] object-cover" />}
      <div className="grid gap-8 py-8 md:grid-cols-[1.4fr_.6fr] md:gap-14"><section><h2 className="font-serif text-xl text-[#22314E]">About the project</h2><p className="mt-3 whitespace-pre-line text-[13px] leading-7 text-slate-600">{project.description || 'A Morais Constructions project.'}</p></section><dl className="grid content-start divide-y divide-slate-200 border-y border-slate-200"><div className="flex justify-between gap-5 py-3 text-xs"><dt className="text-slate-500">Category</dt><dd className="text-right text-[#22314E]">{project.category}</dd></div><div className="flex justify-between gap-5 py-3 text-xs"><dt className="text-slate-500">Status</dt><dd className="text-right text-[#22314E]">{project.completion_status}</dd></div>{project.completion_year && <div className="flex justify-between gap-5 py-3 text-xs"><dt className="text-slate-500">Completed</dt><dd className="text-right text-[#22314E]">{project.completion_year}</dd></div>}{project.area_sqft && <div className="flex justify-between gap-5 py-3 text-xs"><dt className="text-slate-500">Area</dt><dd className="text-right text-[#22314E]">{project.area_sqft} sq ft</dd></div>}</dl></div>
      {images.length > 1 && <section className="border-t border-slate-200 pt-6"><h2 className="font-serif text-xl text-[#22314E]">Project gallery</h2><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{images.slice(1).map((image, index) => <a key={`${image}-${index}`} href={image} target="_blank" rel="noreferrer" className="overflow-hidden bg-[#E9EDF3]"><img src={image} alt={`${project.title} view ${index + 1}`} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-300 hover:scale-[1.025]" /></a>)}</div></section>}
    </article>
  )
}