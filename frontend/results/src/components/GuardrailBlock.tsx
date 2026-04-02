import { AlertCircle } from 'lucide-react'

interface GuardrailBlockProps {
  data?: { message?: string }
}

const DEFAULT_MSG =
  'This question is outside the scope of your assigned training materials. Please ask about Amproxin, dosage information, or your practice submissions.'

export default function GuardrailBlock({ data }: GuardrailBlockProps) {
  return (
    <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <AlertCircle
        className="mt-0.5 h-5 w-5 shrink-0 text-amber-500"
        strokeWidth={2}
      />
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-amber-800">Outside scope</p>
        <p className="mt-1 text-[13px] leading-relaxed text-amber-700">
          {data?.message ?? DEFAULT_MSG}
        </p>
        <p className="mt-2 text-xs text-amber-600">
          Try asking: &quot;What is the eradication rate?&quot; or &quot;Review
          my last pitch&quot;
        </p>
      </div>
    </div>
  )
}
