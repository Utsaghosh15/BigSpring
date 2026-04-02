import type { Rep } from '../types'
import { RepCard } from './RepCard'
import { SectionLabel } from './SectionLabel'

interface RepCarouselProps {
  recs: Rep[]
  isLoading?: boolean
}

export function RepCarousel({ recs, isLoading }: RepCarouselProps) {
  const shown = recs.slice(0, 3)

  return (
    <div>
      <SectionLabel>Recommended reps</SectionLabel>
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
        </div>
      ) : shown.length === 0 ? (
        <p className="text-xs text-slate-400">No recommendations available</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {shown.map((r) => (
            <RepCard key={r.rep_id} rep={r} />
          ))}
        </div>
      )}
    </div>
  )
}
