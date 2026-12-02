// @vitest-environment jsdom
import '@/test/browser-setup'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { MerchantPicker, type MerchantSelection } from './merchant-picker'
import { ComposerContext } from './transaction-composer/context'

const relay = vi.hoisted(() => ({ search: vi.fn(), environment: {} }))
vi.mock('react-relay', () => ({
  graphql: () => ({}),
  useRelayEnvironment: () => relay.environment,
  fetchQuery: (
    _environment: unknown,
    _query: unknown,
    variables: { query: string },
  ) => ({
    toPromise: () => relay.search(variables.query),
  }),
}))
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => true }))
const onChange = vi.fn()
const merchants = [{ id: '1', name: 'Coffee shop', icon: null }]
function Harness({
  allowCreate = true,
  excludedIds,
}: {
  allowCreate?: boolean
  excludedIds?: string[]
}) {
  const [editor, setEditor] = useState<string | null>(null)
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const [value, setValue] = useState<MerchantSelection | null>(null)
  return (
    <ComposerContext.Provider
      value={{
        editor,
        setEditor,
        target,
        keypadTarget: null,
        activeAmount: '',
        setActiveAmount: () => {},
        dateField: null,
        chooseCategory: () => {},
        compactCategories: true,
      }}
    >
      <MerchantPicker
        value={value}
        allowCreate={allowCreate}
        excludedIds={excludedIds}
        onChange={(next) => {
          setValue(next)
          onChange(next)
        }}
      />
      <section ref={setTarget} aria-label="Editor" />
    </ComposerContext.Provider>
  )
}
function open() {
  fireEvent.click(screen.getByRole('button', { name: 'Choose merchant' }))
}
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

it('shows inline choices and selects or clears a merchant without a dropdown', async () => {
  relay.search.mockResolvedValue({ household: { merchantSearch: merchants } })
  render(<Harness />)
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Coffee shop' }))
  expect(onChange).toHaveBeenLastCalledWith(merchants[0])
  expect(screen.queryByRole('searchbox')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Merchant: Coffee shop' }))
  await screen.findByRole('button', { name: 'Coffee shop' })
  expect(screen.queryByRole('combobox')).toBeNull()
  expect(screen.queryByRole('listbox')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'No merchant' }))
  expect(onChange).toHaveBeenLastCalledWith(null)
})

it('offers a new merchant as a draft selection without writing it', async () => {
  relay.search.mockResolvedValue({ household: { merchantSearch: [] } })
  render(<Harness />)
  open()
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: '  New   cafe  ' },
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Add “New cafe”' }))
  expect(onChange).toHaveBeenLastCalledWith({ name: 'New cafe' })
})

it('ignores older search responses after a newer query resolves', async () => {
  let resolveOlder!: (value: unknown) => void
  relay.search.mockImplementation((query: string) =>
    query === 'old'
      ? new Promise((resolve) => {
          resolveOlder = resolve
        })
      : Promise.resolve({
          household: {
            merchantSearch:
              query === 'new'
                ? [{ id: '2', name: 'New shop', icon: null }]
                : [],
          },
        }),
  )
  render(<Harness />)
  open()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'old' } })
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'new' } })
  await screen.findByRole('button', { name: 'New shop' })
  await act(async () =>
    resolveOlder({ household: { merchantSearch: merchants } }),
  )
  expect(screen.getByRole('button', { name: 'New shop' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Coffee shop' })).toBeNull()
})

it('retries a failed search and respects excluded merchants and creation permission', async () => {
  relay.search
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValue({ household: { merchantSearch: merchants } })
  render(<Harness allowCreate={false} excludedIds={['1']} />)
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull(),
  )
  expect(screen.queryByRole('button', { name: 'Coffee shop' })).toBeNull()
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'Unknown' },
  })
  await screen.findByText('No matching merchants.')
  expect(screen.queryByRole('button', { name: /Add “/ })).toBeNull()
})
