import type { ReactNode } from 'react'

interface SectionLabelProps {
  children: ReactNode
}

export function SectionLabel({ children }: SectionLabelProps) {
  return (
    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
      {children}
    </p>
  )
}
