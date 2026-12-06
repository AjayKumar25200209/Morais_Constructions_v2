import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiArrowRight, FiArrowUpRight, FiCheck, FiMapPin } from 'react-icons/fi'
import ProjectCard from '../components/ProjectCard.jsx'
import { getPublicProjects } from '../services/api.js'

const disciplines = [
  { number: '01', title: 'Architecture', text: 'Clear, considered spaces shaped by their setting and the people who use them.' },
  { number: '02', title: 'Interior', text: 'Material, light and detail brought together with a quiet sense of purpose.' },
  { number: '03', title: 'Construction', text: 'Careful delivery, lasting craft and confidence at every stage of the build.' },
]

export default function HomePage() {
  const [featuredProjects, setFeaturedProjects] = useState([])

  useEffect(() => {
    let cancelled = false
    getPublicProjects({ page: 1, limit: 3 })
      .then((result) => {
        if (!cancelled) setFeaturedProjects(result.items || [])
      })
      .catch(() => {
        if (!cancelled) setFeaturedProjects([])
      })
    return () => { cancelled = true }
  }, [])

  const featuredProject = featuredProjects.find((project) => project.cover_image)

  return (
    <>
      <section className="relative overflow-hidden bg-[#E9EDF3]">
        <div className="grid min-h-[490px] lg:min-h-[570px] lg:grid-cols-[.88fr_1.12fr]">
          <div className="relative z-10 flex flex-col justify-center bg-[#F4F6FA] px-5 py-14 sm:px-10 lg:px-14 xl:px-20">
            <div className="max-w-xl"><span className="text-[10px] font-medium uppercase tracking-[.2em] text-[#243E80]">Thoothukudi · Tamil Nadu</span><h1 className="mt-5 font-serif text-[42px] font-normal leading-[1.08] tracking-[-.035em] text-[#22314E] sm:text-5xl xl:text-[60px]">Spaces made<br />to <em className="font-normal text-[#557CB3]">feel like yours.</em></h1><p className="mt-5 max-w-md text-[13px] leading-6 text-slate-600">Morais brings architecture, interiors and construction together to create enduring places for living and working.</p><div className="mt-7 flex flex-wrap items-center gap-3"><Link to="/portfolio" className="inline-flex h-10 items-center gap-2 bg-[#243E80] px-4 text-[11px] font-medium text-white transition hover:bg-[#223671]">Explore our work <FiArrowRight size={14} /></Link><Link to="/about" className="inline-flex h-10 items-center gap-2 border border-slate-300 bg-white/60 px-4 text-[11px] font-medium text-[#22314E] transition hover:border-[#243E80] hover:text-[#243E80]">Our approach</Link></div></div>
            <div className="mt-12 flex items-center gap-3 border-t border-slate-200 pt-4 text-[10px] text-slate-500"><FiMapPin className="text-[#243E80]" /> Rooted in Thoothukudi, building across Tamil Nadu</div>
          </div>
          <div className="relative min-h-[280px] overflow-hidden bg-[#D7DFE9] lg:min-h-full">
            {featuredProject ? <img src={featuredProject.cover_image} alt={featuredProject.title} className="absolute inset-0 h-full w-full object-cover" /> : <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(140deg,#dce5ef_0%,#c4d1df_48%,#aebfd2_100%)]"><div className="absolute bottom-0 left-[12%] h-[68%] w-[35%] border border-white/70 bg-white/30" /><div className="absolute bottom-0 left-[48%] h-[85%] w-[32%] border border-white/70 bg-[#243E80]/10" /><div className="absolute bottom-0 right-[7%] h-[54%] w-[16%] border border-white/70 bg-white/25" /><div className="absolute inset-x-0 bottom-0 h-3 bg-[#243E80]/15" /></div>}
            <div className="absolute inset-0 bg-gradient-to-t from-[#172747]/35 via-transparent to-white/5" />
            <div className="absolute bottom-5 left-5 flex items-center gap-2 bg-white/95 px-3 py-2 text-[10px] text-[#22314E] sm:bottom-7 sm:left-7"><span className="h-1.5 w-1.5 rounded-full bg-[#557CB3]" />Architecture · Interior · Construction</div>
            {featuredProject && <div className="absolute right-5 top-5 border border-white/70 bg-white/90 px-3 py-2 font-serif text-xs text-[#243E80] sm:right-7 sm:top-7">{featuredProject.title}</div>}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[.72fr_1.28fr] lg:gap-20"><div><span className="text-[10px] font-medium uppercase tracking-[.18em] text-[#557CB3]">What we do</span><h2 className="mt-3 max-w-sm font-serif text-3xl font-normal leading-tight text-[#22314E] sm:text-4xl">One thoughtful team.<br />From idea to handover.</h2></div><div className="grid gap-0 sm:grid-cols-3 sm:gap-5">{disciplines.map((item) => <article key={item.number} className="border-t border-slate-300 py-4 sm:border-t-0 sm:border-l sm:py-1 sm:pl-5"><span className="text-[10px] text-[#557CB3]">{item.number}</span><h3 className="mt-3 font-serif text-lg text-[#22314E]">{item.title}</h3><p className="mt-2 text-[11px] leading-5 text-slate-500">{item.text}</p></article>)}</div></div>
      </section>

      <section className="border-y border-slate-200 bg-white"><div className="mx-auto grid max-w-[1320px] items-center gap-6 px-5 py-10 sm:px-8 md:grid-cols-[1fr_auto] lg:px-12"><div><span className="text-[10px] font-medium uppercase tracking-[.18em] text-[#557CB3]">Our work</span><h2 className="mt-2 font-serif text-2xl font-normal text-[#22314E]">Built with care. Made to last.</h2><p className="mt-2 max-w-lg text-xs leading-5 text-slate-500">Discover selected homes, interiors and spaces brought to life by our team.</p></div><Link to="/portfolio" className="inline-flex h-10 items-center gap-2 border border-[#243E80] px-4 text-[11px] font-medium text-[#243E80] transition hover:bg-[#243E80] hover:text-white">View portfolio <FiArrowUpRight size={14} /></Link></div></section>

      {featuredProjects.length > 0 && <section className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8 lg:px-12 lg:py-14"><div className="mb-5 flex items-end justify-between gap-4"><div><span className="text-[10px] font-medium uppercase tracking-[.18em] text-[#557CB3]">Selected projects</span><h2 className="mt-2 font-serif text-2xl font-normal text-[#22314E]">A few recent works</h2></div><Link to="/portfolio" className="hidden items-center gap-1.5 text-[11px] font-medium text-[#243E80] sm:inline-flex">All projects <FiArrowRight /></Link></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{featuredProjects.map((project) => <ProjectCard key={project.id} project={project} />)}</div></section>}

      <section className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 lg:px-12 lg:py-16"><div className="grid gap-8 border-l-2 border-[#96C9ED] pl-5 sm:grid-cols-[.55fr_1.45fr] sm:items-center sm:gap-14 sm:pl-8"><div><span className="text-[10px] font-medium uppercase tracking-[.18em] text-[#557CB3]">A considered process</span><h2 className="mt-2 font-serif text-2xl font-normal text-[#22314E]">Good work begins<br />with listening.</h2></div><div className="grid gap-3 text-xs leading-5 text-slate-600 sm:grid-cols-2"><p className="flex gap-2"><FiCheck className="mt-0.5 shrink-0 text-[#557CB3]" />We start by understanding your needs, site and aspirations.</p><p className="flex gap-2"><FiCheck className="mt-0.5 shrink-0 text-[#557CB3]" />We bring design and delivery together, keeping details in view.</p><p className="flex gap-2"><FiCheck className="mt-0.5 shrink-0 text-[#557CB3]" />We communicate clearly from the first conversation to handover.</p><p className="flex gap-2"><FiCheck className="mt-0.5 shrink-0 text-[#557CB3]" />We build for everyday use, enduring quality and a sense of home.</p></div></div></section>
    </>
  )
}