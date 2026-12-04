import { useLingui, Trans } from '@lingui/react/macro'
import { Layout, LayoutHeader, LayoutContent } from '@astryxdesign/core/Layout'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { useSearch } from '@tanstack/react-router'
import { useFragment, useRelayEnvironment } from 'react-relay'
import { graphql } from 'relay-runtime'
import groupStyles from '@/components/layouts/grouped-list.module.css'
import { TransactionPowerSearch } from '@/components/transaction-power-search'
import { useHouseholdViewScope } from '@/hooks/use-household-view-scope'
import { useTransactionSearch } from '@/hooks/use-transaction-search'
import { usePageScrollRestoration } from '@/hooks/use-page-scroll-restoration'
import { transactionSearchVariables } from '@/lib/transaction-search'
import { withPreparedQuery } from '@/lib/relay/with-prepared-query'
import type { transactionsQuery } from '../__generated__/transactionsQuery.graphql'
import transactionsQueryNode from '../__generated__/transactionsQuery.graphql'
import type { transactionsPanelFragment$key } from './__generated__/transactionsPanelFragment.graphql'
import { TransactionsList } from './transactions-list'

const transactionsPanelFragment = graphql`
  fragment transactionsPanelFragment on Household
  @refetchable(queryName: "transactionsPanelRefetchQuery")
  @argumentDefinitions(where: { type: "TransactionWhereInput" }) {
    filteredTransactions: transactions(where: $where) {
      totalCount
    }
    ...transactionsListFragment @arguments(where: $where)
  }
`

export function TransactionsPanel({
  fragmentRef,
}: {
  fragmentRef: transactionsPanelFragment$key
}) {
  const { t } = useLingui()
  const search = useSearch({
    from: '/_user/household/$householdId/transactions',
  })
  const { viewUserIds } = useHouseholdViewScope()
  const environment = useRelayEnvironment()
  const scrollRef = usePageScrollRestoration()
  const data = useFragment(transactionsPanelFragment, fragmentRef)
  const { filters, onFiltersChange, isSearching, searchError } =
    useTransactionSearch({
      filters: search.filters,
      scope: JSON.stringify(viewUserIds),
      prepare: (next, navigate) =>
        withPreparedQuery<transactionsQuery>(
          environment,
          transactionsQueryNode,
          transactionSearchVariables(viewUserIds ?? null, next),
          navigate,
        ),
    })
  return (
    <Layout
      height="fill"
      padding={6}
      header={
        <LayoutHeader label={t`Transaction filters`}>
          <Stack direction="vertical" gap={6}>
            <Heading level={1}>
              <Trans>Transactions</Trans>
            </Heading>
            <TransactionPowerSearch
              filters={filters}
              onChange={onFiltersChange}
              resultCount={data.filteredTransactions.totalCount}
              isPending={isSearching}
              error={searchError}
            />
          </Stack>
        </LayoutHeader>
      }
      content={
        <LayoutContent
          ref={scrollRef}
          data-scroll-restoration-id="page-content"
          className={groupStyles['sticky-list-scrollport']}
        >
          <TransactionsList
            key={JSON.stringify([viewUserIds, search.filters])}
            fragmentRef={data}
          />
        </LayoutContent>
      }
    />
  )
}
