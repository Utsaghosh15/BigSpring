import { ApolloClient, HttpLink, InMemoryCache, split } from '@apollo/client'
import { GraphQLWsLink } from '@apollo/client/link/subscriptions'
import { getMainDefinition } from '@apollo/client/utilities'
import { createClient } from 'graphql-ws'

/** Must be the GraphQL HTTP endpoint (gateway :4000), not the shell (:3000). */
const gqlHttp =
  import.meta.env.VITE_GATEWAY_URL || 'http://localhost:4000/graphql'
const gqlWs =
  import.meta.env.VITE_GATEWAY_WS_URL || 'ws://localhost:4000/graphql'

const httpLink = new HttpLink({
  uri: gqlHttp
})

const wsLink = new GraphQLWsLink(
  createClient({
    url: gqlWs
  })
)

const splitLink = split(
  ({ query }) => {
    const def = getMainDefinition(query)
    return (
      def.kind === 'OperationDefinition' && def.operation === 'subscription'
    )
  },
  wsLink,
  httpLink
)

export const apolloClient = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache()
})
