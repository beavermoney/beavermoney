import { loadRouteQuery } from '@/lib/relay/load-route-query'
import { withPreparedQuery } from '@/lib/relay/with-prepared-query'
import { accountTransactionSearchVariables } from '@/lib/account-transaction-search'
import { TransactionPowerSearch } from '@/components/transaction-power-search'
import { useTransactionSearch } from '@/hooks/use-transaction-search'
import { NetWorthChart } from '@/routes/_user/household/$householdId/accounts/-components/net-worth-chart'
import { environment } from '@/environment'
import { createFileRoute } from '@tanstack/react-router'
import { usePreloadedQuery, useSubscribeToInvalidationState } from 'react-relay'
import { fetchQuery, graphql } from 'relay-runtime'
import { Stack } from '@astryxdesign/core/Stack'
import { Heading } from '@astryxdesign/core/Heading'
import { Trans } from '@lingui/react/macro'
import { TransactionsList } from '../../transactions/-components/transactions-list'
import type { AccountIdTransactionsQuery } from './__generated__/AccountIdTransactionsQuery.graphql'

export const Route = createFileRoute(
  '/_user/household/$householdId/accounts/$accountId/',
)({
  component: RouteComponent,
  loaderDeps: ({ search }) => ({ filters: search.filters }),
  loader: ({ params, deps }) =>
    loadRouteQuery<AccountIdTransactionsQuery>(
      environment,
      AccountIdTransactionsQuery,
      accountTransactionSearchVariables(params.accountId, deps.filters),
      { fetchPolicy: 'store-or-network' },
    ),
})

const AccountIdTransactionsQuery = graphql`
  query AccountIdTransactionsQuery($id: ID!, $where: TransactionWhereInput) {
    node(id: $id) {
      ... on Account {
        name
        user {
          name
        }
        householdCurrency {
          code
        }
      }
    }
    household {
      filteredTransactions: transactions(where: $where) {
        totalCount
      }
      ...transactionsListFragment @arguments(where: $where)
    }
  }
`

function RouteComponent() {
  const params = Route.useParams()
  const search = Route.useSearch()
  const queryRef = Route.useLoaderData()
  const data = usePreloadedQuery<AccountIdTransactionsQuery>(
    AccountIdTransactionsQuery,
    queryRef,
  )
  const { filters, onFiltersChange, isSearching, searchError } =
    useTransactionSearch({
      filters: search.filters,
      scope: params.accountId,
      prepare: (next, navigate) =>
        withPreparedQuery<AccountIdTransactionsQuery>(
          environment,
          AccountIdTransactionsQuery,
          accountTransactionSearchVariables(params.accountId, next),
          navigate,
        ),
    })

  useSubscribeToInvalidationState([params.householdId], () => {
    fetchQuery(
      environment,
      AccountIdTransactionsQuery,
      accountTransactionSearchVariables(params.accountId, search.filters),
      { fetchPolicy: 'network-only' },
    ).subscribe({})
  })

  const account = data.node
  return (
    <>
      <NetWorthChart accountId={params.accountId} />
      <Stack direction="vertical" gap={6}>
        <Heading level={2}>
          <Trans>Transactions</Trans>
        </Heading>
        <TransactionPowerSearch
          filters={filters}
          onChange={onFiltersChange}
          resultCount={data.household.filteredTransactions.totalCount}
          isPending={isSearching}
          error={searchError}
          fixedAccount={{
            id: params.accountId,
            label: account?.name
              ? `${account.name} · ${account.householdCurrency?.code} · ${account.user?.name}`
              : params.accountId,
          }}
        />
        <TransactionsList
          key={JSON.stringify([params.accountId, search.filters])}
          fragmentRef={data.household}
        />
      </Stack>
    </>
  )
}
