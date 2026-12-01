// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'
import { migrateBrandStorage } from './migrate-brand-storage'

beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

it('preserves existing preferences and session views across the rebrand', () => {
  localStorage.setItem('beaver-language', 'zh-CN')
  localStorage.setItem('beaver-week-start', '1')
  localStorage.setItem('beaver-keypad-order', 'calculator')
  sessionStorage.setItem(
    'beaver-history-view-state-v1',
    '[["page",{"scroll":42}]]',
  )
  migrateBrandStorage()
  expect(localStorage.getItem('corgi-language')).toBe('zh-CN')
  expect(localStorage.getItem('corgi-week-start')).toBe('1')
  expect(localStorage.getItem('corgi-keypad-order')).toBe('calculator')
  expect(sessionStorage.getItem('corgi-history-view-state-v1')).toBe(
    '[["page",{"scroll":42}]]',
  )
  expect(localStorage.getItem('beaver-language')).toBeNull()
  expect(sessionStorage.getItem('beaver-history-view-state-v1')).toBeNull()
})

it('never overwrites newer preferences and is safe to run again', () => {
  localStorage.setItem('beaver-language', 'zh-CN')
  localStorage.setItem('corgi-language', 'en')
  migrateBrandStorage()
  migrateBrandStorage()
  expect(localStorage.getItem('corgi-language')).toBe('en')
})

it('keeps the original value if storing its replacement fails', () => {
  localStorage.setItem('beaver-language', 'zh-CN')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota exceeded')
  })
  expect(migrateBrandStorage).not.toThrow()
  expect(localStorage.getItem('beaver-language')).toBe('zh-CN')
})
