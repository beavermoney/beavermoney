import type { PowerSearchFilter } from '@astryxdesign/core/PowerSearch'
import { transactionSearchVariables } from './transaction-search'

export function merchantTransactionSearchWhere(
  merchantId: string,
  viewUserIds: readonly string[] | null,
  filters: ReadonlyArray<PowerSearchFilter> = [],
) {
  return {
    ...transactionSearchVariables(viewUserIds, filters).where,
    // Mandatory route scope stays outside editable search tokens.
    merchantID: merchantId,
  }
}
