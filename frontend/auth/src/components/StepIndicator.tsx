import { Check } from 'lucide-react'

interface StepIndicatorProps {
  currentStep: 1 | 2
}

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  const step1Done = currentStep === 2
  const step2Active = currentStep === 2

  return (
    <div className="-mx-6 border-b border-slate-100 bg-gradient-to-b from-slate-50/90 to-white px-4 py-5">
      <div className="flex items-center justify-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-sm ${
              step1Done
                ? 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-200'
                : 'bg-purple-600 text-white ring-2 ring-purple-500/40'
            }`}
          >
            {step1Done ? <Check className="h-[18px] w-[18px]" strokeWidth={2.5} /> : '1'}
          </div>
          <span
            className={`text-sm font-semibold ${
              step1Done ? 'text-slate-500' : 'text-purple-700'
            }`}
          >
            Company
          </span>
        </div>

        <div
          className={`h-0.5 w-12 rounded-full sm:w-20 ${step2Active ? 'bg-purple-300' : 'bg-slate-200'}`}
        />

        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-sm ${
              step2Active
                ? 'bg-purple-600 text-white ring-2 ring-purple-500/40'
                : 'bg-slate-200 text-slate-500 ring-1 ring-slate-300/80'
            }`}
          >
            2
          </div>
          <span
            className={`text-sm font-semibold ${
              step2Active ? 'text-purple-700' : 'text-slate-400'
            }`}
          >
            User
          </span>
        </div>
      </div>
    </div>
  )
}
