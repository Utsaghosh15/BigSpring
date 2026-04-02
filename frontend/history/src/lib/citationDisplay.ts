import type { Citation } from '../types'

/** Optional labels for known asset ids (UI-only hints; backend remains source of truth). */
const ASSET_TITLES: Record<string, string> = {
  'ast-vel-001': 'Amproxin Product Guide'
}

export function prettifyAssetId(assetId: string): string {
  return assetId
    .replace(/^ast-[a-z]+-/i, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function citationAssetTitle(c: Citation): string {
  const aid = (c.asset_id ?? '').trim()
  if (aid) {
    return ASSET_TITLES[aid] ?? prettifyAssetId(aid)
  }
  return 'Knowledge chunk'
}

export function citationDetailLine(c: Citation): string {
  const aid = (c.asset_id ?? '').trim()
  const s = (c.source ?? '').toLowerCase()
  if (s === 'pdf_section' && c.heading) {
    return c.heading.startsWith('Section:') ? c.heading : `Section: ${c.heading}`
  }
  if (s === 'pdf_table' && c.heading) return c.heading
  if (s === 'transcript') return 'Video transcript'
  if (s === 'feedback') return 'AI coach feedback'
  if (c.heading?.trim()) return c.heading
  const snip = (c.snippet ?? '').trim()
  if (snip && !aid) {
    return snip.length > 280 ? `${snip.slice(0, 280)}…` : snip
  }
  return ''
}
