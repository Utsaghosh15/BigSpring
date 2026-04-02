import type { ReactNode } from 'react'
import { TopNav } from './TopNav'

export interface AppLayoutProps {
  leftSidebar: ReactNode
  main: ReactNode
  rightSidebar: ReactNode
}

export function AppLayout({ leftSidebar, main, rightSidebar }: AppLayoutProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-slate-50">
      <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <TopNav />
          <div className="flex min-h-0 flex-1">
            <aside className="w-[240px] shrink-0 overflow-y-auto border-r border-slate-200 bg-white">
              {leftSidebar}
            </aside>
            <main className="min-w-0 flex-1 overflow-hidden bg-white">{main}</main>
            <aside className="w-[280px] shrink-0 overflow-y-auto border-l border-slate-200 bg-white">
              {rightSidebar}
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}
