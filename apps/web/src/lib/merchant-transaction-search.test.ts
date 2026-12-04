import { expect, it } from 'vitest'
import { merchantTransactionSearchWhere } from './merchant-transaction-search'

it('loads all dates for the fixed merchant and preserves member scope', () => {
  expect(merchantTransactionSearchWhere('123', ['456'])).toEqual({
    merchantID: '123',
    hasTransactionEntriesWith: [{ hasAccountWith: [{ userIDIn: ['456'] }] }],
  })
})

it('cannot replace the fixed merchant with an editable merchant token', () => {
  expect(
    merchantTransactionSearchWhere('123', null, [
      {
        field: 'merchant',
        operator: 'is',
        value: { type: 'entity_list', value: [{ id: '999', label: 'Other' }] },
      },
    ]),
  ).toEqual({ merchantID: '123', and: [{ merchantIDIn: ['999'] }] })
})

it('allows report and description filters without losing merchant scope', () => {
  expect(
    merchantTransactionSearchWhere('123', null, [
      {
        field: 'reports',
        operator: 'is',
        value: { type: 'enum', value: 'excluded' },
      },
      {
        field: 'description',
        operator: 'contains',
        value: { type: 'string', value: 'coffee' },
      },
    ]),
  ).toEqual({
    merchantID: '123',
    and: [{ excludeFromReports: true }, { descriptionContainsFold: 'coffee' }],
  })
})
