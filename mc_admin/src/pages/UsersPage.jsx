import { FiInfo, FiUsers } from 'react-icons/fi'

export default function UsersPage() {
  return (
    <div className="grid gap-5">
      <section><p className="text-[10px] font-semibold uppercase tracking-[.13em] text-slate-400">Workspace</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1F2937] sm:text-[28px]">Users</h1><p className="mt-1.5 text-xs text-slate-500 sm:text-sm">Manage access to your workspace.</p></section>
      <section className="flex min-h-72 flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-10 text-center">
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-lg bg-[#243E80]/[.07] text-[#243E80]"><FiUsers size={21} /></span>
        <span className="text-[10px] font-semibold uppercase tracking-[.13em] text-slate-400">Team access</span>
        <h2 className="mt-2 text-lg font-semibold text-[#1F2937]">Administrator access</h2>
        <p className="mt-2 max-w-lg text-xs leading-6 text-slate-500 sm:text-sm">This backend currently supports the initial administrator account only. User listing and team management APIs are not available yet.</p>
        <div className="mt-4 flex max-w-xl items-start gap-2 rounded-md border border-[#96C9ED]/50 bg-[#F4F6FA] p-3 text-left text-xs text-slate-600"><FiInfo className="mt-0.5 shrink-0 text-[#243E80]" /> Add a users API before enabling invites, roles, or multi-user management.</div>
      </section>
    </div>
  )
}