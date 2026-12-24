import { db } from './db'
import { EMPTY_PROJECT } from './appDefaults'
import { recordProjectActivity } from './activityService'
import { createPriority, reorderPriority, nextRank } from './priorityModel'

export async function addInboxRecord(text, priority = false) {
  if (!text.trim()) return
  await db.transaction('rw', db.inbox, async () => {
    const now = Date.now()
    const row = priority
      ? createPriority(text, await db.inbox.toArray(), now)
      : { id: crypto.randomUUID(), text: text.trim(), bucket: 'today',
          recurring: 'daily', completed: false, completedDate: '', skippedDate: '',
          pinned: false, updatedAt: now, synced: 0 }
    await db.inbox.add(row)
  })
}

export async function patchInboxRecord(id, patch) {
  await db.transaction('rw', db.inbox, async () => {
    const current = await db.inbox.get(id)
    if (!current) return
    const order = patch.recurring === 'once' && current.recurring !== 'once'
      ? { priorityRank: nextRank(await db.inbox.toArray()) } : {}
    await db.inbox.put({ ...current, ...patch, ...order, updatedAt: Date.now(), synced: 0 })
  })
}

export async function movePriorityRecord(id, offset) {
  await db.transaction('rw', db.inbox, async () => {
    const changed = reorderPriority(await db.inbox.toArray(), id, offset)
    if (changed.length) {
      const updatedAt = Date.now()
      await db.inbox.bulkPut(changed.map(row => ({ ...row, updatedAt, synced: 0 })))
    }
  })
}

export function deleteInboxRecord(id) {
  return db.inbox.delete(id)
}

export async function convertInboxRecord(item) {
  const project = {
    ...EMPTY_PROJECT, id: 'project-' + crypto.randomUUID(),
    name: item.text.length > 36 ? item.text.slice(0, 36) + '…' : item.text,
    current: '由待辦事項建立', draft: item.text, updatedAt: Date.now(),
  }
  await db.projects.put(project)
  await recordProjectActivity(null, project, 'create')
  await patchInboxRecord(item.id, { completed: true })
}
