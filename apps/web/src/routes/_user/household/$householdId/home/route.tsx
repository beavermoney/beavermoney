import { handleHouseholdError } from '@/lib/auth'
import { GenericError } from '@/components/generic-error'
import { LayoutContent } from '@astryxdesign/core/Layout'
import { getDefaultDates } from '@/lib/date-range'
import {
  Outlet,
  createFileRoute,
  stripSearchParams,
} from '@tanstack/react-router'
import * as z from 'zod'

const defaults = getDefaultDates()
export const Route = createFileRoute('/_user/household/$householdId/home')({
  component: () => (
    <LayoutContent padding={0} isScrollable={false}>
      <Outlet />
    </LayoutContent>
  ),
  errorComponent: GenericError,
  onError: handleHouseholdError,
  validateSearch: z.object({
    start: z.string().optional().default(defaults.start),
    end: z.string().optional().default(defaults.end),
  }),
  search: { middlewares: [stripSearchParams(defaults)] },
})
