import { ExternalLink, PlayCircle } from 'lucide-react'

export interface VideoData {
  asset_id: string
  asset_name?: string
  timestamp_start: string
  timestamp_end: string
  play_title?: string
}

interface VideoClipBlockProps {
  data: VideoData | null
}

function assetUrl(assetId: string) {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_RAW_ASSETS_BASE
      ? String(import.meta.env.VITE_RAW_ASSETS_BASE).replace(/\/$/, '')
      : ''
  if (base) return `${base}/${encodeURIComponent(assetId)}`
  return `/raw_assets/${encodeURIComponent(assetId)}`
}

export default function VideoClipBlock({ data }: VideoClipBlockProps) {
  if (!data?.asset_id) return null

  const label = data.asset_name ?? data.play_title ?? 'Video'

  const openAsset = () => {
    window.open(assetUrl(data.asset_id), '_blank', 'noopener,noreferrer')
  }

  return (
    <button
      type="button"
      onClick={openAsset}
      className="mt-3 flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-left transition-colors hover:bg-blue-100"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-600 bg-blue-100">
        <PlayCircle className="h-5 w-5 text-blue-600" strokeWidth={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-400">
          Video segment
        </p>
        <p className="text-[13px] font-medium text-blue-800">{label}</p>
        <p className="text-xs text-blue-500">
          {data.timestamp_start} — {data.timestamp_end}
        </p>
      </div>
      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-blue-400" />
    </button>
  )
}
