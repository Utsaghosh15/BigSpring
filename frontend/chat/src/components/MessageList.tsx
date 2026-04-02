import { useEffect, useRef } from 'react'
import type { Message } from '../types'
import { AssistantMessage } from './AssistantMessage'
import { UserMessage } from './UserMessage'

interface MessageListProps {
  messages: Message[]
}

export function MessageList({ messages }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  const lastSig =
    messages.length === 0
      ? ''
      : `${messages[messages.length - 1]!.id}:${messages[messages.length - 1]!.content.length}:${messages[messages.length - 1]!.thoughtTrace}`

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, lastSig])

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
      {messages.map((m) =>
        m.role === 'user' ? (
          <UserMessage key={m.id} content={m.content} />
        ) : (
          <AssistantMessage key={m.id} message={m} />
        )
      )}
      <div ref={bottomRef} className="h-px shrink-0" aria-hidden />
    </div>
  )
}
