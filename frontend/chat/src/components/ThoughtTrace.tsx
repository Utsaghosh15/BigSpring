interface ThoughtTraceProps {
  text: string
}

export function ThoughtTrace({ text }: ThoughtTraceProps) {
  if (!text) return null

  return (
    <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-lg border border-slate-100 bg-white px-3 py-2">
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 animate-thoughtPulse"
        aria-hidden
      />
      <span className="text-xs text-slate-500">{text}</span>
    </div>
  )
}
