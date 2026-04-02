declare module 'shell/tenant' {
  import type { ReactNode } from 'react'

  export interface TenantContextValue {
    selectedCompany: import('@bigspring/shared/types').Company | null
    selectedUser: import('@bigspring/shared/types').User | null
    allowedPlays: import('@bigspring/shared/types').Play[]
    selectedPlayId: string | null
    permissionContext: import('@bigspring/shared/types').PermissionContext | null
    setSelectedCompany: (
      company: import('@bigspring/shared/types').Company
    ) => void
    setSelectedUser: (user: import('@bigspring/shared/types').User) => void
    setAllowedPlays: (plays: import('@bigspring/shared/types').Play[]) => void
    setSelectedPlayId: (id: string | null) => void
    setPermissionContext: (
      ctx: import('@bigspring/shared/types').PermissionContext | null
    ) => void
    clearSession: () => void
  }

  export function TenantProvider(props: { children: ReactNode }): JSX.Element
  export function useTenant(): TenantContextValue
}
