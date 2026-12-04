import { expect, it, vi } from 'vitest'
import {
  Environment,
  Network,
  RecordSource,
  Store,
  commitLocalUpdate,
  createOperationDescriptor,
  fetchQuery,
  getRequest,
  type GraphQLResponse,
} from 'relay-runtime'
import { loadQuery } from 'react-relay'
import homeQueryNode from '../__generated__/homeQuery.graphql'
import panelQueryNode from '../-components/__generated__/homePanelRefetchQuery.graphql'
import { homeRangeVariables, withPreparedHomeRange } from './home-range'

const household = {
  __typename: 'Household',
  id: 'household-1',
  transactions: {
    edges: [],
    pageInfo: { hasNextPage: false, endCursor: null },
  },
  financialReport: {
    incomeBreakdown: { total: '0' },
    expensesBreakdown: { total: '0' },
  },
}
const variables = homeRangeVariables('2026-06-01', '2026-06-30', null)
const operation = createOperationDescriptor(
  getRequest(homeQueryNode),
  variables,
)

it('refreshes the route operation after invalidation, so navigation does not fetch and suspend again', async () => {
  let complete: ((response: GraphQLResponse) => void) | undefined
  let slow = false
  const network = vi.fn((request: { name: string }) => {
    if (slow)
      return new Promise<GraphQLResponse>((resolve) => {
        complete = resolve
      })
    return Promise.resolve({
      data: request.name === 'homeQuery' ? { household } : { node: household },
    })
  })
  const environment = new Environment({
    network: Network.create(network),
    store: new Store(new RecordSource()),
  })
  await fetchQuery(environment, homeQueryNode, variables).toPromise()
  const retained = environment.retain(operation)
  commitLocalUpdate(environment, (store) =>
    store.get(household.id)?.invalidateRecord(),
  )
  await fetchQuery(environment, panelQueryNode, {
    ...variables,
    id: household.id,
  }).toPromise()
  expect(environment.check(operation).status).toBe('stale')

  slow = true
  const navigate = vi.fn(async () => {
    expect(environment.check(operation).status).toBe('available')
    const calls = network.mock.calls.length
    const queryRef = loadQuery(environment, homeQueryNode, variables, {
      fetchPolicy: 'store-or-network',
    })
    expect(network).toHaveBeenCalledTimes(calls)
    queryRef.dispose()
  })
  const pending = withPreparedHomeRange(environment, variables, navigate)
  expect(navigate).not.toHaveBeenCalled()
  complete!({ data: { household } })
  await pending
  expect(navigate).toHaveBeenCalledOnce()
  retained.dispose()
})

it('leaves the current route in place on a network error and releases its temporary retention', async () => {
  const environment = new Environment({
    network: Network.create(() => Promise.reject(new Error('offline'))),
    store: new Store(new RecordSource()),
  })
  const dispose = vi.fn()
  vi.spyOn(environment, 'retain').mockReturnValue({ dispose })
  const navigate = vi.fn()
  await expect(
    withPreparedHomeRange(environment, variables, navigate),
  ).rejects.toThrow('offline')
  expect(navigate).not.toHaveBeenCalled()
  expect(dispose).toHaveBeenCalledOnce()
})
