
import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import { useAuth } from '../../context/auth-context.js'

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    function handleUnauthorized() {
      logout()
      navigate('/login', { replace: true })
    }

    window.addEventListener('morais:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('morais:unauthorized', handleUnauthorized)
  }, [logout, navigate])

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#1F2937]">
      <Sidebar isOpen={menuOpen} onNavigate={() => setMenuOpen(false)} />

      {menuOpen && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="min-w-0 md:pl-54">
        <Topbar onMenuClick={() => setMenuOpen(true)} />

        <main className="mx-auto w-full  px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
