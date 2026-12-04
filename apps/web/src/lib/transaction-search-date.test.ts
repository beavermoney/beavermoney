import { expect, it } from 'vitest'
import {
  transactionFiltersSchema,
  transactionSearchWhere,
} from './transaction-search'

const seconds = (date: Date) => date.getTime() / 1000

it('includes both selected calendar days using an exclusive next-day boundary', () => {
  const start = new Date(2026, 2, 7)
  const end = new Date(2026, 2, 8)
  expect(
    transactionSearchWhere([
      {
        field: 'date',
        operator: 'between',
        value: {
          type: 'date_range',
          value: {
            start: { type: 'ABSOLUTE', unixSeconds: seconds(start) },
            end: { type: 'ABSOLUTE', unixSeconds: seconds(end) },
          },
        },
      },
    ]),
  ).toEqual([
    {
      datetimeGTE: start.toISOString(),
      datetimeLT: new Date(2026, 2, 9).toISOString(),
    },
  ])
})

it('uses whole calendar days for on, before, and after, including DST boundaries', () => {
  const day = new Date(2026, 2, 8)
  const nextDay = new Date(2026, 2, 9)
  const filters = ['is', 'before', 'after'].map((operator) => ({
    field: 'date',
    operator,
    value: { type: 'date_absolute' as const, unixSeconds: seconds(day) },
  }))
  expect(transactionSearchWhere(filters)).toEqual([
    { datetimeGTE: day.toISOString(), datetimeLT: nextDay.toISOString() },
    { datetimeLT: day.toISOString() },
    { datetimeGTE: nextDay.toISOString() },
  ])
  expect(
    transactionFiltersSchema.parse(JSON.parse(JSON.stringify(filters))),
  ).toEqual(filters)
})

it('ignores reversed, unsupported, or out-of-range dates from URL filters', () => {
  expect(
    transactionFiltersSchema.parse([
      {
        field: 'date',
        operator: 'is',
        value: { type: 'date_absolute', unixSeconds: 1e20 },
      },
      {
        field: 'date',
        operator: 'before',
        value: { type: 'date_absolute', unixSeconds: NaN },
      },
      {
        field: 'date',
        operator: 'between',
        value: {
          type: 'date_range',
          value: {
            start: { type: 'ABSOLUTE', unixSeconds: 200 },
            end: { type: 'ABSOLUTE', unixSeconds: 100 },
          },
        },
      },
      {
        field: 'date',
        operator: 'between',
        value: {
          type: 'date_range',
          value: {
            start: { type: 'NOW' },
            end: { type: 'NOW' },
          },
        },
      },
    ]),
  ).toEqual([])
})
