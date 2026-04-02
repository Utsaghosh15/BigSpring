import '../index.css'
import { useLatestMessage } from '../hooks/useLatestMessage'
import { CitationCard } from './CitationCard'
import { EmptyState } from './EmptyState'
import { RepCarousel } from './RepCarousel'
import { SectionLabel } from './SectionLabel'

function CitationsSkeleton() {
  return (
    <div>
      <div className="mb-3 h-2 w-16 animate-pulse rounded bg-slate-200" />
      <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
    </div>
  )
}

function RepsSkeleton() {
  return (
    <div>
      <div className="mb-3 h-2 w-24 animate-pulse rounded bg-slate-200" />
      <div className="flex flex-col gap-2">
        <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
      </div>
    </div>
  )
}

export default function CitationPanel() {
  const { citations, recs, isStreaming, hasContent, latestAssistantId } =
    useLatestMessage()

  if (!isStreaming && !hasContent) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-white">
        <EmptyState />
      </div>
    )
  }

  if (isStreaming) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-5 overflow-y-auto p-4">
        <div>
          <SectionLabel>Sources</SectionLabel>
          <CitationsSkeleton />
        </div>
        <div>
          <SectionLabel>Recommended reps</SectionLabel>
          <RepsSkeleton />
        </div>
      </div>
    )
  }

  return (
    <div
      className="flex h-full min-h-0 flex-col gap-5 overflow-y-auto p-4 opacity-0 animate-fadeIn"
      key={latestAssistantId}
    >
      {citations.length > 0 && (
        <div>
          <SectionLabel>Sources</SectionLabel>
          <div className="flex flex-col gap-2">
            {citations.map((c, i) => (
              <CitationCard key={`${c.asset_id}-${i}`} citation={c} />
            ))}
          </div>
        </div>
      )}

      <RepCarousel recs={recs} isLoading={false} />
    </div>
  )
}
