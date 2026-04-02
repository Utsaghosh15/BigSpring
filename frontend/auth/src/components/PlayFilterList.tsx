import '../index.css'
import { eventBus } from '@bigspring/shared/eventBus'
import type { Play } from '@bigspring/shared/types'

export interface PlayFilterListProps {
  plays: Play[]
  selectedPlayId: string | null
  onSelectPlay: (id: string | null) => void
}

export default function PlayFilterList({
  plays,
  selectedPlayId,
  onSelectPlay
}: PlayFilterListProps) {
  const select = (id: string | null) => {
    onSelectPlay(id)
    eventBus.emit('play:selected', { play_id: id })
  }

  return (
    <div className="p-4">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        Filter by play
      </p>
      <ul className="space-y-1">
        <li>
          <button
            type="button"
            onClick={() => select(null)}
            className={`w-full rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
              selectedPlayId === null
                ? 'border border-purple-200 border-l-[3px] border-l-purple-400 bg-purple-50 font-medium text-purple-700'
                : 'cursor-pointer border border-transparent bg-transparent text-slate-600 hover:bg-slate-50'
            }`}
          >
            All plays
          </button>
        </li>
        {plays.length === 0 ? (
          <li className="rounded-md border border-amber-100 bg-amber-50 px-2.5 py-2 text-xs leading-snug text-amber-900">
            No plays for this user—check Postgres{' '}
            <code className="rounded bg-amber-100 px-0.5">play_assignments</code> after
            seeding.
          </li>
        ) : (
          plays.map((play) => {
            const active = selectedPlayId === play.id
            return (
              <li key={play.id}>
                <button
                  type="button"
                  onClick={() => select(play.id)}
                  className={`w-full rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                    active
                      ? 'border border-purple-200 border-l-[3px] border-l-purple-400 bg-purple-50 font-medium text-purple-700'
                      : 'cursor-pointer border border-transparent bg-transparent text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {play.title}
                </button>
              </li>
            )
          })
        )}
      </ul>
    </div>
  )
}
