import type { PowerSearchFilter } from '@astryxdesign/core/PowerSearch'
import * as z from 'zod'
import { addDays, startOfDay } from 'date-fns'
import type { transactionsQuery } from '@/routes/_user/household/$householdId/transactions/__generated__/transactionsQuery.graphql'

const textFilter = z.object({
  field: z.enum(['search', 'description', 'merchant', 'account', 'category']),
  operator: z.enum(['contains', 'not_contains', 'is']),
  value: z.object({
    type: z.literal('string'),
    value: z.string().trim().min(1).max(500),
  }),
})
const entityFilter = z.object({
  field: z.enum(['merchant', 'account', 'category']),
  operator: z.enum(['is', 'any_of', 'none_of']),
  value: z.object({
    type: z.literal('entity_list'),
    value: z
      .array(
        z.object({ id: z.string().regex(/^\d+$/), label: z.string().max(500) }),
      )
      .min(1)
      .max(100),
  }),
})

const statusFilter = z.object({
  field: z.literal('status'),
  operator: z.literal('is'),
  value: z.object({
    type: z.literal('enum'),
    value: z.enum(['pending', 'posted']),
  }),
})
const reportsFilter = z.object({
  field: z.literal('reports'),
  operator: z.literal('is'),
  value: z.object({
    type: z.literal('enum'),
    value: z.enum(['included', 'excluded']),
  }),
})

const unixSeconds = z.number().int().min(-62135596800).max(253402214400)
const datePart = z.object({ type: z.literal('ABSOLUTE'), unixSeconds })
const dateRangeFilter = z.object({
  field: z.literal('date'),
  operator: z.literal('between'),
  value: z.object({
    type: z.literal('date_range'),
    value: z
      .object({ start: datePart, end: datePart })
      .refine(({ start, end }) => start.unixSeconds <= end.unixSeconds),
  }),
})
const dateFilter = z.object({
  field: z.literal('date'),
  operator: z.enum(['is', 'before', 'after']),
  value: z.object({ type: z.literal('date_absolute'), unixSeconds }),
})

// Validate each URL token independently so one malformed token cannot break the page.
export const transactionFiltersSchema = z
  .array(
    z
      .union([
        textFilter,
        entityFilter,
        statusFilter,
        reportsFilter,
        dateRangeFilter,
        dateFilter,
      ])
      .nullable()
      .catch(null),
  )
  .max(30)
  .catch([])
  .transform((filters) => filters.filter((filter) => filter !== null))

type TransactionWhere = NonNullable<transactionsQuery['variables']['where']>

export function transactionSearchWhere(
  filters: ReadonlyArray<PowerSearchFilter>,
): TransactionWhere[] {
  return transactionFiltersSchema
    .parse(filters)
    .map((filter): TransactionWhere => {
      if (filter.field === 'date') {
        // Astryx stores calendar selections at local midnight. Use calendar
        // arithmetic for the exclusive end, including daylight-saving days.
        if (filter.value.type === 'date_range') {
          return {
            datetimeGTE: startOfDay(
              new Date(filter.value.value.start.unixSeconds * 1000),
            ).toISOString(),
            datetimeLT: addDays(
              startOfDay(new Date(filter.value.value.end.unixSeconds * 1000)),
              1,
            ).toISOString(),
          }
        }
        const day = startOfDay(new Date(filter.value.unixSeconds * 1000))
        if (filter.operator === 'before')
          return { datetimeLT: day.toISOString() }
        if (filter.operator === 'after')
          return { datetimeGTE: addDays(day, 1).toISOString() }
        return {
          datetimeGTE: day.toISOString(),
          datetimeLT: addDays(day, 1).toISOString(),
        }
      }
      if (filter.field === 'status')
        return { pending: filter.value.value === 'pending' }
      if (filter.field === 'reports')
        return { excludeFromReports: filter.value.value === 'excluded' }

      if (filter.value.type === 'entity_list') {
        const ids = filter.value.value.map((entity) => entity.id)
        const predicate: TransactionWhere =
          filter.field === 'account'
            ? { hasTransactionEntriesWith: [{ accountIDIn: ids }] }
            : filter.field === 'merchant'
              ? { merchantIDIn: ids }
              : { categoryIDIn: ids }
        if (filter.operator === 'none_of') {
          // Missing merchants also match "is none of".
          return filter.field === 'merchant'
            ? { or: [{ merchantIDIsNil: true }, { not: predicate }] }
            : { not: predicate }
        }
        return predicate
      }

      const value = filter.value.value
      const name =
        filter.operator === 'is'
          ? { nameEqualFold: value }
          : { nameContainsFold: value }
      const description =
        filter.operator === 'is'
          ? { descriptionEqualFold: value }
          : { descriptionContainsFold: value }
      const merchant = { hasMerchantWith: [name] }
      const category = { hasCategoryWith: [name] }
      const account = {
        hasTransactionEntriesWith: [{ hasAccountWith: [name] }],
      }
      const predicates = {
        description,
        merchant,
        category,
        account,
        search: { or: [description, merchant, category, account] },
      }
      const predicate = predicates[filter.field]
      // Negate the entire relationship predicate, including transactions with no merchant.
      // Nullable descriptions need an explicit branch because SQL NOT NULL stays NULL.
      return filter.operator === 'not_contains'
        ? filter.field === 'description'
          ? { or: [{ descriptionIsNil: true }, { not: predicate }] }
          : filter.field === 'search'
            ? {
                and: [
                  { or: [{ descriptionIsNil: true }, { not: description }] },
                  { not: merchant },
                  { not: category },
                  { not: account },
                ],
              }
            : { not: predicate }
        : predicate
    })
}

export function transactionSearchVariables(
  viewUserIds: ReadonlyArray<string> | null,
  filters: ReadonlyArray<PowerSearchFilter> = [],
): transactionsQuery['variables'] {
  return {
    where: {
      ...(filters.length > 0 && { and: transactionSearchWhere(filters) }),
      ...(viewUserIds !== null && {
        hasTransactionEntriesWith: [
          { hasAccountWith: [{ userIDIn: viewUserIds }] },
        ],
      }),
    },
  }
}
