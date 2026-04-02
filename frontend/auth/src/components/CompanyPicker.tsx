import { useQuery } from '@apollo/client'
import { Building2, Check } from 'lucide-react'
import type { Company } from '@bigspring/shared/types'
import { GET_COMPANIES } from '../graphql/queries'
import { companyInitialClass, companyInitialLetter } from '../lib/companyStyles'

interface CompanyPickerProps {
  selectedId: string | null
  onSelect: (company: Company) => void
  onContinue: () => void
}

export function CompanyPicker({
  selectedId,
  onSelect,
  onContinue
}: CompanyPickerProps) {
  const { data, loading, error, refetch } = useQuery(GET_COMPANIES)

  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[52px] animate-pulse rounded-xl bg-slate-200"
          />
        ))}
      </div>
    )
  }

  if (error) {
    const networkHint =
      error.networkError != null
        ? 'Often this is a wrong `VITE_GATEWAY_URL`: it must be the **port 4000** Cloudflare URL ending in `/graphql`, not your shell (:3000) URL. Rebuild auth after fixing `frontend/.env`.'
        : null
    const dbHint = error.message.includes('database')
      ? 'Fix backend: Postgres running, `backend/.env` POSTGRES_* matches Docker, run `seed_postgres.py` if the DB is empty.'
      : null
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-6 text-left">
        <p className="text-sm text-slate-500">
          Unable to load companies. Please refresh.
        </p>
        <p className="mt-3 break-words rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
          {error.message}
        </p>
        {networkHint && (
          <p className="mt-2 text-xs text-slate-500">{networkHint}</p>
        )}
        {dbHint && (
          <p className="mt-2 text-xs text-slate-500">{dbHint}</p>
        )}
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Retry
        </button>
      </div>
    )
  }

  const companies: Company[] = data?.companies ?? []

  if (companies.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-8 text-center">
        <p className="text-sm text-slate-600">No companies found.</p>
        <p className="mt-2 text-xs text-slate-500">
          Seed the database or confirm the gateway can reach Postgres.
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-5 flex items-center gap-2.5 text-slate-700">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Building2 className="h-4 w-4" strokeWidth={2} />
        </div>
        <span className="text-[15px] font-semibold tracking-tight">
          Select your company
        </span>
      </div>

      <ul className="space-y-2.5">
        {companies.map((company) => {
          const selected = selectedId === company.id
          return (
            <li key={company.id}>
              <button
                type="button"
                onClick={() => onSelect(company)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left shadow-sm transition-all ${
                  selected
                    ? 'border-purple-400 bg-purple-50/90 ring-2 ring-purple-200/80'
                    : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/90'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${companyInitialClass(company.name)}`}
                >
                  {companyInitialLetter(company.name)}
                </div>
                <span
                  className={`flex-1 text-[15px] font-semibold tracking-tight ${
                    selected ? 'text-purple-900' : 'text-slate-800'
                  }`}
                >
                  {company.name}
                </span>
                {selected && (
                  <Check className="h-5 w-5 shrink-0 text-purple-600" strokeWidth={2.5} />
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        disabled={!selectedId}
        onClick={onContinue}
        className="mt-7 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-purple-700 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-700 hover:to-purple-800 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
      >
        Continue
      </button>
    </div>
  )
}
