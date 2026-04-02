export interface Company {
  id: string
  name: string
  description?: string | null
}

export interface User {
  id: string
  username: string
  display_name: string
  role: string
  company_id: string
}

export interface Play {
  id: string
  title: string
}

export interface PermissionContext {
  allowed_play_ids: string[]
  company_id: string
}
