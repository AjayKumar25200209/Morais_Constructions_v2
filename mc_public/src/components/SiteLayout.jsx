import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { FiArrowUpRight, FiMail, FiMapPin, FiMenu, FiPhone, FiX } from 'react-icons/fi'

const navigation = [
  { to: '/', label: 'Home', end: true },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/about', label: 'About us' },
]

export default function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#22314E]">
      <header className="sticky top-0 z-40 border-b border-[#DCE3ED] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center" onClick={closeMenu} aria-label="Morais Constructions home">
            <img src="/companylogo.png" alt="Morais Constructions" className="h-11 w-[190px] object-contain object-left sm:h-12 sm:w-[218px]" />
          </Link>

          <nav className="hidden items-center gap-9 md:flex" aria-label="Main navigation">
            {navigation.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `relative py-2 text-[12px] font-medium transition-colors ${isActive ? 'text-[#243E80]' : 'text-slate-500 hover:text-[#243E80]'}`}>
                {({ isActive }) => <>{label}{isActive && <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#243E80]" />}</>}
              </NavLink>
            ))}
          </nav>

          <a href="mailto:moraisconstructions@yahoo.co.in" className="hidden h-9 items-center gap-2 rounded-sm bg-[#243E80] px-4 text-[11px] font-medium text-white transition hover:bg-[#223671] md:inline-flex">Let’s talk <FiArrowUpRight size={14} /></a>
          <button className="grid h-10 w-10 place-items-center text-[#243E80] md:hidden" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <FiX size={20} /> : <FiMenu size={20} />}</button>
        </div>

        {menuOpen && <nav className="border-t border-slate-100 bg-white px-5 py-3 md:hidden" aria-label="Mobile navigation">{navigation.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} onClick={closeMenu} className={({ isActive }) => `block border-b border-slate-100 py-3 text-sm ${isActive ? 'font-medium text-[#243E80]' : 'text-slate-600'}`}>{label}</NavLink>)}<a href="mailto:moraisconstructions@yahoo.co.in" onClick={closeMenu} className="mt-3 inline-flex items-center gap-2 py-2 text-sm font-medium text-[#243E80]">Let’s talk <FiArrowUpRight /></a></nav>}
      </header>

      <main><Outlet /></main>

      <footer className="mt-16 bg-[#223671] text-white">
        <div className="mx-auto grid max-w-[1320px] gap-9 px-5 py-10 sm:px-8 md:grid-cols-[1.2fr_.8fr_1fr] lg:px-12 lg:py-12">
          <div><img src="/companylogo.png" alt="Morais Constructions" className="h-12 w-[220px] rounded-sm bg-white px-2 object-contain object-left" /><p className="mt-4 max-w-sm text-xs leading-6 text-white/70">Thoughtful architecture, interiors and construction — shaped around the way you live and work.</p></div>
          <div><h2 className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#96C9ED]">Explore</h2><div className="mt-4 grid gap-2.5 text-xs text-white/75"><Link to="/" className="hover:text-white">Home</Link><Link to="/portfolio" className="hover:text-white">Portfolio</Link><Link to="/about" className="hover:text-white">About us</Link></div></div>
          <div><h2 className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#96C9ED]">Get in touch</h2><div className="mt-4 grid gap-3 text-xs text-white/75"><a href="tel:+916369511933" className="flex items-center gap-2.5 hover:text-white"><FiPhone /> +91 6369 511933</a><a href="mailto:moraisconstructions@yahoo.co.in" className="flex items-center gap-2.5 hover:text-white"><FiMail /> moraisconstructions@yahoo.co.in</a><span className="flex items-start gap-2.5"><FiMapPin className="mt-0.5 shrink-0" />314/15, South Cotton Road,<br />Thoothukudi – 628001, Tamil Nadu</span></div></div>
        </div>
        <div className="border-t border-white/10"><div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-4 text-[10px] text-white/55 sm:flex-row sm:justify-between sm:px-8 lg:px-12"><span>© {new Date().getFullYear()} Morais Constructions. All rights reserved.</span><span>Architecture · Interior · Construction</span></div></div>
      </footer>
    </div>
  )
}