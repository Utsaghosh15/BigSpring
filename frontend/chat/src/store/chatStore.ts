import { nanoid } from 'nanoid'
import { create } from 'zustand'
import type { Block, Citation, Message, Rep } from '../types'

interface ChatStore {
  activeScopeKey: string
  threads: Record<string, Message[]>
  messages: Message[]
  isStreaming: boolean
  currentMessageId: string | null

  setActiveScope: (scopeKey: string) => void
  resetAllThreads: () => void

  addUserMessage: (content: string) => string
  startAssistantMsg: (id: string) => void
  setThoughtTrace: (id: string, text: string) => void
  setBlocks: (id: string, blocks: Block[]) => void
  appendToken: (id: string, token: string) => void
  setBlockData: (id: string, blockType: string, data: unknown) => void
  completeMessage: (id: string, citations: Citation[], recs: Rep[]) => void
  clearMessages: () => void

  getHistory: () => { role: string; content: string }[]
}

const DEFAULT_SCOPE = 'global:all'

export const useChatStore = create<ChatStore>((set, get) => ({
  activeScopeKey: DEFAULT_SCOPE,
  threads: { [DEFAULT_SCOPE]: [] },
  messages: [],
  isStreaming: false,
  currentMessageId: null,

  setActiveScope: (scopeKey) => {
    set((state) => {
      const existing = state.threads[scopeKey]
      const threads =
        existing !== undefined ? state.threads : { ...state.threads, [scopeKey]: [] }
      return {
        activeScopeKey: scopeKey,
        threads,
        messages: threads[scopeKey],
        isStreaming: false,
        currentMessageId: null
      }
    })
  },

  resetAllThreads: () =>
    set({
      activeScopeKey: DEFAULT_SCOPE,
      threads: { [DEFAULT_SCOPE]: [] },
      messages: [],
      isStreaming: false,
      currentMessageId: null
    }),

  addUserMessage: (content) => {
    const id = nanoid()
    set((state) => {
      const nextMessages = [
        ...state.messages,
        {
          id,
          role: 'user' as const,
          content,
          blocks: [],
          citations: [],
          recs: [],
          isStreaming: false,
          thoughtTrace: ''
        }
      ]
      return {
        messages: nextMessages,
        threads: { ...state.threads, [state.activeScopeKey]: nextMessages },
        isStreaming: true
      }
    })
    return id
  },

  startAssistantMsg: (id) => {
    set((state) => {
      const nextMessages = [
        ...state.messages,
        {
          id,
          role: 'assistant' as const,
          content: '',
          blocks: [],
          citations: [],
          recs: [],
          isStreaming: true,
          thoughtTrace: ''
        }
      ]
      return {
        messages: nextMessages,
        threads: { ...state.threads, [state.activeScopeKey]: nextMessages },
        currentMessageId: id
      }
    })
  },

  setThoughtTrace: (id, text) => {
    set((state) => {
      const nextMessages = state.messages.map((m) =>
        m.id === id ? { ...m, thoughtTrace: text } : m
      )
      return {
        messages: nextMessages,
        threads: { ...state.threads, [state.activeScopeKey]: nextMessages }
      }
    })
  },

  setBlocks: (id, blocks) => {
    set((state) => {
      const nextMessages = state.messages.map((m) =>
        m.id === id ? { ...m, blocks } : m
      )
      return {
        messages: nextMessages,
        threads: { ...state.threads, [state.activeScopeKey]: nextMessages }
      }
    })
  },

  appendToken: (id, token) => {
    set((state) => {
      const nextMessages = state.messages.map((m) =>
        m.id === id ? { ...m, content: m.content + token } : m
      )
      return {
        messages: nextMessages,
        threads: { ...state.threads, [state.activeScopeKey]: nextMessages }
      }
    })
  },

  setBlockData: (id, blockType, data) => {
    set((state) => {
      const nextMessages = state.messages.map((m) =>
        m.id === id
          ? {
              ...m,
              blocks: m.blocks.map((b) =>
                b.type === blockType ? { ...b, data } : b
              )
            }
          : m
      )
      return {
        messages: nextMessages,
        threads: { ...state.threads, [state.activeScopeKey]: nextMessages }
      }
    })
  },

  completeMessage: (id, citations, recs) => {
    set((state) => {
      const nextMessages = state.messages.map((m) =>
        m.id === id
          ? {
              ...m,
              isStreaming: false,
              thoughtTrace: '',
              citations,
              recs
            }
          : m
      )
      return {
        messages: nextMessages,
        threads: { ...state.threads, [state.activeScopeKey]: nextMessages },
        isStreaming: false,
        currentMessageId: null
      }
    })
  },

  clearMessages: () =>
    set((state) => ({
      messages: [],
      threads: { ...state.threads, [state.activeScopeKey]: [] },
      isStreaming: false,
      currentMessageId: null
    })),

  getHistory: () => {
    const { messages } = get()
    return messages
      .filter((m) => !m.isStreaming)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))
  }
}))
