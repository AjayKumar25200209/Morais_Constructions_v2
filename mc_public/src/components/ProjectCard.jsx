import { Link } from 'react-router-dom'
import { FiArrowUpRight, FiMapPin } from 'react-icons/fi'

export default function ProjectCard({ project }) {
  const location = [project.city, project.state].filter(Boolean).join(', ')

  return (
    <Link to={`/portfolio/${project.id}`} className="group block overflow-hidden border border-[#E2E7EF] bg-white transition hover:border-[#B8CBE0] hover:shadow-[0_12px_30px_rgba(36,62,128,.08)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#E9EDF3]">
        {project.cover_image ? <img src={project.cover_image} alt={project.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]" loading="lazy" /> : <div className="grid h-full place-items-center bg-gradient-to-br from-[#E7EDF5] to-[#D9E2EE]"><span className="font-serif text-5xl text-[#243E80]/20">MC</span></div>}
        <span className="absolute left-3 top-3 bg-white/95 px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-[.1em] text-[#243E80]">{project.category}</span>
      </div>
      <div className="flex items-start justify-between gap-4 px-4 py-4 sm:px-5 sm:py-5">
        <div className="min-w-0"><h3 className="truncate font-serif text-[17px] font-medium text-[#22314E] sm:text-lg">{project.title}</h3><p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-500"><FiMapPin size={12} />{location || project.country}</p></div>
        <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center border border-slate-200 text-[#243E80] transition group-hover:border-[#243E80] group-hover:bg-[#243E80] group-hover:text-white"><FiArrowUpRight size={15} /></span>
      </div>
    </Link>
  )
}