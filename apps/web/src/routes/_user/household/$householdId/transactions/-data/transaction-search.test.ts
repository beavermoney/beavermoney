import { expect, it } from 'vitest'
import {
  transactionFiltersSchema,
  transactionSearchWhere,
} from '@/lib/transaction-search'
import { transactionSearchVariables } from '@/lib/transaction-search'

it('searches related names and descriptions with case-insensitive server predicates', () => {
  expect(
    transactionSearchWhere([
      {
        field: 'search',
        operator: 'contains',
        value: { type: 'string', value: 'Coffee' },
      },
    ]),
  ).toEqual([
    {
      or: [
        { descriptionContainsFold: 'Coffee' },
        { hasMerchantWith: [{ nameContainsFold: 'Coffee' }] },
        { hasCategoryWith: [{ nameContainsFold: 'Coffee' }] },
        {
          hasTransactionEntriesWith: [
            { hasAccountWith: [{ nameContainsFold: 'Coffee' }] },
          ],
        },
      ],
    },
  ])
})

it('combines search tokens with member scope without replacing either', () => {
  const variables = transactionSearchVariables(
    ['member-1'],
    [
      {
        field: 'status',
        operator: 'is',
        value: { type: 'enum', value: 'pending' },
      },
      {
        field: 'reports',
        operator: 'is',
        value: { type: 'enum', value: 'included' },
      },
      {
        field: 'account',
        operator: 'is',
        value: { type: 'string', value: 'Checking' },
      },
    ],
  )
  expect(variables.where).toMatchObject({
    hasTransactionEntriesWith: [
      { hasAccountWith: [{ userIDIn: ['member-1'] }] },
    ],
    and: [
      { pending: true },
      { excludeFromReports: false },
      {
        hasTransactionEntriesWith: [
          { hasAccountWith: [{ nameEqualFold: 'Checking' }] },
        ],
      },
    ],
  })
  expect(transactionSearchVariables(null).where).not.toHaveProperty('and')
})

it('negates relationships as a whole and includes missing descriptions for negative matches', () => {
  expect(
    transactionSearchWhere([
      {
        field: 'merchant',
        operator: 'not_contains',
        value: { type: 'string', value: 'Amazon' },
      },
      {
        field: 'description',
        operator: 'not_contains',
        value: { type: 'string', value: 'refund' },
      },
    ]),
  ).toEqual([
    { not: { hasMerchantWith: [{ nameContainsFold: 'Amazon' }] } },
    {
      or: [
        { descriptionIsNil: true },
        { not: { descriptionContainsFold: 'refund' } },
      ],
    },
  ])
})

it('round-trips valid URL tokens and ignores malformed or unsupported filters', () => {
  const valid = {
    field: 'status',
    operator: 'is',
    value: { type: 'enum', value: 'posted' },
  }
  expect(
    transactionFiltersSchema.parse(JSON.parse(JSON.stringify([valid]))),
  ).toEqual([valid])
  expect(
    transactionFiltersSchema.parse([
      valid,
      {
        field: 'status',
        operator: 'is',
        value: { type: 'enum', value: 'unknown' },
      },
      null,
      {
        field: 'merchant',
        operator: 'contains',
        value: { type: 'string', value: '  ' },
      },
    ]),
  ).toEqual([valid])
  expect(transactionFiltersSchema.parse('invalid')).toEqual([])
})

it('queries every date for transaction search while retaining member and token filters', () => {
  expect(transactionSearchVariables(null)).toEqual({ where: {} })
  const result = transactionSearchVariables(
    ['member-1'],
    [
      {
        field: 'merchant',
        operator: 'contains',
        value: { type: 'string', value: 'Kazu' },
      },
    ],
  )
  expect(result.where).toEqual({
    and: [{ hasMerchantWith: [{ nameContainsFold: 'Kazu' }] }],
    hasTransactionEntriesWith: [
      { hasAccountWith: [{ userIDIn: ['member-1'] }] },
    ],
  })
})

it.each(['is', 'any_of'])(
  'uses selected entity IDs with %s so duplicate names remain distinct',
  (operator) => {
    expect(
      transactionSearchWhere([
        {
          field: 'account',
          operator,
          value: {
            type: 'entity_list',
            value: [
              { id: '123', label: 'Checking · CAD · Joey' },
              { id: '456', label: 'Checking · CAD · Partner' },
            ],
          },
        },
        {
          field: 'category',
          operator,
          value: {
            type: 'entity_list',
            value: [{ id: '789', label: 'Dining' }],
          },
        },
      ]),
    ).toEqual([
      { hasTransactionEntriesWith: [{ accountIDIn: ['123', '456'] }] },
      { categoryIDIn: ['789'] },
    ])
  },
)

it('excludes selected merchants while still including transactions without a merchant', () => {
  expect(
    transactionSearchWhere([
      {
        field: 'merchant',
        operator: 'none_of',
        value: { type: 'entity_list', value: [{ id: '123', label: 'Kazu' }] },
      },
    ]),
  ).toEqual([
    { or: [{ merchantIDIsNil: true }, { not: { merchantIDIn: ['123'] } }] },
  ])
})

it('rejects empty entity selections and invalid IDs from URL filters', () => {
  expect(
    transactionFiltersSchema.parse([
      {
        field: 'merchant',
        operator: 'any_of',
        value: { type: 'entity_list', value: [] },
      },
      {
        field: 'account',
        operator: 'any_of',
        value: {
          type: 'entity_list',
          value: [{ id: 'not-an-id', label: 'Checking' }],
        },
      },
    ]),
  ).toEqual([])
})
