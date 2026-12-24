export const PROJECT_STATES = ['籌備中', '進行中', '待驗收', '暫停', '已完成']
export const PROJECT_CATEGORIES = ['遊戲開發', '社群經營', '工具開發', '網站開發', '攝影創作', '其他']
export const CATEGORY_ICONS = { 遊戲開發: 'game', 社群經營: 'dialogue', 工具開發: 'operations', 網站開發: 'display', 攝影創作: 'background', 其他: 'folder' }

export function isProjectArchived(project) {
  return Boolean(project.archived) || ['完成','已完成','封存','已封存','結案','已結案','已完成／封存'].includes(String(project.status || '').trim())
}

export function projectState(project) {
  if (isProjectArchived(project)) return '已完成'
  return PROJECT_STATES.includes(project.status) ? project.status : '進行中'
}

export function projectCategory(project) {
  return String(project.category || '').trim() || '未分類'
}

export function filteredProjects(projects, state = '未封存', query = '') {
  const keyword = query.trim().toLowerCase()
  return projects.filter(project => {
    if (state === '未封存' ? isProjectArchived(project) : projectState(project) !== state) return false
    return !keyword || [project.name, projectCategory(project), project.manager, project.current, project.next]
      .filter(Boolean).join(' ').toLowerCase().includes(keyword)
  })
}

export function groupProjects(projects) {
  const groups = new Map()
  for (const project of projects) {
    const category = projectCategory(project)
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(project)
  }
  return [...groups.entries()].sort(([a], [b]) => {
    const rank = name => PROJECT_CATEGORIES.includes(name) ? PROJECT_CATEGORIES.indexOf(name) : name === '未分類' ? 999 : 998
    return rank(a) - rank(b) || a.localeCompare(b, 'zh-TW')
  })
}

export function safeProjectUrl(value) {
  const url = String(value || '').trim()
  if (!url) return null
  try {
    const parsed = new URL(url)
    return ['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : null
  } catch { return null }
}

export function projectLinks(project) {
  return (Array.isArray(project.links) ? project.links : [])
    .filter(link => link && safeProjectUrl(link.url))
    .map(link => ({ label: String(link.label || '工作連結').trim() || '工作連結', url: safeProjectUrl(link.url) }))
}

export function catalogPatch(draft) {
  const links = (Array.isArray(draft.links) ? draft.links : []).filter(link => link?.label?.trim() || link?.url?.trim())
  if (links.some(link => !safeProjectUrl(link.url))) throw new Error('工作連結請填寫有效的 http 或 https 網址。')
  const status = draft.status || '進行中'
  const archived = isProjectArchived({ ...draft, status })
  return { ...draft, category: String(draft.category || '').trim(), manager: String(draft.manager || '').trim(),
    status, archived, archivedAt: archived ? draft.archivedAt || Date.now() : null,
    links: projectLinks({ links }) }
}
