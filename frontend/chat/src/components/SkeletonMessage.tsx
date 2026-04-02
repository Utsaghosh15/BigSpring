import type { Block } from '../types'

interface SkeletonMessageProps {
  blocks: Block[]
}

export function SkeletonMessage({ blocks }: SkeletonMessageProps) {
  if (blocks.length === 0) return null

  return (
    <div className="space-y-4">
      {blocks.map((block, i) => {
        if (block.type === 'TEXT') {
          return (
            <div key={`text-${i}`} className="animate-pulse">
              <div className="mb-2 h-3 w-full rounded bg-slate-200" />
              <div className="mb-2 h-3 w-4/5 rounded bg-slate-200" />
              <div className="h-3 w-3/5 rounded bg-slate-200" />
            </div>
          )
        }
        if (block.type === 'TABLE') {
          if (block.data) return null
          return (
            <div
              key={`table-${i}`}
              className="mt-3 grid animate-pulse grid-cols-3 gap-2"
            >
              {Array.from({ length: 9 }).map((_, j) => (
                <div key={j} className="h-8 rounded bg-slate-200" />
              ))}
            </div>
          )
        }
        return null
      })}
    </div>
  )
}
