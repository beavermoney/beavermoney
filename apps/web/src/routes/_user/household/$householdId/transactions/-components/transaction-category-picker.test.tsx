// @vitest-environment jsdom
import '@/test/browser-setup'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { UseMutationConfig } from 'react-relay'
import type { transactionCategoryPickerCreateMutation } from './__generated__/transactionCategoryPickerCreateMutation.graphql'
import { afterEach, expect, it, vi } from 'vitest'
import { ComposerContext } from '@/components/transaction-composer/context'
import { TransactionCategoryPicker } from './transaction-category-picker'

const mobileState = vi.hoisted(() => ({ value: true }))
const mutation = vi.hoisted(() =>
  vi.fn(
    (_config: UseMutationConfig<transactionCategoryPickerCreateMutation>) => ({
      dispose: vi.fn(),
    }),
  ),
)
const selection = vi.fn()
vi.mock('react-relay', async (original) => ({
  ...(await original<typeof import('react-relay')>()),
  useMutation: () => [mutation, false],
}))
vi.mock('@/hooks/use-household', () => ({
  useHousehold: () => ({ household: { id: 'household' } }),
}))

vi.mock('@/hooks/use-mobile', () => ({
  useIsMobile: () => mobileState.value,
}))
vi.mock('@/components/selection-rows', () => ({
  SelectionRows: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}))
vi.mock('@/components/category-icon', () => ({
  CategoryIcon: () => <span aria-hidden="true" />,
}))
vi.mock('relay-runtime', async (importOriginal) => ({
  ...(await importOriginal<typeof import('relay-runtime')>()),
  readInlineData: (_fragment: unknown, fragmentRef: unknown) => fragmentRef,
}))

const categories = [
  { id: 'groceries', name: 'Groceries', type: 'expense' },
  { id: 'transport', name: 'Transport', type: 'expense' },
]

function Picker() {
  const [value, setValue] = useState('')
  return (
    <TransactionCategoryPicker
      categories={categories as never}
      name="category"
      value={value}
      onValueChange={(id) => {
        setValue(id)
        selection(id)
      }}
      onBlur={() => undefined}
      invalid={false}
    />
  )
}

afterEach(() => {
  cleanup()
  mobileState.value = true
  mutation.mockClear()
  selection.mockClear()
})

it('searches categories and allows keyboard selection', async () => {
  render(<Picker />)
  const input = screen.getByRole('combobox', { name: 'Category' })
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: 'Groceries' } })
  expect(await screen.findByRole('option', { name: /Groceries/ })).toBeTruthy()
  expect(screen.queryByRole('option', { name: /Transport/ })).toBeNull()
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(selection).toHaveBeenLastCalledWith('groceries')
})

it('offers to create a category when search finds no match', async () => {
  render(<Picker />)
  const input = screen.getByRole('combobox', { name: 'Category' })
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: 'no-such-category' } })
  expect(
    await screen.findByRole('option', { name: /Add “no-such-category”/ }),
  ).toBeTruthy()
})

it('searches compact composer categories and selects a transfer type', () => {
  const choose = vi.fn()
  const change = vi.fn()
  render(
    <ComposerContext
      value={{
        activeAmount: 'amount',
        setActiveAmount: vi.fn(),
        editor: null,
        setEditor: vi.fn(),
        target: null,
        keypadTarget: null,
        dateField: null,
        compactCategories: true,
        chooseCategory: choose,
      }}
    >
      <TransactionCategoryPicker
        categories={
          [
            {
              id: 'transfer',
              name: 'Money Transfer',
              type: 'transfer',
              icon: null,
            },
            {
              id: 'fx',
              name: 'Foreign Exchange',
              type: 'transfer',
              icon: null,
            },
          ] as never
        }
        name="category"
        value="transfer"
        onValueChange={change}
        onBlur={vi.fn()}
        invalid={false}
      />
    </ComposerContext>,
  )
  const search = screen.getByRole('textbox', { name: 'Search categories' })
  expect(search.getAttribute('placeholder')).toBe('Search categories')
  fireEvent.change(search, { target: { value: 'foreign' } })
  expect(screen.queryByRole('button', { name: 'Money Transfer' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Foreign Exchange' }))
  expect(change).toHaveBeenCalledWith('fx')
  expect(choose).toHaveBeenCalledWith('Foreign Exchange', 'transfer', null)
})

it('creates the matching category type and selects only after confirmation', async () => {
  render(<Picker />)
  const input = screen.getByRole('combobox', { name: 'Category' })
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: 'Interest' } })
  fireEvent.click(await screen.findByRole('option', { name: /Add “Interest”/ }))
  expect(mutation).not.toHaveBeenCalled()
  expect(screen.getByRole('dialog', { name: 'Add category' })).toBeTruthy()
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
    target: { value: 'Interest paid' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Choose category icon' }))
  fireEvent.click(await screen.findByRole('button', { name: 'landmark' }))
  expect(
    screen.queryByRole('dialog', { name: 'Choose category icon' }),
  ).toBeNull()
  expect(mutation).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Create' }))
  expect(mutation).toHaveBeenCalledOnce()
  const config = mutation.mock.calls[0][0]
  expect(config.variables).toEqual({
    input: { name: 'Interest paid', type: 'expense', icon: 'landmark' },
  })
  expect(selection).not.toHaveBeenCalled()
  await act(async () =>
    config.onCompleted?.(
      {
        createTransactionCategory: {
          node: {
            id: 'new-category',
            name: 'Interest',
            type: 'expense',
            icon: '',
          },
        },
      } as never,
      null,
    ),
  )
  expect(selection).toHaveBeenLastCalledWith('new-category')
})

it('keeps the selection unchanged and shows a creation failure', async () => {
  render(<Picker />)
  const input = screen.getByRole('combobox', { name: 'Category' })
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: 'Interest' } })
  fireEvent.click(await screen.findByRole('option', { name: /Add “Interest”/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Create' }))
  await act(async () =>
    mutation.mock.calls[0][0].onError?.(new Error('Could not create category')),
  )
  expect(selection).not.toHaveBeenCalled()
  expect(await screen.findByText(/Could not create category/)).toBeTruthy()
})

it('cancels category creation without writing or changing selection', async () => {
  render(<Picker />)
  fireEvent.focus(screen.getByRole('combobox', { name: 'Category' }))
  fireEvent.click(await screen.findByRole('option', { name: /Add category/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog', { name: 'Add category' })).toBeNull()
  expect(mutation).not.toHaveBeenCalled()
  expect(selection).not.toHaveBeenCalled()
})
