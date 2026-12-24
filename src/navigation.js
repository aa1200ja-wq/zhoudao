export const SHORTCUT_OPTIONS = [
  { id: 'journal', label: '每日紀錄', icon: '▤', page: '每日紀錄' },
  { id: 'operations', label: '營運', icon: '◉', page: '營運' },
  { id: 'todo', label: '下一步', icon: '✓', page: '下一步' },
  { id: 'project', label: '專案', icon: '▣', page: '專案' },
  { id: 'prompt', label: '圖庫', icon: '✦', page: '圖庫' },
  { id: 'search', label: '搜尋', icon: '⌕', page: '全域搜尋' },
  { id: 'portfolio', label: '作品集', icon: '▤', page: '作品集' },
  { id: 'settings', label: '設定', icon: '⚙', page: '設定' },
  { id: 'quick', label: '快速記錄', icon: '＋', page: '每日紀錄' },
  { id: 'appearance', label: '外觀', icon: '◐', page: '設定' },
]

export const RIGHT_ACTIONS = [
  { id: 'todo', label: '下一步', icon: '✓', page: '下一步' },
  { id: 'project', label: '專案', icon: '▣', page: '專案' },
  { id: 'prompt', label: '圖庫', icon: '✦', page: '圖庫' },
  { id: 'settings', label: '設定', icon: '⚙', page: '設定' },
]

export const BOTTOM_NAV_OPTIONS = [
  { id: 'journal', label: '紀錄', icon: '▤', page: '每日紀錄' },
  { id: 'operations', label: '營運', icon: '◉', page: '營運' },
  { id: 'todo', label: '下一步', icon: '✓', page: '下一步' },
  { id: 'project', label: '專案', icon: '▣', page: '專案' },
  { id: 'prompt', label: '圖庫', icon: '✦', page: '圖庫' },
  { id: 'search', label: '搜尋', icon: '⌕', page: '全域搜尋' },
  { id: 'portfolio', label: '作品集', icon: '▤', page: '作品集' },
  { id: 'settings', label: '設定', icon: '⚙', page: '設定' },
]

export const DEFAULT_SHORTCUTS = ['quick', 'project', 'prompt', 'appearance']
export const DEFAULT_BOTTOM_NAV = ['下一步', '專案', '營運', '每日紀錄', '全域搜尋']
const CORE_NAV = DEFAULT_BOTTOM_NAV.slice(0, 4)

export function resolveShortcut(id) {
  return SHORTCUT_OPTIONS.find(item => item.id === id) || SHORTCUT_OPTIONS[0]
}

export function resolveBottomNav(page) {
  if (page === '待辦事項') page = '下一步'
  return BOTTOM_NAV_OPTIONS.find(item => item.page === page) || BOTTOM_NAV_OPTIONS[0]
}

export function normalizeBottomNav(items) {
  const valid = new Set(BOTTOM_NAV_OPTIONS.map(item => item.page))
  const next = [...new Set((Array.isArray(items) ? items : []).map(item => item === '待辦事項' ? '下一步' : item))]
    .filter(item => valid.has(item))
  // Upgrade old navigation once. Preserve the user's reorder after all four core entries exist.
  if (!CORE_NAV.every(item => next.includes(item))) return [...DEFAULT_BOTTOM_NAV]
  const result = next.filter(item => CORE_NAV.includes(item) || item === '全域搜尋')
  if (!result.includes('全域搜尋')) result.push('全域搜尋')
  return result.slice(0, 5)
}
