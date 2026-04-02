import { BookOpen } from 'lucide-react'

export function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
      <BookOpen className="mx-auto h-6 w-6 text-slate-300" strokeWidth={1.5} />
      <p className="mt-2 px-4 text-xs leading-relaxed text-slate-400">
        Sources and recommendations will appear here after your search
      </p>
    </div>
  )
}
