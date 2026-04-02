import type { PermissionContext } from '@bigspring/shared/types'

export async function resolvePermissions(
  userId: string
): Promise<PermissionContext | null> {
  const graphqlUrl = import.meta.env.VITE_GATEWAY_URL ?? ''
  const base = graphqlUrl.replace(/\/graphql\/?$/, '') || 'http://localhost:4000'
  try {
    const res = await fetch(`${base}/resolve-permissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId })
    })
    if (!res.ok) return null
    const json = (await res.json()) as Partial<PermissionContext>
    if (
      json &&
      Array.isArray(json.allowed_play_ids) &&
      typeof json.company_id === 'string'
    ) {
      return {
        allowed_play_ids: json.allowed_play_ids,
        company_id: json.company_id
      }
    }
    return null
  } catch {
    return null
  }
}
