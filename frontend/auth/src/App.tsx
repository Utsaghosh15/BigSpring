import { ApolloProvider } from '@apollo/client'
import { BrowserRouter } from 'react-router-dom'
import { TenantProvider } from 'shell/tenant'
import { apolloClient } from './apollo'
import AuthWizard from './components/AuthWizard'

/** Standalone dev: start the shell on port 3000 first so the shell/tenant remote resolves. */

export default function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <BrowserRouter>
        <TenantProvider>
          <AuthWizard />
        </TenantProvider>
      </BrowserRouter>
    </ApolloProvider>
  )
}
