import {
  createOperationDescriptor,
  fetchQuery,
  getRequest,
  type GraphQLTaggedNode,
  type IEnvironment,
  type OperationType,
} from 'relay-runtime'

export async function withPreparedQuery<T extends OperationType>(
  environment: IEnvironment,
  query: GraphQLTaggedNode,
  variables: T['variables'],
  navigate: () => Promise<void>,
) {
  // Warm and retain the exact route operation, including freshness metadata,
  // until navigation hands ownership to the route's preloaded query.
  const retained = environment.retain(
    createOperationDescriptor(getRequest(query), variables),
  )
  try {
    await fetchQuery<T>(environment, query, variables, {
      fetchPolicy: 'network-only',
    }).toPromise()
    await navigate()
  } finally {
    retained.dispose()
  }
}
