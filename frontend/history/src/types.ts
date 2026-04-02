export interface Citation {
  asset_id: string
  source: string
  page?: number
  timestamp_start?: string
  timestamp_end?: string
  heading?: string
  snippet?: string
}

export interface Rep {
  rep_id: string
  title: string
  prompt: string
  play_id: string
  type?: 'practice' | 'watch'
}
