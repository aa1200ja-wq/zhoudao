import { db } from '../db'
import { DEFAULT_PREFS } from '../appDefaults'
import { normalizeAssistant } from '../assistantConfig'

export const TABLES = ['projects', 'library', 'inbox', 'settings', 'portfolio', 'activity']
export const keyOf = (collection, id) => collection + ':' + id
export const recordId = (collection, row) => String(collection === 'settings' ? row.key : row.id)

export function payloadOf(collection, row) {
  if (!row) return null
  if (collection === 'settings' && row.key === 'assistant') return normalizeAssistant(row)
  if (collection === 'settings' && row.key === 'preferences') {
    const { aiHomeDialogue, aiAutoStart, ...rest } = row
    return { ...DEFAULT_PREFS, ...rest }
  }
  if (collection === 'inbox') {
    const { synced, ...rest } = row
    return rest
  }
  return row
}

export function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']'
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).filter(k => value[k] !== undefined).sort()
      .map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}'
  }
  return JSON.stringify(value)
}

export async function fingerprint(value) {
  const bytes = new TextEncoder().encode(stable(value))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('')
}

export async function localRecords() {
  const rows = new Map()
  for (const collection of TABLES) {
    for (const row of await db.table(collection).toArray()) {
      if (collection === 'settings' && !['assistant', 'preferences'].includes(row.key)) continue
      const id = recordId(collection, row)
      rows.set(keyOf(collection, id), { collection, id, payload: payloadOf(collection, row) })
    }
  }
  return rows
}

export async function recordStillMatches(item) {
  const raw = await db.table(item.collection).get(item.id)
  return stable(payloadOf(item.collection, raw)) === stable(item.payload)
}

export async function remember(item, revision, hash) {
  await db.syncMeta.put({ key: keyOf(item.collection, item.id), revision, hash })
}

export async function acceptRemote(item, payload, revision, hash) {
  return db.transaction('rw', db.table(item.collection), db.syncMeta, async () => {
    if (!await recordStillMatches(item)) return false
    if (payload === null) await db.table(item.collection).delete(item.id)
    else {
      const row = item.collection === 'settings'
        ? { ...payload, key: item.id }
        : { ...payload, id: item.id, ...(item.collection === 'inbox' ? { synced: 1 } : {}) }
      await db.table(item.collection).put(row)
    }
    await remember(item, revision, hash)
    return true
  })
}
