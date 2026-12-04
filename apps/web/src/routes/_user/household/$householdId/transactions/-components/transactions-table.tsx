import { MerchantCategoryAvatar } from '@/components/merchant-category-avatar'
import { AccountAvatar } from '@/components/account-avatar'
import { PendingTransactionIcon } from '@/components/pending-transaction-icon'
import { ExcludedFromReportsIcon } from '@/components/excluded-from-reports-icon'
import { useLingui } from '@lingui/react/macro'
import { useDateFormatter } from '@/hooks/use-date-formatter'
import { Trans } from '@lingui/react/macro'
import { plural } from '@lingui/core/macro'
import { CategoryIcon } from '@/components/category-icon'
import { Avatar } from '@astryxdesign/core/Avatar'
import { Button } from '@astryxdesign/core/Button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
} from '@astryxdesign/core/DropdownMenu'
import { Icon as AstryxIcon } from '@astryxdesign/core/Icon'
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea'
import { Stack } from '@astryxdesign/core/Stack'
import { proportional, Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { Link } from '@tanstack/react-router'
import { ArrowDownIcon, ArrowUpIcon, Columns3Icon } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { usePaginationSentinel } from '@/hooks/use-pagination-sentinel'
import { usePageScrollRestoration } from '@/hooks/use-page-scroll-restoration'
import { graphql, useFragment } from 'react-relay'

import { isToday, isYesterday } from 'date-fns'

import { useCurrency } from '@/hooks/use-currency'
import { useHousehold } from '@/hooks/use-household'
import { usePrivacyMode } from '@/hooks/use-privacy-mode'

import type {
  transactionsTableFragment$data,
  transactionsTableFragment$key,
} from './__generated__/transactionsTableFragment.graphql'

const fragment = graphql`
  fragment transactionsTableFragment on Transaction @relay(plural: true) {
    id
    datetime
    description
    merchant {
      id
      name
      icon
    }
    excludeFromReports
    pending
    category {
      icon
      type
      name
    }
    user {
      name
      isSynthetic
    }
    transactionEntries {
      id
      amount
      account {
        icon
        name
        user {
          name
          isSynthetic
        }
        householdCurrency {
          code
        }
      }
    }
    investmentLots {
      id
      amount
      price
      investment {
        symbol
        account {
          icon
          name
          user {
            name
            isSynthetic
          }
        }
        householdCurrency {
          code
        }
      }
    }
  }
`

type Transaction = transactionsTableFragment$data[number]
type Props = {
  fragmentRef: transactionsTableFragment$key
  direction: 'ASC' | 'DESC'
  onToggleSort: () => void
  isSorting: boolean
  hasNext: boolean
  isLoadingNext: boolean
  loadError: string | null
  onLoadMore: () => void
  onOpenTransaction: (transactionId: string) => void
  onPreloadTransaction: (transactionId: string) => void
}

export function TransactionsTable({
  fragmentRef,
  direction,
  onToggleSort,
  isSorting,
  hasNext,
  isLoadingNext,
  onLoadMore,
  loadError,
  onOpenTransaction,
  onPreloadTransaction,
}: Props) {
  const format = useDateFormatter()
  const { t } = useLingui()
  type ColumnId = keyof typeof LABELS
  const LABELS = {
    date: t`Date`,
    description: t`Transaction`,
    movement: t`Account / Movement`,
    amount: t`Amount`,
    owner: t`Member`,
  } as const

  const transactions = useFragment(fragment, fragmentRef)
  const { formatCurrencyWithPrivacyMode } = useCurrency()
  const { isPrivacyModeEnabled } = usePrivacyMode()
  const { household } = useHousehold()
  const [columnVisibility, setColumnVisibility] = useState<
    Partial<Record<ColumnId, boolean>>
  >({})
  const [scrollContainer, setScrollContainer] = useState<HTMLDivElement | null>(
    null,
  )
  const restoreScroll = usePageScrollRestoration('transaction-table')
  const scrollRef = useCallback(
    (node: HTMLDivElement | null) => {
      setScrollContainer(node)
      return restoreScroll(node)
    },
    [restoreScroll],
  )
  const loadMoreRef = usePaginationSentinel({
    root: scrollContainer,
    rootMargin: '0px 0px 160px 0px',
    enabled:
      !!scrollContainer &&
      hasNext &&
      !isLoadingNext &&
      !isSorting &&
      !loadError,
    onLoadMore,
  })
  const quantityFormatter = new Intl.NumberFormat(household.locale, {
    maximumFractionDigits: 8,
    signDisplay: 'exceptZero',
  })
  const columns: {
    id: ColumnId
    header: ReactNode
    enableHiding?: boolean
    cell: (transaction: Transaction) => ReactNode
  }[] = [
    {
      id: 'date',
      enableHiding: false,
      header: (
        <Button
          type="button"
          variant="ghost"
          label={
            direction === 'DESC'
              ? t`Date, newest first. Sort oldest first`
              : t`Date, oldest first. Sort newest first`
          }
          onClick={() => {
            scrollContainer?.scrollTo({ top: 0 })
            onToggleSort()
          }}
          isDisabled={isSorting || isLoadingNext}
          endContent={
            direction === 'DESC' ? (
              <AstryxIcon icon={ArrowDownIcon} />
            ) : (
              <AstryxIcon icon={ArrowUpIcon} />
            )
          }
        >
          <Trans>Date</Trans>
        </Button>
      ),
      cell: (transaction) => (
        <time dateTime={transaction.datetime}>
          {isToday(new Date(transaction.datetime))
            ? t`Today`
            : isYesterday(new Date(transaction.datetime))
              ? t`Yesterday`
              : format(new Date(transaction.datetime), 'MMM d, yyyy')}
        </time>
      ),
    },
    {
      id: 'description',
      enableHiding: false,
      header: t`Transaction`,
      cell: (transaction) => {
        const { category } = transaction
        return (
          <Stack direction="horizontal" gap={2} align="center">
            {transaction.merchant ? (
              <MerchantCategoryAvatar
                merchant={transaction.merchant}
                category={category}
              />
            ) : (
              <CategoryIcon type={category.type} icon={category.icon} />
            )}
            <Stack direction="vertical" gap={0.5} className="min-w-0">
              <Stack direction="horizontal" gap={2} align="center">
                <Link
                  to="."
                  resetScroll={false}
                  search={(search) => ({
                    ...search,
                    edit_transaction_id: transaction.id,
                  })}
                  onFocus={() => onPreloadTransaction(transaction.id)}
                  onClick={() => onPreloadTransaction(transaction.id)}

                  title={category.name}
                >
                  {category.name}
                </Link>
                {transaction.merchant && (
                  <Text color="secondary" maxLines={1}>
                    {transaction.merchant.name}
                  </Text>
                )}
              </Stack>
              {transaction.description && (
                <span title={transaction.description}>
                  {transaction.description}
                </span>
              )}
            </Stack>
          </Stack>
        )
      },
    },
    {
      id: 'movement',
      header: t`Account / Movement`,
      cell: (transaction) => (
        <Stack direction="vertical" gap={1}>
          {transaction.transactionEntries?.map((entry) => (
            <AccountMovement key={entry.id} account={entry.account} />
          ))}
          {transaction.investmentLots?.map((lot) => (
            <AccountMovement
              key={lot.id}
              account={lot.investment.account}
              symbol={lot.investment.symbol}
            />
          ))}
        </Stack>
      ),
    },
    {
      id: 'amount',
      header: t`Amount`,
      enableHiding: false,
      cell: (transaction) => (
        <Stack direction="horizontal" gap={1} vAlign="start">
          {transaction.pending && <PendingTransactionIcon />}
          {transaction.excludeFromReports && <ExcludedFromReportsIcon />}
          <Stack direction="vertical" gap={1}>
            {transaction.transactionEntries?.map((entry) => (
              <span key={entry.id}>
                {formatCurrencyWithPrivacyMode({
                  value: entry.amount,
                  currencyCode: entry.account.householdCurrency.code,
                })}{' '}
                <Text type="supporting">
                  {entry.account.householdCurrency.code}
                </Text>
              </span>
            ))}
            {transaction.investmentLots?.map((lot) => (
              <span key={lot.id}>
                {isPrivacyModeEnabled
                  ? '•••••••'
                  : quantityFormatter.format(Number(lot.amount))}{' '}
                <Text type="supporting">{lot.investment.symbol} @ </Text>
                {formatCurrencyWithPrivacyMode({
                  value: lot.price,
                  currencyCode: lot.investment.householdCurrency.code,
                })}{' '}
                <Text type="supporting">
                  {lot.investment.householdCurrency.code}
                </Text>
              </span>
            ))}
          </Stack>
        </Stack>
      ),
    },
    {
      id: 'owner',
      header: t`Member`,
      cell: (transaction) => (
        <Stack
          direction="horizontal"
          gap={1.5}
          align="center"

          aria-label={transaction.user.name}
        >
          <Avatar
            name={String(transaction.user.name.slice(0, 2).toUpperCase())}
          />
          <span>{transaction.user.name}</span>
        </Stack>
      ),
    },
  ]
  const visibleColumns = columns.filter(
    (column) => columnVisibility[column.id] !== false,
  )

  return (
    <Stack
      direction="vertical"
      gap={2}
      as="section"
      aria-label={t`Transactions`}
      aria-busy={isSorting || isLoadingNext}
    >
      <Stack direction="horizontal" gap={2} align="center" justify="between">
        <Text
          as="p"
          display="block"
          color="secondary"

          role="status"
        >
          {isSorting
            ? t`Sorting transactions…`
            : hasNext
              ? t({
                  message: plural(transactions.length, {
                    one: '# transaction loaded',
                    other: '# transactions loaded',
                  }),
                })
              : t({
                  message: plural(transactions.length, {
                    one: '# transaction',
                    other: '# transactions',
                  }),
                })}
        </Text>
        <DropdownMenu
          alignment={'end'}
          renderTrigger={(triggerProps) => (
            <Button
              {...triggerProps}
              type="button"
              label={t`Columns`}
              variant={'secondary'}

              icon={<AstryxIcon icon={Columns3Icon} />}
            />
          )}
        >
          <DropdownMenuGroup>
            {columns
              .filter((column) => column.enableHiding !== false)
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  value={columnVisibility[column.id] !== false}
                  onChange={(checked) =>
                    setColumnVisibility((previous) => ({
                      ...previous,
                      [column.id]: checked,
                    }))
                  }
                  label={<>{LABELS[column.id]}</>}
                ></DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuGroup>
        </DropdownMenu>
      </Stack>
      <ScrollableArea
        label={t`Scrollable content`}
        ref={scrollRef}
        data-scroll-restoration-id="transaction-table"
        axis="block"
      >
        <Table
          aria-label={t`Transactions`}
          data={[...transactions]}
          idKey="id"
          hasHover
          emptyState="No transactions in this date range."
          textOverflow="wrap"
          columns={visibleColumns.map((column) => ({
            key: column.id,
            header: column.header,
            width: proportional(
              column.id === 'description' || column.id === 'movement' ? 2 : 1,
              {
                minWidth:
                  column.id === 'description' || column.id === 'movement'
                    ? 200
                    : 120,
              },
            ),
            renderCell: column.cell,
          }))}
          plugins={{
            navigation: {
              transformBodyRow: (props, transaction) => ({
                ...props,
                htmlProps: {
                  ...props.htmlProps,
                  tabIndex: 0,
                  onKeyDown: (event) => {
                    if (event.target !== event.currentTarget || isSorting)
                      return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onOpenTransaction(transaction.id)
                    }
                  },
                  onPointerEnter: () => onPreloadTransaction(transaction.id),
                  onClick: (event) => {
                    if (
                      (event.target instanceof Element &&
                        event.target.closest('a,button,input')) ||
                      window.getSelection()?.toString() ||
                      isSorting
                    )
                      return
                    onOpenTransaction(transaction.id)
                  },
                },
              }),
            },
          }}
        />
        {hasNext && (
          <div key={transactions.length} ref={loadMoreRef} role="status">
            {loadError ? (
              <Stack direction="horizontal" gap={2} align="center" role="alert">
                {loadError}
                <Button
                  onClick={onLoadMore}
                  label={t`Retry`}
                  variant={'secondary'}

                  isDisabled={isLoadingNext}
                >
                  <Trans>Retry</Trans>
                </Button>
              </Stack>
            ) : isLoadingNext ? (
              t`Loading more transactions…`
            ) : null}
          </div>
        )}
      </ScrollableArea>
    </Stack>
  )
}

function AccountMovement({
  account,
  symbol,
}: {
  account: {
    name: string
    icon?: string | null
    user: { name: string; isSynthetic?: boolean }
  }
  symbol?: string
}) {
  return (
    <Stack
      direction="horizontal"
      gap={2}
      align="center"

      aria-label={`${account.name}${symbol ? ` · ${symbol}` : ''}`}
    >
      <AccountAvatar
        account={{
          ...account,
          user: { ...account.user, isSynthetic: account.user.isSynthetic },
        }}
        size="small"
      />
      <span>
        {account.name}
        {symbol && <Text type="supporting"> · {symbol}</Text>}
      </span>
    </Stack>
  )
}
