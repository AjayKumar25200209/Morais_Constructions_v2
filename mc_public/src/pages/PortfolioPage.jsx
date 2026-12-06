import { useEffect, useMemo, useState } from 'react'
import { FiArrowLeft, FiArrowRight, FiSearch, FiSliders } from 'react-icons/fi'
import ProjectCard from '../components/ProjectCard.jsx'
import { getPublicProjects } from '../services/api.js'

const PAGE_SIZE = 12

export default function PortfolioPage() {
  const [projects, setProjects] = useState([])
  const [settled, setSettled] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All work')
  const [page, setPage] = useState(1)

  useEffect(() => {
    let cancelled = false

    async function loadProjects() {
      try {
        const firstPage = await getPublicProjects({ page: 1, limit: 100 })
        let allProjects = firstPage.items || []
        for (let nextPage = 2; nextPage <= firstPage.total_pages; nextPage += 1) {
          const result = await getPublicProjects({ page: nextPage, limit: 100 })
          allProjects = allProjects.concat(result.items || [])
        }
        if (!cancelled) setProjects(allProjects)
      } catch (requestError) {
        if (!cancelled) setError(requestError.message)
      } finally {
        if (!cancelled) setSettled(true)
      }
    }

    loadProjects()
    return () => { cancelled = true }
  }, [])

  const categories = useMemo(() => ['All work', ...new Set(projects.map((project) => project.category).filter(Boolean).sort())], [projects])
  const filteredProjects = useMemo(() => {
    const searchText = query.trim().toLowerCase()
    return projects.filter((project) => {
      const matchesCategory = category === 'All work' || project.category === category
      const searchable = [project.title, project.slug, project.description, project.category, project.country, project.state, project.district, project.city].filter(Boolean).join(' ').toLowerCase()
      return matchesCategory && (!searchText || searchable.includes(searchText))
    })
  }, [projects, category, query])

  const totalPages = Math.ceil(filteredProjects.length / PAGE_SIZE)
  const visibleProjects = filteredProjects.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function changeCategory(value) {
    setCategory(value)
    setPage(1)
  }

  function changeSearch(value) {
    setQuery(value)
    setPage(1)
  }

  return (
    <div>
      <section className="border-b border-slate-200 bg-[#EEF2F7]">
        <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <p className="text-[10px] font-medium uppercase tracking-[.2em] text-[#557CB3]">Selected work</p>
          <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="font-serif text-4xl font-normal tracking-tight text-[#22314E] sm:text-5xl">Our portfolio</h1><p className="mt-3 max-w-xl text-xs leading-6 text-slate-600 sm:text-sm">A selection of spaces shaped by thoughtful design, skilled hands and the character of each place.</p></div><p className="text-[11px] text-slate-500">{settled ? `${filteredProjects.length} project${filteredProjects.length === 1 ? '' : 's'}` : 'Loading projects'}</p></div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mb-7 flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.12em] text-slate-500"><FiSliders size={14} /> Browse projects</div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex h-10 min-w-0 items-center gap-2 border border-slate-200 bg-white px-3 text-slate-400 sm:w-64"><FiSearch size={15} /><input className="w-full bg-transparent text-xs text-[#22314E] outline-none placeholder:text-slate-400" type="search" value={query} onChange={(event) => changeSearch(event.target.value)} placeholder="Search projects or locations" aria-label="Search projects" /></label>
            <div className="flex flex-wrap gap-1.5" aria-label="Filter by project category">{categories.map((item) => <button key={item} onClick={() => changeCategory(item)} className={`min-h-9 border px-3 text-[10px] transition ${category === item ? 'border-[#243E80] bg-[#243E80] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-[#243E80]/40 hover:text-[#243E80]'}`}>{item}</button>)}</div>
          </div>
        </div>

        {!settled ? <div className="grid min-h-64 place-items-center text-xs text-slate-500"><span className="flex items-center gap-3"><span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#243E80]" />Loading selected projects…</span></div> : error ? <div className="border border-[#E2E7EF] bg-white px-5 py-10 text-center"><p className="text-sm text-slate-600">{error}</p><button onClick={() => window.location.reload()} className="mt-3 text-xs font-medium text-[#243E80] underline">Try again</button></div> : visibleProjects.length === 0 ? <div className="grid min-h-64 place-items-center border border-dashed border-slate-300 bg-white px-5 text-center"><div><p className="font-serif text-xl text-[#22314E]">No projects found</p><p className="mt-2 text-xs text-slate-500">Try another search or choose a different category.</p><button onClick={() => { setQuery(''); changeCategory('All work') }} className="mt-4 text-[11px] font-medium text-[#243E80] underline">Clear filters</button></div></div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">{visibleProjects.map((project) => <ProjectCard key={project.id} project={project} />)}</div>}

        {totalPages > 1 && <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-4"><span className="text-[10px] text-slate-500">Page {page} of {totalPages}</span><div className="flex gap-2"><button disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex h-9 items-center gap-2 border border-slate-200 bg-white px-3 text-[10px] text-slate-600 disabled:opacity-40"><FiArrowLeft /> Previous</button><button disabled={page === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="inline-flex h-9 items-center gap-2 border border-slate-200 bg-white px-3 text-[10px] text-slate-600 disabled:opacity-40">Next <FiArrowRight /></button></div></div>}
      </section>
      <section className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8 lg:px-12"><div><p className="font-serif text-xl text-[#22314E]">Have a project in mind?</p><p className="mt-1 text-xs text-slate-500">We’d be glad to hear what you’re planning.</p></div><a href="mailto:moraisconstructions@yahoo.co.in" className="inline-flex h-10 items-center gap-2 self-start bg-[#243E80] px-4 text-[11px] font-medium text-white hover:bg-[#223671]">Start a conversation <FiArrowRight /></a></div></section>
    </div>
  )
}