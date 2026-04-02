export interface TableData {
  headers: string[]
  rows: string[][]
}

interface DataTableBlockProps {
  data: TableData | null
  isStreaming?: boolean
}

export default function DataTableBlock({
  data
}: DataTableBlockProps) {
  if (!data || !data.headers?.length) {
    return (
      <div className="mt-3 w-full overflow-hidden rounded-lg border border-slate-200">
        <div className="grid grid-cols-3 gap-px bg-slate-200">
          {[0, 1, 2].map((c) => (
            <div
              key={`h-${c}`}
              className="bg-slate-50 px-3 py-2"
            >
              <div className="h-3 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="bg-white px-3 py-2">
              <div className="h-3 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const { headers, rows } = data

  return (
    <div className="mt-3 w-full overflow-hidden rounded-lg border border-slate-200">
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            {headers.map((h, i) => (
              <th
                key={i}
                className="px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wide text-slate-500"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr
              key={ri}
              className={
                ri < rows.length - 1 ? 'border-b border-slate-100' : ''
              }
            >
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={`px-3 py-[7px] text-xs ${
                    ci === 1
                      ? 'font-medium text-teal-700'
                      : 'text-slate-700'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
