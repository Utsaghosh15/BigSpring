import type { Rep } from '../types'

interface RepCardProps {
  rep: Rep
}

export function RepCard({ rep }: RepCardProps) {
  const kind = rep.type ?? 'practice'
  const subtitle =
    rep.prompt.length > 60 ? `${rep.prompt.slice(0, 60)}…` : rep.prompt

  return (
    <button
      type="button"
      onClick={() => console.log('Rep clicked:', rep.rep_id)}
      className="w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-left transition-all duration-150 hover:border-slate-300 hover:bg-slate-100"
    >
      <span
        className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
          kind === 'watch'
            ? 'bg-blue-50 text-blue-700'
            : 'bg-amber-50 text-amber-700'
        }`}
      >
        {kind}
      </span>
      <p className="text-xs font-medium text-slate-800">{rep.title}</p>
      <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">{subtitle}</p>
    </button>
  )
}
