// Same-origin upgrade compatibility. Keep until existing installations have
// migrated; browser storage cannot be transferred between domains here.
export function migrateBrandStorage() {
  try {
    for (const suffix of ['language', 'week-start', 'keypad-order']) {
      move(localStorage, `beaver-${suffix}`, `corgi-${suffix}`)
    }
    move(
      sessionStorage,
      'beaver-history-view-state-v1',
      'corgi-history-view-state-v1',
    )
  } catch {
    // Storage is optional. Never prevent startup in private browsing.
  }
}

function move(storage: Storage, previous: string, current: string) {
  const value = storage.getItem(previous)
  if (value === null) return
  if (storage.getItem(current) === null) storage.setItem(current, value)
  storage.removeItem(previous)
}
