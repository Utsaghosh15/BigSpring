import DynamicResultRenderer from './components/DynamicResultRenderer'
import type { Block } from './types'

const demoBlocks: Block[] = [
  { type: 'TEXT', data: undefined },
  {
    type: 'TABLE',
    data: {
      type: 'TABLE',
      headers: ['Pathogen', 'Amproxin', 'Standard macrolide'],
      rows: [
        ['S. pneumoniae', '94.2%', '88.5%'],
        ['S. aureus', '91.8%', '82.1%'],
        ['H. influenzae', '98.1%', '91.0%']
      ]
    }
  }
]

export default function App() {
  return (
    <div className="min-h-full bg-slate-100 p-6">
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-4 text-sm text-slate-500">Results MFE — local preview</p>
        <DynamicResultRenderer
          blocks={demoBlocks}
          messageContent="Eradication rates vary by pathogen. See the table below."
          isStreaming={false}
        />
      </div>
    </div>
  )
}
