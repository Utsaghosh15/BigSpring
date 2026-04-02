import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopNav } from '../layouts/TopNav'
import { gatewayHttpBase } from '../lib/gatewayBase'
import { useTenant } from '../tenant-context'

type Metric = {
  metric_name: string
  score: number | null
  threshold: number | null
  passed: boolean | null
  reason: string | null
}

type Evaluation = {
  id: string
  user_id: string
  query: string | null
  intent: string | null
  overall_pass: boolean | null
  eval_model: string | null
  created_at: string
  metrics: Metric[]
}

export function EvaluationsPage() {
  const { selectedCompany, selectedUser } = useTenant()
  const [items, setItems] = useState<Evaluation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const companyId = selectedCompany?.id
    if (!companyId) {
      setLoading(false)
      setError('No company in session. Go to Search first.')
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    const url = `${gatewayHttpBase()}/evaluations?company_id=${encodeURIComponent(companyId)}`
    fetch(url, { credentials: 'omit', mode: 'cors' })
      .then(async (r) => {
        if (!r.ok) {
          const t = await r.text()
          throw new Error(t || r.statusText)
        }
        return r.json() as Promise<{ evaluations: Evaluation[] }>
      })
      .then((data) => {
        if (!cancelled) setItems(data.evaluations ?? [])
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message || 'Failed to load evaluations')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedCompany?.id])

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-slate-50">
      <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <TopNav />
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div>
              <h1 className="text-lg font-semibold text-slate-900">Evaluations</h1>
              <p className="text-xs text-slate-500">
                DeepEval runs after each search (same company:{' '}
                <span className="font-medium text-slate-700">
                  {selectedCompany?.name ?? selectedCompany?.id ?? '—'}
                </span>
                ).
              </p>
            </div>
            <Link
              to="/search"
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Back to search
            </Link>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : error ? (
              <p className="text-sm text-amber-800">{error}</p>
            ) : items.length === 0 ? (
              <p className="text-sm text-slate-600">
                No evaluations yet for this company. Run a query on Search; when the agent finishes,
                metrics are written to Postgres and appear here.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                      <th className="py-2 pr-3">Time</th>
                      <th className="py-2 pr-3">Query</th>
                      <th className="py-2 pr-3">Pass</th>
                      <th className="py-2 pr-3">Metrics</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((ev) => (
                      <tr key={ev.id} className="border-b border-slate-100 align-top">
                        <td className="max-w-[140px] py-2 pr-3 font-mono text-xs text-slate-600">
                          {formatTime(ev.created_at)}
                        </td>
                        <td className="max-w-[280px] py-2 pr-3 text-slate-800">
                          <span className="line-clamp-3" title={ev.query ?? ''}>
                            {ev.query ?? '—'}
                          </span>
                          {ev.intent ? (
                            <span className="mt-0.5 block text-xs text-slate-500">
                              intent: {ev.intent}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2 pr-3">
                          {ev.overall_pass === null ? (
                            '—'
                          ) : ev.overall_pass ? (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-800">
                              pass
                            </span>
                          ) : (
                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-xs font-medium text-rose-800">
                              fail
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-xs text-slate-700">
                          {ev.metrics.length === 0 ? (
                            '—'
                          ) : (
                            <ul className="space-y-1">
                              {ev.metrics.map((m) => (
                                <li key={`${ev.id}-${m.metric_name}`}>
                                  <span className="font-medium">{m.metric_name}</span>:{' '}
                                  {m.score != null ? m.score.toFixed(3) : '—'}{' '}
                                  {m.passed != null ? (
                                    <span
                                      className={
                                        m.passed ? 'text-emerald-700' : 'text-rose-700'
                                      }
                                    >
                                      ({m.passed ? 'ok' : 'below'})
                                    </span>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {selectedUser ? (
              <p className="mt-4 text-xs text-slate-400">
                Logged in as {selectedUser.display_name} ({selectedUser.id})
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return iso
  }
}
