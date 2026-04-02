import { useApolloClient } from '@apollo/client'
import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { eventBus } from '@bigspring/shared/eventBus'
import { useTenant } from 'shell/tenant'
import type { Company, User } from '@bigspring/shared/types'
import { GET_PLAYS } from '../graphql/queries'
import { resolvePermissions } from '../lib/resolvePermissions'

export function useOnboarding() {
  const client = useApolloClient()
  const navigate = useNavigate()
  const {
    setSelectedCompany,
    setSelectedUser,
    setAllowedPlays,
    setSelectedPlayId,
    setPermissionContext
  } = useTenant()

  const [step, setStep] = useState<1 | 2>(1)
  const [selectedCompany, setLocalCompany] = useState<Company | null>(null)
  const [selectedUser, setLocalUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [completionError, setCompletionError] = useState<string | null>(null)

  const selectCompany = useCallback((c: Company) => {
    setLocalCompany(c)
  }, [])

  const selectUser = useCallback((u: User) => {
    setLocalUser(u)
  }, [])

  const goToUserStep = useCallback(() => {
    if (selectedCompany) setStep(2)
  }, [selectedCompany])

  const goBackToCompany = useCallback(() => {
    setStep(1)
    setLocalUser(null)
    setCompletionError(null)
  }, [])

  const completeOnboarding = useCallback(async () => {
    if (!selectedCompany || !selectedUser) return

    setIsLoading(true)
    setCompletionError(null)

    try {
      const { data, error } = await client.query({
        query: GET_PLAYS,
        variables: { user_id: selectedUser.id },
        fetchPolicy: 'network-only'
      })

      if (error || !data?.plays) {
        setCompletionError(
          'Unable to set up your workspace. Please try again.'
        )
        setIsLoading(false)
        return
      }

      const plays = data.plays
      let permission = await resolvePermissions(selectedUser.id)

      if (!permission) {
        permission = {
          allowed_play_ids: plays.map((p: { id: string }) => p.id),
          company_id: selectedCompany.id
        }
      }

      setSelectedCompany(selectedCompany)
      setSelectedUser(selectedUser)
      setAllowedPlays(plays)
      setSelectedPlayId(null)
      setPermissionContext(permission)

      eventBus.emit('tenant:selected', {
        user_id: selectedUser.id,
        company_id: selectedCompany.id
      })

      navigate('/search')
    } catch {
      setCompletionError('Unable to set up your workspace. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [
    client,
    navigate,
    selectedCompany,
    selectedUser,
    setAllowedPlays,
    setPermissionContext,
    setSelectedCompany,
    setSelectedPlayId,
    setSelectedUser
  ])

  return {
    step,
    selectedCompany,
    selectedUser,
    isLoading,
    completionError,
    selectCompany,
    selectUser,
    goToUserStep,
    goBackToCompany,
    completeOnboarding
  }
}
