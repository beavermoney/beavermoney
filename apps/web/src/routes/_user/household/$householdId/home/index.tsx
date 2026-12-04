import { loadRouteQuery } from '@/lib/relay/load-route-query'
import { environment } from '@/environment'
import { useHousehold } from '@/hooks/use-household'
import { useHouseholdViewScope } from '@/hooks/use-household-view-scope'
import { readViewUserIds } from '@/hooks/view-scope-store'
import { homeRangeVariables } from './-data/home-range'
import { createFileRoute } from '@tanstack/react-router'
import {
  fetchQuery,
  usePreloadedQuery,
  useSubscribeToInvalidationState,
} from 'react-relay'
import { graphql } from 'relay-runtime'
import { HomePanel } from './-components/home-panel'
import type { homeQuery } from './__generated__/homeQuery.graphql'

const query = graphql`
  query homeQuery(
    $where: TransactionWhereInput
    $startDate: Time!
    $endDate: Time!
    $viewUserIds: [ID!]
  ) {
    household {
      # eslint-disable-next-line relay/must-colocate-fragment-spreads
      ...homePanelFragment
        @arguments(
          where: $where
          startDate: $startDate
          endDate: $endDate
          viewUserIds: $viewUserIds
        )
    }
  }
`

export const Route = createFileRoute('/_user/household/$householdId/home/')({
  component: RouteComponent,
  loaderDeps: ({ search }) => ({
    start: search.start,
    end: search.end,
  }),
  loader: ({ deps, params }) => {
    const variables = homeRangeVariables(
      deps.start,
      deps.end,
      readViewUserIds(params.householdId),
    )

    return loadRouteQuery<homeQuery>(environment, query, variables, {
      fetchPolicy: 'store-or-network',
    })
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const queryRef = Route.useLoaderData()
  const { household } = useHousehold()
  const { viewUserIds } = useHouseholdViewScope()

  const data = usePreloadedQuery<homeQuery>(query, queryRef)

  useSubscribeToInvalidationState([household.id], () => {
    fetchQuery(
      environment,
      query,
      homeRangeVariables(search.start, search.end, viewUserIds ?? null),
      { fetchPolicy: 'network-only' },
    ).subscribe({})
  })

  return <HomePanel fragmentRef={data.household} />
}
