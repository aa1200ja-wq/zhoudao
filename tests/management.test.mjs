import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { activePriority, createPriority, reorderPriority, splitInbox } from '../src/priorityModel.js'
import { journalEntries, makeJournalRecord } from '../src/dailyRecordModel.js'
import { normalizeBottomNav, DEFAULT_BOTTOM_NAV, resolveShortcut } from '../src/navigation.js'
import { isSyncedSetting } from '../src/cloud/collections.js'

const now = Date.parse('2026-12-24T07:00:00Z')
const first = createPriority('第一件', [], now, 'one')
const second = createPriority('第二件', [first], now + 1, 'two')
const third = createPriority('第三件', [first, second], now + 2, 'three')
const legacy = { id: 'legacy', text: '原每日事項', recurring: 'daily' }

test('priority order is independent of legacy recurring tasks and updates', () => {
  const items = [third, legacy, { ...first, updatedAt: now + 10 }, second]
  assert.deepEqual(activePriority(items).map(x => x.id), ['one','two','three'])
  assert.deepEqual(splitInbox(items).legacy, [legacy])
  assert.equal(first.priorityRank, 0)
  assert.equal(third.priorityRank, 2)
  const changed = reorderPriority(items, 'three', 'first')
  const moved = items.map(item => changed.find(x => x.id === item.id) || item)
  assert.deepEqual(activePriority(moved).map(x => x.id), ['three','one','two'])
  assert.deepEqual(activePriority(moved.map(item => item.id === 'three' ? { ...item, completed: true, completedDate: '2026-12-20' } : item)).map(x => x.id), ['one','two'])
  assert.deepEqual(reorderPriority(items, 'one', -1), [])
})

test('daily entries are separate settings keys, validate dates and preserve old collection', () => {
  const row = makeJournalRecord({ date: '2026-12-24', category: '飲食', text: '早餐紀錄' }, now, 'entry')
  assert.equal(row.key, 'daily-record:entry')
  assert.equal(isSyncedSetting(row.key), true)
  assert.equal(isSyncedSetting('cloudOwner'), false)
  assert.equal(journalEntries([row, {...row, key:'ops-day:foo', text:'not journal'}], '2026-12-24').length, 1)
  assert.equal(journalEntries([row], '2026-12-23').length, 0)
  assert.throws(() => makeJournalRecord({ date: '2026-12-25', category: '運動', text: '測試' }, now))
  assert.throws(() => makeJournalRecord({ date: '2026-12-24', category: '其他', text: ' ' }, now))
})

test('legacy navigation gets the new five positions; configured new order is retained', () => {
  assert.deepEqual(normalizeBottomNav(['營運','待辦事項','專案','圖庫','全域搜尋']), DEFAULT_BOTTOM_NAV)
  const custom = ['專案','每日紀錄','營運','下一步','全域搜尋']
  assert.deepEqual(normalizeBottomNav(custom), custom)
  assert.equal(resolveShortcut('todo').page, '下一步')
  assert.equal(resolveShortcut('quick').page, '每日紀錄')
  assert.equal(resolveShortcut('prompt').page, '圖庫')
})

let server, PriorityActions, DailyJournal
before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  PriorityActions = (await server.ssrLoadModule('/src/PriorityActions.jsx')).default
  DailyJournal = (await server.ssrLoadModule('/src/DailyJournal.jsx')).default
})
after(async () => { await server?.close() })

test('priority page shows one most important item, counts completion, and retains legacy entry', () => {
  const html = renderToStaticMarkup(React.createElement(PriorityActions, { items: [third, legacy, first, { ...second, completed: true }] }))
  assert.equal((html.match(/最優先的下一步/g) || []).length, 1)
  assert.ok(html.indexOf('第一件') < html.indexOf('第三件'))
  assert.ok(html.includes('原每日待辦'))
  assert.ok(!html.includes('第二件'))
})

test('daily journal displays selected day and actual content without invented data', () => {
  const row = makeJournalRecord({ date: '2026-12-24', category: '運動', text: '運動紀錄' }, now, 'entry')
  const html = renderToStaticMarkup(React.createElement(DailyJournal, { records: [row], initialDate: row.date }))
  assert.ok(html.includes('飲食'))
  assert.ok(html.includes('運動紀錄'))
  assert.ok(html.includes('2026-12-24'))
  assert.ok(html.includes('編輯'))
  assert.ok(html.includes('刪除'))
})
