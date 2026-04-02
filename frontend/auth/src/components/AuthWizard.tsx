import '../index.css'
import { Loader2 } from 'lucide-react'
import { useOnboarding } from '../hooks/useOnboarding'
import { CompanyPicker } from './CompanyPicker'
import { StepIndicator } from './StepIndicator'
import { UserPicker } from './UserPicker'
import { WizardHeader } from './WizardHeader'

export default function AuthWizard() {
  const {
    step,
    selectedCompany,
    selectedUser,
    isLoading,
    completionError,
    selectCompany,
    selectUser,
    goToUserStep,
    goBackToCompany,
    completeOnboarding
  } = useOnboarding()

  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-purple-100/40 p-4 sm:p-8">
      <div className="w-full max-w-[440px] overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200/80">
        <WizardHeader />

        <div className="px-6 pb-7 pt-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
              <p className="mt-4 text-sm font-medium text-slate-600">
                Setting up your workspace…
              </p>
            </div>
          ) : (
            <>
              <StepIndicator currentStep={step} />

              <div className="mt-6 px-0.5">
                {step === 1 && (
                  <>
                    <CompanyPicker
                      selectedId={selectedCompany?.id ?? null}
                      onSelect={selectCompany}
                      onContinue={goToUserStep}
                    />
                  </>
                )}

                {step === 2 && selectedCompany && (
                  <>
                    <UserPicker
                      companyId={selectedCompany.id}
                      selectedId={selectedUser?.id ?? null}
                      onSelect={selectUser}
                      onBack={goBackToCompany}
                      onGetStarted={() => void completeOnboarding()}
                      isSubmitting={isLoading}
                      completionError={completionError}
                    />
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
