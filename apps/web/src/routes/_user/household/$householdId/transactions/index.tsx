import { loadRouteQuery } from '@/lib/relay/load-route-query'
import { environment } from '@/environment'
import { useHousehold } from '@/hooks/use-household'
import { useHouseholdViewScope } from '@/hooks/use-household-view-scope'
import { readViewUserIds } from '@/hooks/view-scope-store'
import { transactionSearchVariables } from '@/lib/transaction-search'
import { createFileRoute } from '@tanstack/react-router'
import {
  fetchQuery,
  usePreloadedQuery,
  useSubscribeToInvalidationState,
} from 'react-relay'
import { graphql } from 'relay-runtime'
import { TransactionsPanel } from './-components/transactions-panel'
import type { transactionsQuery } from './__generated__/transactionsQuery.graphql'

const query = graphql`
  query transactionsQuery($where: TransactionWhereInput) {
    household {
      # eslint-disable-next-line relay/must-colocate-fragment-spreads
      ...transactionsPanelFragment @arguments(where: $where)
    }
  }
`

export const Route = createFileRoute(
  '/_user/household/$householdId/transactions/',
)({
  component: RouteComponent,
  loaderDeps: ({ search }) => ({
    filters: search.filters,
  }),
  loader: ({ deps, params }) => {
    const variables = transactionSearchVariables(
      readViewUserIds(params.householdId),
      deps.filters,
    )

    return loadRouteQuery<transactionsQuery>(environment, query, variables, {
      fetchPolicy: 'store-or-network',
    })
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const queryRef = Route.useLoaderData()
  const { household } = useHousehold()
  const { viewUserIds } = useHouseholdViewScope()

  const data = usePreloadedQuery<transactionsQuery>(query, queryRef)

  useSubscribeToInvalidationState([household.id], () => {
    fetchQuery(
      environment,
      query,
      transactionSearchVariables(viewUserIds ?? null, search.filters),
      { fetchPolicy: 'network-only' },
    ).subscribe({})
  })

  return <TransactionsPanel fragmentRef={data.household} />
}
