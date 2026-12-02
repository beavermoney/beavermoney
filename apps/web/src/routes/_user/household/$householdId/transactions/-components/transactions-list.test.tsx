// @vitest-environment jsdom
import '@/test/browser-setup'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { activateLocale } from '@/lib/i18n'
import { TransactionsList } from './transactions-list'
import type { transactionsListFragment$key } from './__generated__/transactionsListFragment.graphql'

const relay = vi.hoisted(() => ({
  loadNext: vi.fn(),
  renderEdit: vi.fn(),
  loadMore: () => {},
  refetch: vi.fn(),
  loadEditQuery: vi.fn(),
  disposeEditQuery: vi.fn(),
  invalidate: () => {},
  queryRef: null as null | { variables: { transactionId: string } },
}))
const router = vi.hoisted(() => ({
  navigate: vi.fn(),
  historyKey: 0,
  search: { edit_transaction_id: null as string | null },
  searchFrom: undefined as string | undefined,
}))
const viewScope = vi.hoisted(() => ({
  viewUserIds: null as string[] | null,
}))
vi.mock('react-relay', () => ({
  useLazyLoadQuery: () => ({}),
  usePaginationFragment: () => ({
    data: {
      id: 'household',
      transactions: {
        __id: 'connection',
        edges: [{ node: { id: 'one', datetime: '2020-01-15T12:00:00' } }],
      },
    },
    loadNext: relay.loadNext,
    hasNext: true,
    isLoadingNext: false,
  }),
  useQueryLoader: () => [
    relay.queryRef,
    relay.loadEditQuery,
    relay.disposeEditQuery,
  ],
}))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => router.navigate,
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({
      location: {
        href: '/transactions',
        state: { __TSR_key: String(router.historyKey) },
      },
    }),
  useSearch: (options?: {
    from?: string
    select?: (search: typeof router.search) => unknown
  }) => {
    router.searchFrom = options?.from
    return options?.select ? options.select(router.search) : router.search
  },
}))
vi.mock('relay-runtime', () => ({ graphql: () => ({}) }))
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }))
vi.mock('@/hooks/use-household-view-scope', () => ({
  useHouseholdViewScope: () => ({ ...viewScope }),
}))
vi.mock('@/lib/relay', () => ({
  NodeType: { Transaction: 'Transaction' },
  useRegisterConnection: () => {},
}))
vi.mock('@/hooks/use-pagination-sentinel', () => ({
  usePaginationSentinel: ({ onLoadMore }: { onLoadMore: () => void }) => {
    relay.loadMore = onLoadMore
    return () => {}
  },
}))
vi.mock('./transaction-day-summary', () => ({
  TransactionDaySummary: () => <span>Daily total</span>,
}))
vi.mock('./transaction-card', () => ({
  TransactionCard: () => <button>Open transaction</button>,
}))
vi.mock('./edit-transaction-dialog', () => ({
  LazyEditTransactionDialog: (props: {
    transactionId: string
    viewUserIds: readonly string[] | null
  }) => {
    relay.renderEdit({
      transactionId: props.transactionId,
      viewUserIds: props.viewUserIds,
    })
    return null
  },
  EditTransactionDialog: () => {
    const [editingEntry, setEditingEntry] = useState(false)
    return (
      <button onClick={() => setEditingEntry(true)}>
        {editingEntry ? 'Editing entry' : 'Transaction details'}
      </button>
    )
  },
  EditTransactionDialogQuery: {},
}))
vi.mock('./transaction-dialog-preview', () => ({
  TransactionDialogPreview: () => null,
}))
const fragmentRef = {} as transactionsListFragment$key

afterEach(() => {
  cleanup()
  router.historyKey++
  vi.clearAllMocks()
  router.search.edit_transaction_id = null
  relay.queryRef = null
  router.searchFrom = undefined
  viewScope.viewUserIds = null
})

it('reads dialog search state from the shared household route', () => {
  render(<TransactionsList fragmentRef={fragmentRef} />)

  expect(router.searchFrom).toBe('/_user/household/$householdId')
})

it('updates daily group headings when the language changes', () => {
  render(<TransactionsList fragmentRef={fragmentRef} />)
  expect(screen.getByText('January 15')).toBeTruthy()
  act(() => activateLocale('zh-CN', false))
  expect(screen.getByText('1月15日')).toBeTruthy()
  expect(screen.queryByText('January 15')).toBeNull()
})

it('reports pagination failures and clears the error when retrying', () => {
  render(<TransactionsList fragmentRef={fragmentRef} />)
  act(() => relay.loadMore())
  expect(relay.loadNext).toHaveBeenCalledWith(50, expect.any(Object))
  act(() => relay.loadNext.mock.calls[0][1].onComplete(new Error('Offline')))
  expect(screen.getByRole('alert').textContent).toContain(
    'Could not load more transactions.',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  act(() => relay.loadNext.mock.calls[1][1].onComplete(null))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(relay.loadNext).toHaveBeenCalledTimes(2)
})

it('loads a deep-linked transaction without reloading the page query', () => {
  router.search.edit_transaction_id = 'transaction-1'
  render(<TransactionsList fragmentRef={fragmentRef} />)

  expect(relay.renderEdit).toHaveBeenCalledWith({
    transactionId: 'transaction-1',
    viewUserIds: null,
  })
})

it('scopes edit-dialog account choices to the selected household members', () => {
  router.search.edit_transaction_id = 'transaction-1'
  viewScope.viewUserIds = ['user-1', 'user-2']

  render(<TransactionsList fragmentRef={fragmentRef} />)

  expect(relay.renderEdit).toHaveBeenCalledWith({
    transactionId: 'transaction-1',
    viewUserIds: ['user-1', 'user-2'],
  })
})

it('reloads an open edit dialog when the household view scope changes', () => {
  router.search.edit_transaction_id = 'transaction-1'
  viewScope.viewUserIds = ['user-1']
  const { rerender } = render(<TransactionsList fragmentRef={fragmentRef} />)

  viewScope.viewUserIds = ['user-2']
  rerender(<TransactionsList fragmentRef={fragmentRef} />)

  expect(relay.renderEdit).toHaveBeenLastCalledWith({
    transactionId: 'transaction-1',
    viewUserIds: ['user-2'],
  })
  expect(relay.renderEdit).toHaveBeenCalledTimes(2)
})

it('starts at transaction details when the same transaction is reopened', () => {
  router.search.edit_transaction_id = 'transaction-1'
  relay.queryRef = { variables: { transactionId: 'transaction-1' } }
  const { rerender } = render(<TransactionsList fragmentRef={fragmentRef} />)
  fireEvent.click(screen.getByRole('button', { name: 'Transaction details' }))
  expect(screen.getByRole('button', { name: 'Editing entry' })).toBeTruthy()
  router.search.edit_transaction_id = null
  rerender(<TransactionsList fragmentRef={fragmentRef} />)
  router.search.edit_transaction_id = 'transaction-1'
  rerender(<TransactionsList fragmentRef={fragmentRef} />)
  expect(
    screen.getByRole('button', { name: 'Transaction details' }),
  ).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Editing entry' })).toBeNull()
})

it('collapses daily rows while retaining the summary and restores the choice on remount', () => {
  const view = render(<TransactionsList fragmentRef={fragmentRef} />)
  const trigger = screen.getByRole('button', { name: /January 15/ })
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('button', { name: 'Open transaction' })).toBeTruthy()
  fireEvent.click(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  // Astryx hides the controlled region via its stylesheet in the browser.
  const content = document.getElementById(
    trigger.getAttribute('aria-controls')!,
  )!
  expect(content.getAttribute('data-open')).toBeNull()
  expect(screen.getByText('Daily total')).toBeTruthy()
  view.unmount()
  render(<TransactionsList fragmentRef={fragmentRef} />)
  const restored = screen.getByRole('button', { name: /January 15/ })
  expect(restored.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(restored)
  expect(screen.getByRole('button', { name: 'Open transaction' })).toBeTruthy()
})
