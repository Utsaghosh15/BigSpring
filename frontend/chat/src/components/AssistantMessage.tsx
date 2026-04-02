import { lazy, Suspense } from 'react'
import type { Message } from '../types'
import { SkeletonMessage } from './SkeletonMessage'
import { StreamingText } from './StreamingText'
import { ThoughtTrace } from './ThoughtTrace'

const DynamicResultRenderer = lazy(
  () => import('resultsMfe/DynamicResultRenderer')
)

interface AssistantMessageProps {
  message: Message
}

export function AssistantMessage({ message }: AssistantMessageProps) {
  const { blocks, content, isStreaming, thoughtTrace } = message

  const waitingForText =
    blocks.some((b) => b.type === 'TEXT') && content === ''
  const waitingForTable = blocks.some(
    (b) => b.type === 'TABLE' && b.data == null
  )
  const showSkeleton =
    isStreaming &&
    blocks.length > 0 &&
    (waitingForText || waitingForTable)

  const showStreamingText = content.length > 0 && blocks.length === 0

  return (
    <div className="flex flex-col gap-2">
      {isStreaming && thoughtTrace ? <ThoughtTrace text={thoughtTrace} /> : null}

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        {showSkeleton ? <SkeletonMessage blocks={blocks} /> : null}

        {!showSkeleton && blocks.length > 0 ? (
          <Suspense
            fallback={
              <div className="mt-3 h-24 animate-pulse rounded-lg bg-slate-100" />
            }
          >
            <DynamicResultRenderer
              blocks={blocks}
              messageContent={content}
              isStreaming={isStreaming}
            />
          </Suspense>
        ) : null}

        {showStreamingText ? <StreamingText message={message} /> : null}
      </div>
    </div>
  )
}
