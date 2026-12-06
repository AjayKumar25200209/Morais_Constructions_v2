export default function StatCard({ label, value, icon: Icon }) {
  return (
    <article className="flex min-h-28 items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(31,41,55,.03)] sm:px-5">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#243E80]/[.07] text-[#243E80]"><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></div>
      <div className="min-w-0"><div className="text-xs font-medium text-slate-500">{label}</div><div className="mt-1 text-2xl font-semibold tracking-tight text-[#1F2937]">{value}</div></div>
    </article>
  )
}