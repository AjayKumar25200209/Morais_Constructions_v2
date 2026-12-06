import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { FiArrowRight, FiEye, FiEyeOff, FiLock, FiMail } from 'react-icons/fi'
import { useAuth } from '../context/auth-context.js'

export default function LoginPage() {
  const { login, token } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (token) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ email, password })
      navigate('/', { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Check your credentials and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,.95fr)]">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#243E80] px-10 py-9 text-white lg:flex xl:px-16">
        <div className="relative z-10 flex h-16 w-72 items-center rounded-md bg-white px-3"><img src="/companylogo.png" alt="Morais Constructions" className="h-full w-full object-contain object-left" /></div>
        <div className="relative z-10 my-auto max-w-lg py-12"><span className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#96C9ED]">ADMINISTRATOR ACCESS</span><h1 className="mt-5 max-w-md text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Your projects,<br />clearly in view.</h1><p className="mt-4 max-w-sm text-sm leading-6 text-white/75">A considered space to manage the work, places and progress behind Morais Constructions.</p></div>
        <p className="relative z-10 text-[10px] text-white/55">© 2026 Morais Constructions</p>
        <div aria-hidden="true" className="absolute -bottom-28 -right-20 h-96 w-96 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-16 -right-8 h-72 w-72 rounded-full border border-[#96C9ED]/20" />
      </section>

      <section className="flex min-h-screen flex-col justify-center px-6 py-8 sm:px-12 lg:px-14 xl:px-24">
        <div className="mx-auto w-full max-w-sm">
          <img src="/companylogo.png" alt="Morais Constructions" className="mb-12 h-12 w-56 object-contain object-left lg:hidden" />
          <div className="mb-8"><span className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#243E80]">Secure sign in</span><h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#1F2937]">Welcome back</h2><p className="mt-2 text-sm text-slate-500">Sign in to manage your project portfolio.</p></div>
          <form className="grid gap-5" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-xs font-semibold text-slate-700" htmlFor="email">Email address<span className="flex min-h-12 items-center gap-3 rounded-md border border-slate-200 px-3 text-slate-400 transition focus-within:border-[#243E80] focus-within:ring-4 focus-within:ring-[#243E80]/10"><FiMail /><input className="w-full border-0 bg-transparent text-sm font-normal text-[#1F2937] outline-none placeholder:text-slate-400" id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" required /></span></label>
            <label className="grid gap-2 text-xs font-semibold text-slate-700" htmlFor="password">Password<span className="flex min-h-12 items-center gap-3 rounded-md border border-slate-200 px-3 text-slate-400 transition focus-within:border-[#243E80] focus-within:ring-4 focus-within:ring-[#243E80]/10"><FiLock /><input className="w-full border-0 bg-transparent text-sm font-normal text-[#1F2937] outline-none placeholder:text-slate-400" id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required /><button className="text-slate-400 hover:text-[#243E80]" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <FiEyeOff /> : <FiEye />}</button></span></label>
            {error && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700" role="alert">{error}</div>}
            <button type="submit" className="mt-1 flex min-h-12 items-center justify-center gap-3 rounded-md bg-[#243E80] px-4 text-sm font-semibold text-white transition hover:bg-[#223671] disabled:cursor-not-allowed disabled:opacity-60" disabled={submitting}>{submitting ? 'Signing in…' : <>Sign in to workspace <FiArrowRight /></>}</button>
          </form>
          <div className="mt-6 flex items-center justify-center gap-2 text-[10px] text-slate-400"><span className="h-1.5 w-1.5 rounded-full bg-[#96C9ED]" /> Secure administrator access <span>·</span> JWT protected</div>
        </div>
        <div className="mt-10 text-center text-[10px] text-slate-400">Need access? Contact your workspace administrator.</div>
      </section>
    </main>
  )
}