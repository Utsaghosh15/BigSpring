import { useChatStore } from 'chatMfe/chatStore'

export function useLatestMessage() {
  const messages = useChatStore((state) => state.messages)
  const isStreaming = useChatStore((state) => state.isStreaming)

  const latestAssistant = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant')

  const hasContent =
    !!latestAssistant && !latestAssistant.isStreaming

  return {
    citations: latestAssistant?.citations ?? [],
    recs: latestAssistant?.recs ?? [],
    isStreaming,
    hasContent,
    latestAssistantId: latestAssistant?.id ?? ''
  }
}
