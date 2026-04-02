import '../index.css'
import { useState } from 'react'
import { useSearch } from '../hooks/useSearch'
import { useChatStore } from '../store/chatStore'
import { MessageList } from './MessageList'
import { QueryInput } from './QueryInput'

const SUGGESTIONS = [
  'What is the eradication rate?',
  'How does Amproxin work?',
  'Review my last pitch'
]

export default function ChatArea() {
  const messages = useChatStore((s) => s.messages)
  const { submitQuery } = useSearch()
  const [draft, setDraft] = useState('')

  const empty = messages.length === 0

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50">
      {empty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-purple-600 text-xs font-bold text-white">
            BS
          </div>
          <p className="text-center text-base text-slate-500">
            Ask anything about your training
          </p>
          <div className="flex max-w-md flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setDraft(s)}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-600 transition-colors hover:bg-slate-200"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <MessageList messages={messages} />
      )}

      <QueryInput
        value={draft}
        onChange={setDraft}
        onSubmit={(text) => {
          void submitQuery(text)
          setDraft('')
        }}
      />
    </div>
  )
}
