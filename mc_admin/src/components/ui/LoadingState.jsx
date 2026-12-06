export default function LoadingState({ label = 'Loading your workspace…' }) {
  return <div className="flex min-h-24 items-center justify-center gap-3 text-xs text-slate-500"><span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#243E80]" />{label}</div>
}