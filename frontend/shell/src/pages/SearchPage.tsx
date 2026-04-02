import { lazy, Suspense } from 'react'
import { useTenant } from '../tenant-context'
import { AppLayout } from '../layouts/AppLayout'

const PlayFilterList = lazy(() => import('authMfe/PlayFilterList'))
const ChatArea = lazy(() => import('chatMfe/ChatArea'))
const CitationPanel = lazy(() => import('historyMfe/CitationPanel'))

export function SearchPage() {
  const { allowedPlays, selectedPlayId, setSelectedPlayId } = useTenant()

  return (
    <div className="h-full min-h-0">
      <AppLayout
        leftSidebar={
          <Suspense
            fallback={
              <div className="p-4 text-sm text-slate-400">Loading filters…</div>
            }
          >
            <PlayFilterList
              plays={allowedPlays}
              selectedPlayId={selectedPlayId}
              onSelectPlay={setSelectedPlayId}
            />
          </Suspense>
        }
        main={
          <div className="flex h-full min-h-0 flex-col">
            <Suspense
              fallback={
                <div className="flex flex-1 items-center justify-center bg-slate-50 text-sm text-slate-400">
                  Loading chat…
                </div>
              }
            >
              <ChatArea />
            </Suspense>
          </div>
        }
        rightSidebar={
          <Suspense
            fallback={
              <div className="p-4 text-sm text-slate-400">Loading panel…</div>
            }
          >
            <CitationPanel />
          </Suspense>
        }
      />
    </div>
  )
}
