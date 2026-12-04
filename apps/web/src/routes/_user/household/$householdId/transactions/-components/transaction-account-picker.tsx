import { AccountAvatar } from '@/components/account-avatar'
import { useFinanceLabel } from '@/hooks/use-finance-label'
import { useLingui } from '@lingui/react/macro'
import { SearchSelect } from '@/components/search-select'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { useCurrency } from '@/hooks/use-currency'
import { graphql } from 'react-relay'
import { readInlineData } from 'relay-runtime'
import type { transactionAccountPickerFragment$key } from './__generated__/transactionAccountPickerFragment.graphql'

const accountFragment = graphql`
  fragment transactionAccountPickerFragment on Account @inline {
    name
    icon
    balance
    user {
      name
      isSynthetic
    }
    householdCurrency {
      code
    }
    latestTransaction {
      datetime
    }
  }
`

type Account = transactionAccountPickerFragment$key & {
  id: string
  type: string
}

type TransactionAccountPickerProps = {
  showBalance?: boolean
  showCashAvailable?: boolean
  inline?: boolean
  accounts: ReadonlyArray<Account>
  name: string
  label: string
  value: string
  onValueChange: (value: string) => void
  onBlur: () => void
  invalid: boolean
  expanded?: boolean
  onExpand?: () => void
  disabled?: boolean
  preferredTypes?: ReadonlyArray<string>
}

export function TransactionAccountPicker({
  showBalance = false,
  showCashAvailable = false,
  accounts,
  inline = false,
  name,
  label,
  value,
  onValueChange,
  onBlur,
  invalid,
  disabled = false,
  preferredTypes,
}: TransactionAccountPickerProps) {
  const financeLabel = useFinanceLabel()
  const { t } = useLingui()
  const { formatCurrencyWithPrivacyMode } = useCurrency()
  const selected = accounts.find((account) => account.id === value)
  const ordered = [...accounts].sort((a, b) => {
    const preference =
      Number(!preferredTypes?.includes(a.type)) -
      Number(!preferredTypes?.includes(b.type))
    return (
      preference ||
      (accountData(b).latestTransaction?.datetime ?? '').localeCompare(
        accountData(a).latestTransaction?.datetime ?? '',
      )
    )
  })
  return (
    <SearchSelect
      inline={inline}
      confirmSelection
      hideChipLabel
      chipDescriptionLayout={showCashAvailable ? 'inline' : 'stacked'}
      getChipDescription={
        showBalance || showCashAvailable
          ? (account) => {
              const data = accountData(account)
              if (data.balance == null) return undefined
              const balance = formatCurrencyWithPrivacyMode({
                value: data.balance,
                currencyCode: data.householdCurrency.code,
              })
              const code = data.householdCurrency.code
              return showCashAvailable ? `${balance} ${code}` : balance
            }
          : undefined
      }
      renderChipIcon={(account) => {
        const data = accountData(account)
        return (
          <AccountAvatar
            account={{
              name: data.name,
              icon: data.icon,
              user: {
                name: data.user.name,
                isSynthetic: data.user.isSynthetic,
              },
            }}
            size="small"
          />
        )
      }}
      items={ordered}
      getGroupLabel={(account) => financeLabel(account.type)}
      value={selected ?? null}
      label={label}
      id={name}
      name={name}
      placeholder={t`Search accounts`}
      getLabel={(account) => accountData(account).name}
      getSearchText={(account) =>
        `${financeLabel(account.type)} ${accountData(account).householdCurrency.code}`
      }
      isDisabled={disabled}
      disabledMessage={t`Select a source account first`}
      invalid={invalid}
      onBlur={onBlur}
      onChange={(account) => onValueChange(account?.id ?? '')}
      emptyText={t`No matching accounts.`}
      renderOption={(account) => {
        const data = accountData(account)
        return (
          <HStack gap={2} vAlign="center">
            <AccountAvatar
              account={{
                name: data.name,
                icon: data.icon,
                user: {
                  name: data.user.name,
                  isSynthetic: data.user.isSynthetic,
                },
              }}
            />
            <VStack gap={0.5}>
              <Text maxLines={2}>{data.name}</Text>
              <Text type="supporting" color="secondary">
                {financeLabel(account.type)} ·{' '}
                {formatCurrencyWithPrivacyMode({
                  value: data.balance,
                  currencyCode: data.householdCurrency.code,
                  liability: account.type === 'liability',
                })}{' '}
                {data.householdCurrency.code}
              </Text>
            </VStack>
          </HStack>
        )
      }}
    />
  )
}
function accountData(account: Account) {
  return readInlineData<transactionAccountPickerFragment$key>(
    accountFragment,
    account,
  )
}
