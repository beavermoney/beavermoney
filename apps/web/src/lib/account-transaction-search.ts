import type { PowerSearchFilter } from '@astryxdesign/core/PowerSearch'
import { transactionSearchVariables } from '@/lib/transaction-search'

export function accountTransactionSearchVariables(
  accountId: string,
  filters: ReadonlyArray<PowerSearchFilter> = [],
) {
  return {
    id: accountId,
    where: {
      ...transactionSearchVariables(null, filters).where,
      // Route scope is mandatory, independent of editable URL filters. Include
      // investment-only activity, such as moving holdings between accounts.
      or: [
        { hasTransactionEntriesWith: [{ accountID: accountId }] },
        {
          hasInvestmentLotsWith: [
            { hasInvestmentWith: [{ accountID: accountId }] },
          ],
        },
      ],
    },
  }
}
