import { expect, it } from 'vitest'
import { accountTransactionSearchVariables } from './account-transaction-search'

it('keeps the route account mandatory when editable filters are cleared or target another account', () => {
  const base = accountTransactionSearchVariables('123')
  expect(base).toEqual({
    id: '123',
    where: {
      or: [
        { hasTransactionEntriesWith: [{ accountID: '123' }] },
        {
          hasInvestmentLotsWith: [
            { hasInvestmentWith: [{ accountID: '123' }] },
          ],
        },
      ],
    },
  })
  const filtered = accountTransactionSearchVariables('123', [
    {
      field: 'account',
      operator: 'is',
      value: {
        type: 'entity_list',
        value: [{ id: '456', label: 'Other account' }],
      },
    },
  ])
  expect(filtered.where.or).toEqual(base.where.or)
  expect(filtered.where.and).toEqual([
    { hasTransactionEntriesWith: [{ accountIDIn: ['456'] }] },
  ])
})
