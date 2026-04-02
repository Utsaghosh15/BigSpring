import type { ReactNode } from 'react'
import type { Message } from '../types'

const PCT = /\d+\.?\d*%/g

interface StreamingTextProps {
  message: Message
}

export function StreamingText({ message }: StreamingTextProps) {
  const { content, isStreaming } = message
  if (!content) return null

  const parts: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  const re = new RegExp(PCT.source, 'g')
  while ((m = re.exec(content)) !== null) {
    if (m.index > last) {
      parts.push(
        <span key={`t-${last}`}>{content.slice(last, m.index)}</span>
      )
    }
    parts.push(
      <span key={`p-${m.index}`} className="font-medium text-teal-700">
        {m[0]}
      </span>
    )
    last = m.index + m[0].length
  }
  if (last < content.length) {
    parts.push(<span key={`end-${last}`}>{content.slice(last)}</span>)
  }

  return (
    <div className="text-[13px] leading-relaxed text-slate-700">
      {parts.length > 0 ? parts : content}
      {isStreaming && (
        <span
          className="ml-0.5 inline-block h-3.5 w-0.5 animate-cursorBlink bg-purple-600 align-middle"
          aria-hidden
        />
      )}
    </div>
  )
}
