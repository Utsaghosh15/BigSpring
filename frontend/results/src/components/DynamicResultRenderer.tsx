import '../index.css'
import type { Block } from '../types'
import DataTableBlock, { type TableData } from './DataTableBlock'
import GeneralFallbackBlock from './GeneralFallbackBlock'
import GuardrailBlock from './GuardrailBlock'
import NoDataBlock from './NoDataBlock'
import { TextBlock } from './TextBlock'
import VideoClipBlock, { type VideoData } from './VideoClipBlock'

export interface DynamicResultRendererProps {
  blocks: Block[]
  messageContent: string
  isStreaming: boolean
}

function normalizeTableData(raw: unknown): TableData | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const headers = o.headers
  const rows = o.rows
  if (!Array.isArray(headers) || !Array.isArray(rows)) return null
  return {
    headers: headers.map(String),
    rows: rows.map((r) =>
      Array.isArray(r) ? r.map(String) : []
    ) as string[][]
  }
}

export default function DynamicResultRenderer({
  blocks,
  messageContent,
  isStreaming
}: DynamicResultRendererProps) {
  const hasText = blocks.some((b) => b.type === 'TEXT')
  const rest = blocks.filter((b) => b.type !== 'TEXT')

  return (
    <div className="flex flex-col gap-3">
      {hasText ? (
        <TextBlock
          messageContent={messageContent}
          isStreaming={isStreaming}
        />
      ) : null}

      {rest.map((block, index) => {
        const key = `${block.type}-${index}`

        switch (block.type) {
          case 'TABLE':
            return (
              <div key={key}>
                <DataTableBlock
                  data={normalizeTableData(block.data)}
                  isStreaming={isStreaming}
                />
              </div>
            )
          case 'VIDEO_CLIP':
            return (
              <div key={key}>
                <VideoClipBlock data={block.data as VideoData | null} />
              </div>
            )
          case 'OUT_OF_SCOPE':
            return (
              <div key={key}>
                <GuardrailBlock
                  data={block.data as { message?: string } | undefined}
                />
              </div>
            )
          case 'NO_DATA':
            return (
              <div key={key}>
                <NoDataBlock />
              </div>
            )
          case 'GENERAL_FALLBACK':
          case 'GENERAL_PRO':
            return (
              <div key={key}>
                <GeneralFallbackBlock />
              </div>
            )
          default:
            return null
        }
      })}
    </div>
  )
}
