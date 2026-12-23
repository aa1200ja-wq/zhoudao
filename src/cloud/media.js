import { cloud } from './client'
import { fingerprint } from './records'
import { toDataUrl } from '../fileUtils'

const BUCKET = 'zhoudao-media'
const FIELDS = ['image', 'backgroundImage']

export async function encodeMedia(payload, uid) {
  const next = { ...payload }
  for (const field of FIELDS) {
    const value = next[field]
    if (typeof value !== 'string' || !value.startsWith('data:image/')) continue
    const blob = await (await fetch(value)).blob()
    const path = uid + '/' + await fingerprint(value)
    const { error } = await cloud.storage.from(BUCKET).upload(path, blob, {
      contentType: blob.type, upsert: true,
    })
    if (error) throw error
    next[field] = { storagePath: path }
  }
  return next
}

export async function decodeMedia(payload, uid) {
  const next = { ...payload }
  for (const field of FIELDS) {
    const path = next[field]?.storagePath
    if (!path) continue
    if (!path.startsWith(uid + '/')) throw new Error('圖片存取權限不符')
    const { data, error } = await cloud.storage.from(BUCKET).download(path)
    if (error) throw error
    next[field] = await toDataUrl(data)
  }
  return next
}
