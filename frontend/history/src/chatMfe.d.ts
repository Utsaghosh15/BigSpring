declare module 'chatMfe/chatStore' {
  import type { Citation } from './types'
  import type { Rep } from './types'

  interface ChatMessage {
    id: string
    role: 'user' | 'assistant'
    content: string
    isStreaming: boolean
    citations: Citation[]
    recs: Rep[]
  }

  interface ChatState {
    messages: ChatMessage[]
    isStreaming: boolean
    currentMessageId: string | null
  }

  export const useChatStore: <T>(selector: (state: ChatState) => T) => T
}
