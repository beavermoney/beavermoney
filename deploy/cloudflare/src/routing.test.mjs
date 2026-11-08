import { test } from 'node:test'
import assert from 'node:assert/strict'
import { backendPath } from './routing.mjs'

test('forwards API and Google login paths', () => {
  for (const path of [
    '/query',
    '/health',
    '/logout/google',
    '/auth/google',
    '/auth/google/callback',
  ]) {
    assert.equal(backendPath('/api' + path), path)
  }
})
test('does not expose dev login or consume frontend callback', () => {
  for (const path of [
    '/auth/callback',
    '/api/auth/local/callback',
    '/api',
    '/api/unknown',
    '/apiary/query',
  ]) {
    assert.equal(backendPath(path), null)
  }
})
