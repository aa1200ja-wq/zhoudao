import { db } from './db'
import { recordProjectActivity } from './activityService'

export async function saveProjectRecord(project) {
  const id = project.id || 'project-' + crypto.randomUUID()
  await db.transaction('rw', db.projects, db.activity, async () => {
    const previous = project.id ? await db.projects.get(id) : null
    const next = { ...previous, ...project, id, updatedAt: Date.now() }
    await db.projects.put(next)
    await recordProjectActivity(previous, next, previous ? 'update' : 'create')
  })
}

export async function archiveProjectRecord(project, archived) {
  await db.transaction('rw', db.projects, db.activity, async () => {
    const previous = await db.projects.get(project.id)
    if (!previous) return
    const next = { ...previous, status: archived ? '已完成' : '進行中', archived,
      archivedAt: archived ? Date.now() : null, progress: archived ? 100 : previous.progress, updatedAt: Date.now() }
    await db.projects.put(next)
    await recordProjectActivity(previous, next, archived ? 'archive' : 'restore')
  })
}

export async function deleteProjectRecord(project) {
  await db.transaction('rw', db.projects, db.activity, async () => {
    const previous = await db.projects.get(project.id)
    if (!previous) return
    await db.projects.delete(previous.id)
    await recordProjectActivity(previous, previous, 'delete')
  })
}
