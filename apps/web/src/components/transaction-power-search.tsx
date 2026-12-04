import { useMemo } from 'react'
import { useRelayEnvironment } from 'react-relay'
import { useHouseholdViewScope } from '@/hooks/use-household-view-scope'
import { useFinanceLabel } from '@/hooks/use-finance-label'
import { createTransactionSearchSources } from '@/lib/transaction-search-sources'
import { TransactionSearchSuggestion } from '@/components/transaction-search-suggestion'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  PowerSearch,
  type PowerSearchConfig,
  type PowerSearchFilter,
  type PowerSearchOperator,
} from '@astryxdesign/core/PowerSearch'
import { useLingui } from '@lingui/react/macro'
import type { SearchableItem } from '@astryxdesign/core/Typeahead'

const renderSuggestion = (item: SearchableItem) => (
  <TransactionSearchSuggestion item={item} />
)

export function TransactionPowerSearch({
  filters,
  onChange,
  resultCount,
  isPending,
  error,
  fixedAccount,
  fixedMerchant,
}: {
  filters: ReadonlyArray<PowerSearchFilter>
  onChange: (filters: ReadonlyArray<PowerSearchFilter>) => void
  resultCount: number
  isPending: boolean
  error: string | null
  fixedAccount?: { id: string; label: string }
  fixedMerchant?: { id: string; label: string }
}) {
  const { t } = useLingui()
  const isMobile = useIsMobile()
  const environment = useRelayEnvironment()
  const { viewUserIds } = useHouseholdViewScope()
  const financeLabel = useFinanceLabel()
  // Typeahead retains its current suggestions while this source identity is stable.
  const sources = useMemo(
    () =>
      createTransactionSearchSources(environment, viewUserIds, financeLabel),
    [environment, viewUserIds, financeLabel],
  )
  const textOperators: PowerSearchOperator[] = [
    { key: 'contains', label: t`contains`, value: { type: 'string' } },
    {
      key: 'not_contains',
      label: t`does not contain`,
      value: { type: 'string' },
    },
    { key: 'is', label: t`is`, value: { type: 'string' } },
  ]
  const config: PowerSearchConfig = {
    name: 'transactions',
    contentSearchFieldKey: 'search',
    fields: [
      ...[
        { key: 'search', label: t`Keyword` },
        { key: 'description', label: t`Description` },
      ].map((field) => ({
        ...field,
        defaultOperator: 'contains',
        operators: textOperators,
      })),
      ...(
        [
          { key: 'merchant', label: t`Merchant` },
          { key: 'account', label: t`Account` },
          { key: 'category', label: t`Category` },
        ] as const
      ).map((field) => ({
        ...field,
        defaultOperator: 'is',
        operators: [
          {
            key: 'is',
            label: t`is`,
            value: {
              type: 'entity_list' as const,
              searchSource: sources[field.key],
              renderItem: renderSuggestion,
            },
          },
          {
            key: 'any_of',
            label: t`is any of`,
            value: {
              type: 'entity_list' as const,
              searchSource: sources[field.key],
              renderItem: renderSuggestion,
            },
          },
          {
            key: 'none_of',
            label: t`is none of`,
            value: {
              type: 'entity_list' as const,
              searchSource: sources[field.key],
              renderItem: renderSuggestion,
            },
          },
          ...textOperators.filter((operator) => operator.key !== 'is'),
        ],
      })),
      {
        key: 'date',
        label: t`Date`,
        defaultOperator: 'between',
        operators: [
          {
            key: 'between',
            label: t`is between`,
            value: { type: 'date_range' },
          },
          { key: 'is', label: t`is`, value: { type: 'date_absolute' } },
          {
            key: 'before',
            label: t`is before`,
            value: { type: 'date_absolute' },
          },
          {
            key: 'after',
            label: t`is after`,
            value: { type: 'date_absolute' },
          },
        ],
      },
      {
        key: 'status',
        label: t`Status`,
        defaultOperator: 'is',
        operators: [
          {
            key: 'is',
            label: t`is`,
            value: {
              type: 'enum',
              values: [
                { value: 'pending', label: t`Pending` },
                { value: 'posted', label: t`Posted` },
              ],
            },
          },
        ],
      },
      {
        key: 'reports',
        label: t`Reports`,
        defaultOperator: 'is',
        operators: [
          {
            key: 'is',
            label: t`is`,
            value: {
              type: 'enum',
              values: [
                { value: 'included', label: t`Included` },
                { value: 'excluded', label: t`Excluded` },
              ],
            },
          },
        ],
      },
    ],
  }
  return (
    <PowerSearch
      config={config}
      presentation={isMobile ? 'bottom-sheet' : 'popover'}
      filters={
        fixedAccount || fixedMerchant
          ? [
              {
                field: fixedAccount ? 'account' : 'merchant',
                operator: 'is',
                value: {
                  type: 'entity_list',
                  value: [fixedAccount ?? fixedMerchant!],
                },
                isReadOnly: true,
              },
              ...filters,
            ]
          : filters
      }
      onChange={(next) => onChange(next.filter((filter) => !filter.isReadOnly))}
      timezoneID={Intl.DateTimeFormat().resolvedOptions().timeZone}
      label={t`Search transactions`}
      placeholder={t`Search transactions or add a filter…`}
      resultCount={isPending ? t`Searching…` : resultCount}
      status={error ? { type: 'error', message: error } : undefined}
    />
  )
}
