import { transactionFiltersSchema } from '@/lib/transaction-search'
import { presentedLocation } from '@/lib/presented-location'
import { handleHouseholdError } from '@/lib/auth'
import { LayoutContent } from '@astryxdesign/core/Layout'
import { GenericError } from '@/components/generic-error'
import { HouseholdContentLayout } from '@/components/layouts/household-content-layout'
import { Outlet, useRouterState, createFileRoute } from '@tanstack/react-router'
import * as z from 'zod'

const SearchSchema = z.object({
  filters: transactionFiltersSchema.optional(),
})

export const Route = createFileRoute(
  '/_user/household/$householdId/transactions',
)({
  component: RouteComponent,
  errorComponent: GenericError,
  onError: handleHouseholdError,
  validateSearch: SearchSchema,
})

function RouteComponent() {
  const isList = useRouterState({
    select: (state) =>
      presentedLocation(state)
        .pathname.replace(/\/$/, '')
        .endsWith('/transactions'),
  })
  if (isList)
    return (
      <LayoutContent padding={0} isScrollable={false}>
        <Outlet />
      </LayoutContent>
    )
  return (
    <HouseholdContentLayout>
      <Outlet />
    </HouseholdContentLayout>
  )
}
