import type { SearchableItem } from '@astryxdesign/core/Typeahead'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { AccountAvatar } from '@/components/account-avatar'
import { MerchantAvatar } from '@/components/merchant-avatar'
import { CategoryIcon } from '@/components/category-icon'
import { useCurrency } from '@/hooks/use-currency'
import { useFinanceLabel } from '@/hooks/use-finance-label'
import type { TransactionSearchDetails } from '@/lib/transaction-search-sources'

// Astryx's renderer accepts the base item type; these sources attach typed
// display details separately from the ID and label persisted in URL filters.
export function TransactionSearchSuggestion({
  item,
}: {
  item: SearchableItem
}) {
  const details = item.auxiliaryData as TransactionSearchDetails | undefined
  const { formatCurrencyWithPrivacyMode } = useCurrency()
  const financeLabel = useFinanceLabel()
  if (!details) return <Text maxLines={2}>{item.label}</Text>

  return (
    <HStack gap={2} vAlign="center" className="min-w-0">
      {details.kind === 'account' ? (
        <AccountAvatar account={details} tooltip={false} />
      ) : details.kind === 'merchant' ? (
        <MerchantAvatar merchant={details} />
      ) : (
        <CategoryIcon type={details.type} icon={details.icon} />
      )}
      <VStack gap={0.5} className="min-w-0">
        <Text maxLines={2}>{details.name}</Text>
        {details.kind === 'account' && (
          <>
            <Text type="supporting" color="secondary" maxLines={2}>
              {details.user.name} · {financeLabel(details.type)}
            </Text>
            <Text type="supporting" color="secondary">
              {formatCurrencyWithPrivacyMode({
                value: details.balance,
                currencyCode: details.householdCurrency.code,
                liability: details.type === 'liability',
              })}{' '}
              {details.householdCurrency.code}
            </Text>
          </>
        )}
        {details.kind === 'category' && (
          <Text type="supporting" color="secondary">
            {financeLabel(details.type)}
          </Text>
        )}
      </VStack>
    </HStack>
  )
}
