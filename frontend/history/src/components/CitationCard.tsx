import type { ReactNode } from 'react'
import { FileText, MessageSquare, Play } from 'lucide-react'
import type { Citation } from '../types'
import { citationAssetTitle, citationDetailLine } from '../lib/citationDisplay'

interface CitationCardProps {
  citation: Citation
}

export function CitationCard({ citation: c }: CitationCardProps) {
  const src = (c.source ?? '').toLowerCase()
  const title = citationAssetTitle(c)
  const detail = citationDetailLine(c)

  let pill: ReactNode = null
  if (src === 'pdf_section' || src === 'pdf_table') {
    pill = (
      <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-medium text-purple-700">
        <FileText className="h-2.5 w-2.5 shrink-0" strokeWidth={2} />
        PDF · page {c.page ?? 1}
      </span>
    )
  } else if (src === 'transcript' && c.timestamp_start && c.timestamp_end) {
    pill = (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">
        <Play className="h-2.5 w-2.5 shrink-0" strokeWidth={2} />
        {c.timestamp_start} — {c.timestamp_end}
      </span>
    )
  } else if (src === 'feedback') {
    pill = (
      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700">
        <MessageSquare className="h-2.5 w-2.5 shrink-0" strokeWidth={2} />
        Feedback
      </span>
    )
  } else if (!src && (c.snippet || !c.asset_id)) {
    pill = (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
        <FileText className="h-2.5 w-2.5 shrink-0" strokeWidth={2} />
        Knowledge base
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-slate-50 p-2.5 transition-colors hover:border-slate-300">
      <span className="text-xs font-medium text-slate-800">{title}</span>
      {detail ? (
        <span className="text-[11px] text-slate-400">{detail}</span>
      ) : null}

      {pill ? <div className="mt-1 inline-flex items-center gap-1">{pill}</div> : null}
    </div>
  )
}
