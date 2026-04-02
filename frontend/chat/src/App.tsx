import { ApolloProvider } from '@apollo/client'
import { apolloClient } from './apollo'
import ChatArea from './components/ChatArea'

/** Standalone: run the shell on port 3000 so shell/tenant is available if you wrap with TenantProvider. */

export default function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <ChatArea />
    </ApolloProvider>
  )
}
