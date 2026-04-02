import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode
} from 'react'
import type { Company, PermissionContext, Play, User } from '@bigspring/shared/types'

export interface TenantContextValue {
  selectedCompany: Company | null
  selectedUser: User | null
  allowedPlays: Play[]
  selectedPlayId: string | null
  permissionContext: PermissionContext | null
  setSelectedCompany: (company: Company) => void
  setSelectedUser: (user: User) => void
  setAllowedPlays: (plays: Play[]) => void
  setSelectedPlayId: (id: string | null) => void
  setPermissionContext: (ctx: PermissionContext | null) => void
  clearSession: () => void
}

export const TenantContext = createContext<TenantContextValue | null>(null)

export function TenantProvider({ children }: { children: ReactNode }) {
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [allowedPlays, setAllowedPlays] = useState<Play[]>([])
  const [selectedPlayId, setSelectedPlayId] = useState<string | null>(null)
  const [permissionContext, setPermissionContext] =
    useState<PermissionContext | null>(null)

  const clearSession = useCallback(() => {
    setSelectedCompany(null)
    setSelectedUser(null)
    setAllowedPlays([])
    setSelectedPlayId(null)
    setPermissionContext(null)
  }, [])

  const value = useMemo<TenantContextValue>(
    () => ({
      selectedCompany,
      selectedUser,
      allowedPlays,
      selectedPlayId,
      permissionContext,
      setSelectedCompany,
      setSelectedUser,
      setAllowedPlays,
      setSelectedPlayId,
      setPermissionContext,
      clearSession
    }),
    [
      selectedCompany,
      selectedUser,
      allowedPlays,
      selectedPlayId,
      permissionContext,
      clearSession
    ]
  )

  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  )
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext)
  if (!ctx) {
    throw new Error('useTenant must be used within TenantProvider')
  }
  return ctx
}

export type { Company, PermissionContext, Play, User } from '@bigspring/shared/types'
