import { lazy, Suspense } from 'react'

const AuthWizard = lazy(() => import('authMfe/AuthWizard'))

export function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-full items-center justify-center bg-slate-100">
          <div className="rounded-xl border border-slate-200 bg-white px-8 py-10 text-sm text-slate-500 shadow-sm">
            Loading onboarding…
          </div>
        </div>
      }
    >
      <AuthWizard />
    </Suspense>
  )
}
