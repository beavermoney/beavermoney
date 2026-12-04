import { transactionFiltersSchema } from '@/lib/transaction-search'
import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { MerchantDetail } from './-components/merchant-detail'
import { loadMerchantDetail } from './-components/merchant-detail-data'

export const Route = createFileRoute(
  '/_user/household/$householdId/merchants/$merchantId',
)({
  component: RouteComponent,
  validateSearch: z.object({ filters: transactionFiltersSchema.optional() }),
  loaderDeps: ({ search }) => ({
    start: search.start,
    end: search.end,
    filters: search.filters,
  }),
  loader: ({ params, deps }) =>
    loadMerchantDetail(
      params.householdId,
      params.merchantId,
      deps.start,
      deps.end,
      deps.filters,
    ),
})
function RouteComponent() {
  const params = Route.useParams()
  const search = Route.useSearch()
  return (
    <MerchantDetail {...params} {...search} queryRef={Route.useLoaderData()} />
  )
}
