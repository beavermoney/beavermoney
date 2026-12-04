// @vitest-environment jsdom
import '@/test/browser-setup'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { AccountAvatar } from './account-avatar'

afterEach(cleanup)

it('uses the joint-owner glyph for a synthetic owner', () => {
  render(
    <AccountAvatar
      account={{
        name: 'Shared savings',
        user: { name: 'Joint', isSynthetic: true },
      }}
    />,
  )
  expect(
    screen.getByRole('img', { name: 'Joint' }).querySelector('svg'),
  ).toBeTruthy()
  expect(screen.queryByText('J')).toBeNull()
})

it('keeps initials for a real owner even if their name is Joint', () => {
  render(
    <AccountAvatar
      account={{ name: 'Savings', user: { name: 'Joint', isSynthetic: false } }}
    />,
  )
  expect(screen.getByText('J')).toBeTruthy()
})
