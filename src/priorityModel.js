export const isPriorityAction = item => item?.recurring === 'once'

export function splitInbox(items = []) {
  return {
    priorities: items.filter(isPriorityAction),
    legacy: items.filter(item => !isPriorityAction(item)),
  }
}

export function activePriority(items = []) {
  const rank = item => Number.isFinite(item.priorityRank) ? item.priorityRank : Number.MAX_SAFE_INTEGER
  return items.filter(item => isPriorityAction(item) && !item.completed)
    .sort((a, b) => rank(a) - rank(b) || (a.createdAt || a.updatedAt || 0) - (b.createdAt || b.updatedAt || 0) || String(a.id).localeCompare(String(b.id)))
}

export function nextRank(items) {
  const ranked = activePriority(items).filter(item => Number.isFinite(item.priorityRank))
  return ranked.length ? Math.max(...ranked.map(item => item.priorityRank)) + 1 : 0
}

export function reorderPriority(items, id, offset) {
  const ordered = activePriority(items)
  const from = ordered.findIndex(item => item.id === id)
  if (from < 0) return []
  const to = offset === 'first' ? 0 : Math.max(0, Math.min(ordered.length - 1, from + offset))
  if (from === to) return []
  const [item] = ordered.splice(from, 1)
  ordered.splice(to, 0, item)
  return ordered.map((row, priorityRank) => ({ ...row, priorityRank }))
    .filter(row => items.find(item => item.id === row.id)?.priorityRank !== row.priorityRank)
}

export function createPriority(text, items, now = Date.now(), id = crypto.randomUUID()) {
  return {
    id, text: text.trim(), bucket: 'today', recurring: 'once',
    completed: false, completedDate: '', skippedDate: '', pinned: false,
    priorityRank: nextRank(items), createdAt: now, updatedAt: now, synced: 0,
  }
}
