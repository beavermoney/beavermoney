import { useRef, useState } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useLingui } from '@lingui/react/macro'
import type { PowerSearchFilter } from '@astryxdesign/core/PowerSearch'
import { transactionFiltersSchema } from '@/lib/transaction-search'

type Filters = ReadonlyArray<PowerSearchFilter>
export function useTransactionSearch({
  filters: committedFilters,
  scope,
  prepare,
}: {
  filters: Filters | undefined
  scope: string
  prepare: (filters: Filters, navigate: () => Promise<void>) => Promise<void>
}) {
  const { t } = useLingui()
  const navigate = useNavigate()
  const router = useRouter()
  const searchSource = JSON.stringify([scope, committedFilters])
  const [draft, setDraft] = useState({
    source: searchSource,
    filters: committedFilters ?? [],
  })
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const searchRequest = useRef(0)
  if (draft.source !== searchSource)
    setDraft({ source: searchSource, filters: committedFilters ?? [] })

  const resetPendingSearch = () => {
    ++searchRequest.current
    setIsSearching(false)
    setSearchError(null)
    setDraft({ source: searchSource, filters: committedFilters ?? [] })
  }
  const onFiltersChange = async (next: Filters) => {
    const filters = transactionFiltersSchema.parse(next)
    const request = ++searchRequest.current
    const sourceLocation = router.state.location.href
    setDraft({ source: searchSource, filters })
    setIsSearching(true)
    setSearchError(null)
    // Coalesce the multiple edits emitted by a mobile sheet into its final draft.
    await Promise.resolve()
    if (request !== searchRequest.current) return
    try {
      await prepare(filters, async () => {
        if (request !== searchRequest.current) return
        if (router.state.location.href !== sourceLocation) {
          setDraft({ source: searchSource, filters: committedFilters ?? [] })
          return
        }
        await navigate({
          to: '.',
          resetScroll: false,
          search: (prev) => ({
            ...prev,
            filters: filters.length ? filters : undefined,
          }),
        })
      })
    } catch {
      if (request === searchRequest.current) {
        setDraft({ source: searchSource, filters: committedFilters ?? [] })
        setSearchError(t`Could not search transactions. Please try again.`)
      }
    } finally {
      if (request === searchRequest.current) setIsSearching(false)
    }
  }
  return {
    filters: draft.filters,
    onFiltersChange,
    isSearching,
    searchError,
    resetPendingSearch,
  }
}
