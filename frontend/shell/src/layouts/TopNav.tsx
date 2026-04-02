import { ArrowLeft, ClipboardList } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { gatewayHttpBase } from '../lib/gatewayBase'
import { useTenant } from '../tenant-context'

function initialsFromDisplayName(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (
    (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  )
}

export function TopNav() {
  const { selectedUser, clearSession } = useTenant()
  const navigate = useNavigate()

  const initials = selectedUser
    ? initialsFromDisplayName(selectedUser.display_name)
    : '—'

  const handleSwitchUser = () => {
    const uid = selectedUser?.id
    if (uid) {
      void fetch(`${gatewayHttpBase()}/permissions/${encodeURIComponent(uid)}`, {
        method: 'DELETE'
      }).catch(() => {
        /* best-effort: Identity may be down; still reset local session */
      })
    }
    clearSession()
    navigate('/', { replace: true })
  }

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
      <div className="flex items-center gap-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-purple-600 text-xs font-bold text-white"
          aria-hidden
        >
          BS
        </div>
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-lg font-bold text-slate-900">BigSpring</span>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-700 ring-1 ring-inset ring-teal-200/80">
            Knowledge-to-Action Search
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/evaluations"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          title="View DeepEval runs for this company"
        >
          <ClipboardList className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span className="hidden sm:inline">Evaluations</span>
        </Link>
        <button
          type="button"
          onClick={handleSwitchUser}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          Switch User
        </button>
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white shadow-sm"
          title={selectedUser?.display_name ?? 'No user'}
        >
          {initials}
        </div>
      </div>
    </header>
  )
}
