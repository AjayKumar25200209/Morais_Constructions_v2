
import { useState, useEffect, useRef } from 'react'
import { FiMenu, FiLogOut, FiUser } from 'react-icons/fi'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/auth-context.js'

const pageNames = {
  '/': ['Home', 'Project overview'],
  '/projects': ['Projects', 'Manage your portfolio'],
  '/projects/new': ['New project', 'Project portfolio'],
  '/users': ['Users', 'Workspace access'],
}

export default function Topbar({ onMenuClick }) {
  const location = useLocation()
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { email, logout } = useAuth()

  const [profileOpen, setProfileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const profileRef = useRef(null)

  const [baseTitle, baseSubtitle] =
    pageNames[location.pathname] || pageNames['/']

  const title = projectId
    ? location.pathname.endsWith('/edit')
      ? 'Edit project'
      : 'Project details'
    : baseTitle

  const subtitle = projectId ? 'Project portfolio' : baseSubtitle

  const initials = (email || 'A').charAt(0).toUpperCase()

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  async function handleLogout() {
    if (loggingOut) return
    setProfileOpen(false)
    setLoggingOut(true)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">

      {/* Mobile Menu */}
      <button
        className="mr-3 grid h-9 w-9 place-items-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 md:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <FiMenu size={19} />
      </button>

      {/* Page Information */}
      <div className="grid gap-1">
        <span className="text-[9px] font-semibold tracking-[0.13em] text-slate-400">
          MORAIS CONSTRUCTIONS / {title.toUpperCase()}
        </span>

        <span className="text-xs text-slate-600">
          {subtitle}
        </span>
      </div>

      {/* Profile */}
      <div className="relative ml-auto" ref={profileRef}>
        <button
          type="button"
          onClick={() => setProfileOpen((prev) => !prev)}
          className={`flex h-9 w-9 items-center justify-center rounded-full bg-[#243E80]/10 text-xs font-semibold uppercase text-[#243E80] transition-colors hover:bg-[#243E80]/15 ${
            profileOpen ? 'ring-2 ring-[#243E80]/15' : ''
          }`}
          aria-label="Administrator profile"
          aria-expanded={profileOpen}
          aria-haspopup="true"
        >
          {initials}
        </button>

        {/* Profile Dropdown */}
        {profileOpen && (
          <div className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">

            {/* Admin Information */}
            <div className="border-b border-slate-100 px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#243E80]/10 text-sm font-semibold uppercase text-[#243E80]">
                  {initials}
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">
                    Administrator
                  </p>

                  <p className="truncate text-xs text-slate-500">
                    {email || 'Admin account'}
                  </p>
                </div>
              </div>
            </div>

            {/* Account Details */}
            <div className="px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <FiUser size={15} className="text-slate-400" />
                <span>Administrator account</span>
              </div>
            </div>

            {/* Logout */}
            <div className="border-t border-slate-100 p-2">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-xs font-medium text-[#C65D64] transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
              >
                <FiLogOut size={15} />
                <span>{loggingOut ? 'Logging out…' : 'Logout'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
