import { TransactionDetailDialog } from './transaction-detail-dialog'
import groupStyles from '@/components/layouts/grouped-list.module.css'
import { formatLocalizedDate } from '@/lib/localized-date'
import { useLingui } from '@lingui/react/macro'
import { Trans } from '@lingui/react/macro'
import { t } from '@lingui/core/macro'
import { HistoryCollapsible } from '@/components/history-collapsible'
import { Card } from '@astryxdesign/core/Card'
import { TransactionDaySummary } from './transaction-day-summary'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { ReceiptText } from 'lucide-react'
import { useIsMobile } from '@/hooks/use-mobile'
import { Button } from '@astryxdesign/core/Button'
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useCallback, useRef, useState } from 'react'
import { graphql } from 'relay-runtime'

import { useNavigate, useSearch } from '@tanstack/react-router'
import { usePaginationSentinel } from '@/hooks/use-pagination-sentinel'
import { usePaginationFragment, useQueryLoader } from 'react-relay'
import { Fragment } from 'react/jsx-runtime'
import type { editTransactionDialogQuery } from './__generated__/editTransactionDialogQuery.graphql'
import type { transactionsListFragment$key } from './__generated__/transactionsListFragment.graphql'
import type { transactionsListRefetch } from './__generated__/transactionsListRefetch.graphql'
import { TransactionCard } from './transaction-card'

import { NodeType, useRegisterConnection } from '@/lib/relay'

import {
  isSameDay,
  parseISO,
  startOfDay,
  startOfToday,
  subDays,
} from 'date-fns'
import { EditTransactionDialogQuery } from './edit-transaction-dialog'

import { useHouseholdViewScope } from '@/hooks/use-household-view-scope'

const transactionsListFragment = graphql`
  fragment transactionsListFragment on Household
  @argumentDefinitions(
    count: { type: "Int", defaultValue: 20 }
    cursor: { type: "Cursor" }
    where: { type: "TransactionWhereInput" }
    orderBy: {
      type: "TransactionOrder"
      defaultValue: { field: DATETIME, direction: DESC }
    }
  )
  @refetchable(queryName: "transactionsListRefetch") {
    id
    transactions(
      first: $count
      after: $cursor
      where: $where
      orderBy: $orderBy
    ) @connection(key: "transactionsList_transactions") {
      __id
      edges {
        node {
          id
          datetime
          ...transactionDaySummaryFragment
          ...transactionCardFragment
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`

type TransactionsListProps = {
  fragmentRef: transactionsListFragment$key
}

export function TransactionsList({ fragmentRef }: TransactionsListProps) {
  const { t, i18n } = useLingui()
  const { data, loadNext, hasNext, isLoadingNext } = usePaginationFragment<
    transactionsListRefetch,
    transactionsListFragment$key
  >(transactionsListFragment, fragmentRef)

  const isMobile = useIsMobile()
  const editTransactionId = useSearch({
    from: '/_user/household/$householdId',
    select: (search) => search.edit_transaction_id,
  })
  const navigate = useNavigate()
  const { viewUserIds } = useHouseholdViewScope()
  const [editQueryRef, loadEditQuery, disposeEditQuery] =
    useQueryLoader<editTransactionDialogQuery>(EditTransactionDialogQuery)
  const loadedEditKeyRef = useRef<string | null>(null)
  const [retainedTransactionId, setRetainedTransactionId] = useState<
    string | null
  >(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const preloadTransaction = useCallback(
    (transactionId: string) => {
      const scopeKey = viewUserIds?.join(',') ?? 'all'
      const editKey = `${transactionId}:${scopeKey}`
      if (loadedEditKeyRef.current === editKey) return

      loadedEditKeyRef.current = editKey
      setRetainedTransactionId(transactionId)
      loadEditQuery(
        { transactionId, viewUserIds },
        { fetchPolicy: 'store-or-network' },
      )
    },
    [loadEditQuery, viewUserIds],
  )
  const finishClosingTransaction = useCallback(() => {
    if (editTransactionId) return
    loadedEditKeyRef.current = null
    setRetainedTransactionId(null)
    disposeEditQuery()
  }, [disposeEditQuery, editTransactionId])
  const loadMore = useCallback(() => {
    if (isLoadingNext || !hasNext) return
    loadNext(isMobile ? 20 : 50, {
      onComplete: (error) => {
        setLoadError(error ? t`Could not load more transactions.` : null)
      },
    })
  }, [t, loadNext, isMobile, isLoadingNext, hasNext])

  const connectionRef = useRegisterConnection(
    data.transactions.__id,
    NodeType.Transaction,
  )

  const ref = usePaginationSentinel({
    enabled: hasNext && !isLoadingNext && !loadError,
    onLoadMore: loadMore,
  })

  const transactions =
    data.transactions.edges?.flatMap((edge) =>
      edge?.node ? [edge.node] : [],
    ) ?? []
  const groups: { date: Date; transactions: typeof transactions }[] = []
  {
    for (const transaction of transactions) {
      const date = startOfDay(parseISO(transaction.datetime))
      const last = groups[groups.length - 1]
      if (last && isSameDay(last.date, date))
        last.transactions.push(transaction)
      else groups.push({ date, transactions: [transaction] })
    }
  }

  const list =
    transactions.length === 0 && !hasNext && !loadError ? (
      <EmptyState
        icon={<Icon icon={ReceiptText} />}
        title={t`No transactions found`}
        description={t`No transactions match your current filters. Try another date range or adjust your filters.`}
        headingLevel={2}
      />
    ) : (
      <ScrollableArea label={t`Scrollable content`}>
        <Stack direction="vertical" gap={4}>
          {groups.map((group, groupIndex) => (
            <Card
              key={group.date.toISOString()}
              padding={0}
              className="overflow-clip! border-0!"
            >
              <HistoryCollapsible
                historyId={`transactions:${group.date.toISOString()}`}
                defaultIsOpen
                className={groupStyles['account-sticky-group']}
                chevronPosition="start"
                trigger={
                  <Stack
                    direction="horizontal"
                    gap={3}
                    align="center"
                    justify="between"
                    width="100%"
                  >
                    <Text weight="semibold" textWrap="nowrap">
                      {formatDateHeader(group.date, i18n.locale)}
                    </Text>
                    <TransactionDaySummary
                      fragmentRef={group.transactions}
                      isPartial={hasNext && groupIndex === groups.length - 1}
                    />
                  </Stack>
                }
              >
                <Stack direction="vertical" gap={0}>
                  {group.transactions.map((transaction, index) => (
                    <Fragment key={transaction.id}>
                      {index > 0 && <Divider />}
                      <TransactionCard
                        fragmentRef={transaction}
                        onPreload={preloadTransaction}
                      />
                    </Fragment>
                  ))}
                </Stack>
              </HistoryCollapsible>
            </Card>
          ))}
          {loadError && (
            <Stack
              direction="horizontal"
              gap={2}
              align="center"
              justify="center"
              role="alert"
            >
              {loadError}
              <Button
                onClick={loadMore}
                label={t`Retry`}
                variant={'secondary'}

                isDisabled={isLoadingNext}
              >
                <Trans>Retry</Trans>
              </Button>
            </Stack>
          )}
          <div key={transactions.length} ref={ref}></div>
        </Stack>
      </ScrollableArea>
    )

  return (
    <section className="contents" ref={connectionRef}>
      <>
        {list}
        <TransactionDetailDialog
          transactionId={editTransactionId}
          viewUserIds={viewUserIds}
          retainedTransactionId={editTransactionId ?? retainedTransactionId}
          queryRef={editQueryRef}
          onClose={() => {
            navigate({
              to: '.',
              resetScroll: false,
              search: (previous) => ({
                ...previous,
                edit_transaction_id: null,
              }),
            })
          }}
          onCloseComplete={finishClosingTransaction}
        />
      </>
    </section>
  )
}

function formatDateHeader(date: Date, locale: string): string {
  const today = startOfToday()
  if (isSameDay(date, today)) return t`Today`
  if (isSameDay(date, subDays(today, 1))) return t`Yesterday`
  return formatLocalizedDate(date, 'MMMM d', locale)
}
