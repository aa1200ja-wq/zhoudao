import { TABLES } from './collections.js'

// Observe completed IndexedDB transactions, including edits outside App.jsx.
// Never watch syncMeta or the private account binding, avoiding a sync loop.
export function observeLocalCommits(db, onCommit) {
  const seen = new WeakSet()
  const subscriptions = []
  let active = true

  function watch(collection, key, tx) {
    if (collection === 'settings' && !['assistant', 'preferences'].includes(key)) return
    if (seen.has(tx)) return
    seen.add(tx)
    tx.on('complete', () => { if (active) onCommit() })
  }

  for (const collection of TABLES) {
    const table = db.table(collection)
    const handlers = {
      creating: (key, row, tx) => { watch(collection, key ?? row?.key, tx) },
      updating: (_changes, key, _row, tx) => { watch(collection, key, tx) },
      deleting: (key, _row, tx) => { watch(collection, key, tx) },
    }
    for (const [event, handler] of Object.entries(handlers)) {
      table.hook(event, handler)
      subscriptions.push(() => table.hook(event).unsubscribe(handler))
    }
  }
  return () => {
    active = false
    for (const unsubscribe of subscriptions) unsubscribe()
  }
}
