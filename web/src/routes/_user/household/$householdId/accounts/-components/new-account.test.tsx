// @vitest-environment jsdom
import '@/test/browser-setup'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { NewAccount } from './new-account'

vi.mock('@/environment', () => ({ environment: {} }))
vi.mock('@/env', () => ({ env: { VITE_LOGO_DEV_PUBLISHABLE_KEY: 'test' } }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('@astryxdesign/core/Toast', () => ({ useToast: () => vi.fn() }))
vi.mock('react-relay', async (original) => ({
  ...(await original<typeof import('react-relay')>()),
  useMutation: () => [vi.fn(), false],
}))
vi.mock('@/hooks/use-household', () => ({
  useHousehold: () => ({
    household: {
      id: 'household',
      locale: 'en-CA',
      householdCurrencies: [
        { id: 'cad', code: 'CAD' },
        { id: 'usd', code: 'USD' },
      ],
    },
  }),
}))
vi.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: { id: 'joey', name: 'Joey' } }),
}))
vi.mock('@/hooks/use-household-members', () => ({
  useHouseholdMembers: () => [
    { id: 'joey', name: 'Joey', isSynthetic: false },
    { id: 'tong', name: 'Tong', isSynthetic: false },
    { id: 'joint', name: 'Joint', isSynthetic: true },
  ],
}))
vi.mock('@/hooks/use-default-owner-user-id', () => ({
  useDefaultOwnerUserID: () => 'joey',
}))
vi.mock('@/hooks/use-display-currency', () => ({
  useDisplayCurrency: () => ({ displayCurrencyCode: 'CAD' }),
}))
afterEach(cleanup)

it('keeps currency selected, permits switching, and restores it on reset', async () => {
  render(<NewAccount />)
  expect(screen.queryByRole('button', { name: /clear/i })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /^Currency / }))
  fireEvent.click(await screen.findByRole('option', { name: 'USD' }))
  expect(
    screen.getByRole('button', { name: /^Currency / }).textContent,
  ).toContain('USD')
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
  expect(
    screen.getByRole('button', { name: /^Currency / }).textContent,
  ).toContain('CAD')
  expect(screen.getByRole('textbox', { name: /Opening balance/ })).toBeTruthy()
})

it('previews a pasted institution URL and updates the logo when changed', () => {
  const { container } = render(<NewAccount />)
  const input = screen.getByRole('textbox', { name: /Institution website/ })
  fireEvent.change(input, {
    target: { value: 'https://wealthsimple.com/en-ca/' },
  })
  expect(container.querySelector('img')?.getAttribute('src')).toContain(
    '/wealthsimple.com?',
  )
  fireEvent.change(input, { target: { value: 'chase.com' } })
  expect(container.querySelector('img')?.getAttribute('src')).toContain(
    '/chase.com?',
  )
  fireEvent.change(input, { target: { value: '' } })
  expect(container.querySelector('img')).toBeNull()
})

it('shows and selects the household joint owner', () => {
  const { container } = render(<NewAccount />)
  fireEvent.click(screen.getByRole('radio', { name: 'Joint' }))
  expect(
    container.querySelector<HTMLInputElement>('input[name="ownerUserID"]')
      ?.value,
  ).toBe('joint')
})
