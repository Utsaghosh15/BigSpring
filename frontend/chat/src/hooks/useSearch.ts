import { useApolloClient } from '@apollo/client'
import { nanoid } from 'nanoid'
import { useCallback, useEffect, useRef } from 'react'
import { useTenant } from 'shell/tenant'
import { SEARCH_SUBSCRIPTION } from '../graphql/subscriptions'
import { useChatStore } from '../store/chatStore'

/** Module scope: survives ChatArea remount so we only clear when the tenant user actually changes. */
let lastChatUserId: string | null | undefined = undefined

export function useSearch() {
  const apolloClient = useApolloClient()
  const { permissionContext, selectedPlayId, selectedUser, selectedCompany } =
    useTenant()
  const subRef = useRef<{ unsubscribe: () => void } | null>(null)

  useEffect(() => {
    const uid = selectedUser?.id ?? null
    if (lastChatUserId !== uid) {
      lastChatUserId = uid
      subRef.current?.unsubscribe()
      subRef.current = null
      useChatStore.getState().clearMessages()
    }
  }, [selectedUser?.id])

  useEffect(() => {
    return () => subRef.current?.unsubscribe()
  }, [])

  const submitQuery = useCallback(
    async (query: string) => {
      const store = useChatStore.getState()

      const history = store.getHistory()

      store.addUserMessage(query)

      const assistantId = nanoid()
      store.startAssistantMsg(assistantId)

      const uid = selectedUser?.id
      const companyId =
        permissionContext?.company_id ?? selectedCompany?.id ?? ''

      if (!uid || !companyId) {
        store.appendToken(
          assistantId,
          !uid
            ? 'No user is selected. Go back to onboarding and choose a company and user.'
            : 'Missing company for this session (permission lookup may have failed or returned no data). Try re-selecting your user, run DB seed so your user has play_assignments, or check that the gateway can reach the identity service.'
        )
        store.completeMessage(assistantId, [], [])
        return
      }

      let validatedPlayId: string | null = selectedPlayId
      if (validatedPlayId && permissionContext) {
        if (!permissionContext.allowed_play_ids.includes(validatedPlayId)) {
          validatedPlayId = null
        }
      }

      subRef.current?.unsubscribe()

      const observable = apolloClient.subscribe({
        query: SEARCH_SUBSCRIPTION,
        variables: {
          input: {
            query,
            user_id: uid,
            company_id: companyId,
            history,
            selected_play_id: validatedPlayId
          }
        }
      })

      const subscription = observable.subscribe({
        next: (result) => {
          const chunk = result.data?.search as
            | { type: string; data: string }
            | undefined
          if (!chunk) return

          const { type, data: rawData } = chunk
          const st = useChatStore.getState()

          switch (type) {
            case 'TRACE':
              st.setThoughtTrace(assistantId, rawData)
              break

            case 'ENVELOPE': {
              try {
                const envelope = JSON.parse(rawData) as { blocks?: unknown[] }
                const blocks = Array.isArray(envelope.blocks)
                  ? envelope.blocks
                  : []
                st.setBlocks(assistantId, blocks as import('../types').Block[])
              } catch {
                /* ignore malformed envelope */
              }
              break
            }

            case 'TOKEN':
              st.appendToken(assistantId, rawData)
              break

            case 'BLOCK_DATA': {
              try {
                const blockData = JSON.parse(rawData) as {
                  type?: string
                  [key: string]: unknown
                }
                const t = blockData.type
                if (t) st.setBlockData(assistantId, t, blockData)
              } catch {
                /* ignore */
              }
              break
            }

            case 'DONE': {
              try {
                const done = JSON.parse(rawData) as {
                  citations?: import('../types').Citation[]
                  recs?: import('../types').Rep[]
                }
                st.completeMessage(
                  assistantId,
                  done.citations ?? [],
                  done.recs ?? []
                )
              } catch {
                st.completeMessage(assistantId, [], [])
              }
              subscription.unsubscribe()
              subRef.current = null
              break
            }

            case 'ERROR':
              st.completeMessage(assistantId, [], [])
              subscription.unsubscribe()
              subRef.current = null
              break

            default:
              break
          }
        },
        error: (err) => {
          console.error('Subscription error:', err)
          const detail =
            err instanceof Error ? err.message : String(err)
          useChatStore.getState().appendToken(
            assistantId,
            `Search could not complete: ${detail}. If the page is blank after a question, confirm the agent URL matches the gateway (backend .env AGENT_PORT or AGENT_SERVICE_URL) and that the agent process is running.`
          )
          useChatStore.getState().completeMessage(assistantId, [], [])
          subRef.current = null
        }
      })

      subRef.current = subscription
    },
    [
      apolloClient,
      permissionContext,
      selectedCompany?.id,
      selectedPlayId,
      selectedUser?.id
    ]
  )

  return { submitQuery }
}
