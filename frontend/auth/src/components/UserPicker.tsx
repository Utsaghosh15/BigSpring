import { useQuery } from '@apollo/client'
import { Check, Loader2, User } from 'lucide-react'
import type { User as UserType } from '@bigspring/shared/types'
import { GET_USERS } from '../graphql/queries'

function initials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}

interface UserPickerProps {
  companyId: string
  selectedId: string | null
  onSelect: (user: UserType) => void
  onBack: () => void
  onGetStarted: () => void
  isSubmitting: boolean
  completionError: string | null
}

export function UserPicker({
  companyId,
  selectedId,
  onSelect,
  onBack,
  onGetStarted,
  isSubmitting,
  completionError
}: UserPickerProps) {
  const { data, loading, error } = useQuery(GET_USERS, {
    variables: { company_id: companyId },
    skip: !companyId,
    fetchPolicy: 'network-only'
  })

  if (loading) {
    return (
      <div className="space-y-3 py-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[60px] animate-pulse rounded-xl bg-slate-200"
          />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-6 text-center">
        <p className="text-sm text-slate-500">
          Unable to load users. Please go back and try again.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Back
        </button>
      </div>
    )
  }

  const users: UserType[] = data?.users ?? []

  return (
    <div>
      <div className="mb-5 flex items-center gap-2.5 text-slate-700">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <User className="h-4 w-4" strokeWidth={2} />
        </div>
        <span className="text-[15px] font-semibold tracking-tight">
          Select your profile
        </span>
      </div>

      {completionError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {completionError}
        </div>
      )}

      <ul className="space-y-2.5">
        {users.map((u) => {
          const selected = selectedId === u.id
          return (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onSelect(u)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left shadow-sm transition-all ${
                  selected
                    ? 'border-purple-400 bg-purple-50/90 ring-2 ring-purple-200/80'
                    : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/90'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    selected
                      ? 'bg-purple-600 text-white shadow-inner shadow-purple-900/20'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {initials(u.display_name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-[15px] font-semibold tracking-tight ${
                      selected ? 'text-purple-900' : 'text-slate-900'
                    }`}
                  >
                    {u.display_name}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-slate-500">
                    {u.role}
                  </div>
                </div>
                {selected && (
                  <Check className="h-5 w-5 shrink-0 text-purple-600" strokeWidth={2.5} />
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-7 flex gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
        >
          Back
        </button>
        <button
          type="button"
          disabled={!selectedId || isSubmitting}
          onClick={onGetStarted}
          className="flex-[1.35] rounded-2xl bg-gradient-to-r from-purple-600 to-purple-700 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-700 hover:to-purple-800 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Please wait
            </span>
          ) : (
            'Get Started'
          )}
        </button>
      </div>
    </div>
  )
}
