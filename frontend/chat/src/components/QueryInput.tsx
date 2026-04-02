import { SendHorizontal } from 'lucide-react'
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useEffect
} from 'react'
import { useChatStore } from '../store/chatStore'

interface QueryInputProps {
  value: string
  onChange: (v: string) => void
  onSubmit: (text: string) => void
}

export function QueryInput({ value, onChange, onSubmit }: QueryInputProps) {
  const isStreaming = useChatStore((s) => s.isStreaming)
  const taRef = useRef<HTMLTextAreaElement>(null)

  const resize = useCallback(() => {
    const el = taRef.current
    if (!el) return
    el.style.height = '0px'
    const next = Math.min(120, Math.max(36, el.scrollHeight))
    el.style.height = `${next}px`
  }, [])

  useLayoutEffect(() => {
    resize()
  }, [value, resize])

  useEffect(() => {
    resize()
  }, [resize])

  const submit = () => {
    const t = value.trim()
    if (!t || isStreaming) return
    onSubmit(t)
  }

  return (
    <div className="flex shrink-0 flex-col border-t border-slate-200 bg-white px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={taRef}
          rows={1}
          value={value}
          disabled={isStreaming}
          placeholder="Ask anything about your training content..."
          className="min-h-[36px] max-h-[120px] flex-1 resize-none overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-50"
          onChange={(e) => onChange(e.target.value)}
          onInput={resize}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
        />
        <button
          type="button"
          disabled={isStreaming || !value.trim()}
          onClick={submit}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-600 text-white transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send"
        >
          <SendHorizontal className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}
