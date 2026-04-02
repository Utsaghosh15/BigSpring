import { Search } from 'lucide-react'

export default function NoDataBlock() {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
      <Search className="mx-auto mb-2 h-6 w-6 text-slate-300" strokeWidth={1.5} />
      <p className="text-[13px] font-medium text-slate-600">
        No relevant content found
      </p>
      <p className="mt-1 text-xs text-slate-400">
        No training content or submissions matched your query within your
        assigned plays.
      </p>
    </div>
  )
}
