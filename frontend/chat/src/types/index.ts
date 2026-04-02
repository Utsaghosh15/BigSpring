export interface Block {
  type:
    | 'TEXT'
    | 'TABLE'
    | 'VIDEO_CLIP'
    | 'OUT_OF_SCOPE'
    | 'NO_DATA'
    | 'GENERAL_FALLBACK'
    | 'GENERAL_PRO'
  data?: unknown
}

export interface Citation {
  asset_id: string
  source: string
  page?: number
  timestamp_start?: string
  timestamp_end?: string
  heading?: string
  /** Preview of retrieved chunk text when asset metadata is missing */
  snippet?: string
}

export interface Rep {
  rep_id: string
  title: string
  prompt: string
  play_id: string
  type?: 'practice' | 'watch'
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  blocks: Block[]
  citations: Citation[]
  recs: Rep[]
  isStreaming: boolean
  thoughtTrace: string
}
