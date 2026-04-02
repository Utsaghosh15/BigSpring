/** HTTP origin for the gateway (no `/graphql`), for REST routes proxied by the gateway. */
export function gatewayHttpBase(): string {
  const graphqlUrl = import.meta.env.VITE_GATEWAY_URL ?? ''
  return graphqlUrl.replace(/\/graphql\/?$/, '') || 'http://localhost:4000'
}
