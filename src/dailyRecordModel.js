import { taipeiDate, validDate } from './operationsModel.js'

export const DAILY_RECORD_PREFIX = 'daily-record:'
export const isDailyRecordKey = key => typeof key === 'string' && key.startsWith(DAILY_RECORD_PREFIX)
export const DAILY_CATEGORIES = ['飲食', '運動', '心得', '其他']

export const journalEntries = (rows, date) => rows.filter(row => isDailyRecordKey(row.key) && row.date === date)
  .sort((a, b) => (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0))

export function makeJournalRecord(draft, now = Date.now(), id = crypto.randomUUID()) {
  const text = String(draft.text || '').trim()
  const date = draft.date || taipeiDate(now)
  if (!text) throw new Error('請輸入紀錄內容。')
  if (!validDate(date) || date > taipeiDate(now)) throw new Error('請選擇有效日期。')
  if (!DAILY_CATEGORIES.includes(draft.category)) throw new Error('請選擇紀錄分類。')
  return { key: DAILY_RECORD_PREFIX + id, id, category: draft.category,
    text, date, createdAt: draft.createdAt || now, updatedAt: now }
}
