import { db } from '../db'
import { cloud } from './client'
import { decodeMedia, encodeMedia } from './media'
import { TABLES, acceptRemote, fingerprint, keyOf, localRecords, payloadOf, remember } from './records'
import { reconcile } from './reconcile'
import { isSyncedSetting } from './collections'

const RECORDS = 'zhoudao_records'

async function cloudRows(uid) {
  const rows = new Map()
  for (let offset = 0; ; offset += 250) {
    const { data, error } = await cloud.from(RECORDS).select('*')
      .eq('user_id', uid).order('collection').order('record_id').range(offset, offset + 249)
    if (error) throw error
    for (const row of data) rows.set(keyOf(row.collection, row.record_id), row)
    if (data.length < 250) return rows
  }
}

async function push(item, remote, uid, hash) {
  const deleted = item.payload === null
  const record = {
    user_id: uid, collection: item.collection, record_id: item.id,
    payload: deleted ? {} : await encodeMedia(item.payload, uid), deleted,
  }
  const query = remote
    ? cloud.from(RECORDS).update(record).eq('user_id', uid).eq('collection', item.collection)
      .eq('record_id', item.id).eq('revision', remote.revision)
    : cloud.from(RECORDS).insert(record)
  const { data, error } = await query.select('revision')
  if (error) throw error
  if (!data?.length) throw new Error('雲端資料已更新，稍後重新同步。')
  await remember(item, data[0].revision, hash)
}

export async function syncRecords(uid, resolution) {
  const local = await localRecords()
  const remote = await cloudRows(uid)
  const base = new Map((await db.syncMeta.toArray()).map(row => [row.key, row]))
  const keys = new Set([...local.keys(), ...remote.keys(), ...base.keys()])
  const conflicts = []
  let changed = false
  for (const key of keys) {
    const r = remote.get(key)
    const index = key.indexOf(':')
    const item = local.get(key) || { collection: key.slice(0, index), id: key.slice(index + 1), payload: null }
    if (!TABLES.includes(item.collection)) continue
    if (item.collection === 'settings' && !isSyncedSetting(item.id)) continue
    const previous = base.get(key)
    const hash = await fingerprint(item.payload)
    const choice = resolution?.key === key && resolution.hash === hash && resolution.revision === r?.revision
      ? resolution.choice : undefined
    const remoteChanged = r && (!previous || r.revision !== previous.revision)
    // Don't download unchanged images every time a local record is edited.
    let remotePayload
    let remoteHash
    if (remoteChanged || choice === 'cloud') {
      remotePayload = r.deleted ? null : payloadOf(item.collection, await decodeMedia(r.payload, uid))
      remoteHash = await fingerprint(remotePayload)
    }
    const action = reconcile({ local: hash, localMissing: item.payload === null, remote: r, base: previous,
      equal: remoteHash === hash, choice })
    // A deleted local item is only a change after it has been synchronized.
    if (action === 'push' && item.payload === null && !r) continue
    if (action === 'push') {
      await push(item, r, uid, hash)
      changed = true
    } else if (action === 'pull') {
      if (remotePayload === undefined) {
        remotePayload = r.deleted ? null : payloadOf(item.collection, await decodeMedia(r.payload, uid))
        remoteHash = await fingerprint(remotePayload)
      }
      changed = await acceptRemote(item, remotePayload, r.revision, remoteHash) || changed
    } else if (action === 'accept') {
      await remember(item, r.revision, hash)
    } else if (action === 'conflict') {
      conflicts.push({ key, collection: item.collection, title: item.payload?.name || item.payload?.title ||
        item.payload?.text || r?.payload?.name || r?.payload?.title || item.id, hash, revision: r.revision })
    }
  }
  return { changed, conflicts }
}
