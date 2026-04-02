import { Info } from 'lucide-react'

export default function GeneralFallbackBlock() {
  return (
    <div className="mt-2 rounded-xl border border-dashed border-purple-200 bg-purple-50 p-3">
      <p className="flex items-start gap-1.5 text-xs text-purple-500">
        <Info className="mt-0.5 h-3 w-3 shrink-0" strokeWidth={2} />
        <span>
          This answer is based on general knowledge, not your assigned training
          content.
        </span>
      </p>
    </div>
  )
}
