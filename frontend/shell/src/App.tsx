import { Navigate, Route, Routes } from 'react-router-dom'
import { useTenant } from './tenant-context'
import { EvaluationsPage } from './pages/EvaluationsPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { SearchPage } from './pages/SearchPage'

function OnboardingRoute() {
  const { selectedUser } = useTenant()
  if (selectedUser) {
    return <Navigate to="/search" replace />
  }
  return <OnboardingPage />
}

function searchLayoutPreviewEnabled() {
  return (
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    window.localStorage.getItem('bigspring-shell-preview') === '1'
  )
}

function SearchRoute() {
  const { selectedUser } = useTenant()
  if (!selectedUser && !searchLayoutPreviewEnabled()) {
    return <Navigate to="/" replace />
  }
  return <SearchPage />
}

function EvaluationsRoute() {
  const { selectedUser, selectedCompany } = useTenant()
  if (!selectedUser && !searchLayoutPreviewEnabled()) {
    return <Navigate to="/" replace />
  }
  if (!selectedCompany) {
    return <Navigate to="/search" replace />
  }
  return <EvaluationsPage />
}

export default function App() {
  return (
    <div className="h-full min-h-0">
      <Routes>
        <Route path="/" element={<OnboardingRoute />} />
        <Route path="/search" element={<SearchRoute />} />
        <Route path="/evaluations" element={<EvaluationsRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
