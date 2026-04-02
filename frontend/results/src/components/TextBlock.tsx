import type { ReactNode } from 'react'

const PCT = /\d+\.?\d*%/g

interface TextBlockProps {
  messageContent: string
  isStreaming: boolean
}

export function TextBlock({ messageContent, isStreaming }: TextBlockProps) {
  if (!messageContent) return null

  const parts: ReactNode[] = []
  const re = new RegExp(PCT.source, 'g')
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(messageContent)) !== null) {
    if (m.index > last) {
      parts.push(
        <span key={`t-${last}`}>{messageContent.slice(last, m.index)}</span>
      )
    }
    parts.push(
      <span key={`p-${m.index}`} className="font-medium text-teal-700">
        {m[0]}
      </span>
    )
    last = m.index + m[0].length
  }
  if (last < messageContent.length) {
    parts.push(
      <span key={`end-${last}`}>{messageContent.slice(last)}</span>
    )
  }

  return (
    <div className="text-[13px] leading-relaxed text-slate-700">
      {parts.length > 0 ? parts : messageContent}
      {isStreaming && (
        <span
          className="ml-0.5 inline-block h-3.5 w-0.5 animate-cursorBlink bg-purple-600 align-middle"
          aria-hidden
        />
      )}
    </div>
  )
}
