import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accountStatus, streakLabel, taipeiDate, dayKey, getOperations, metricValue } from '../src/operationsModel.js'
import { normalizeBottomNav } from '../src/navigation.js'
import { isSyncedSetting } from '../src/cloud/collections.js'

const account = { id: 'a', key: 'ops-account:a', name: '測試帳號', startDate: '2026-12-21', active: true }
const report = (date, status) => ({ key: dayKey('a', date), accountId: 'a', date, status })

test('Taiwan date resets at midnight independent of device timezone', () => {
  assert.equal(taipeiDate('2026-12-23T15:59:59Z'), '2026-12-23')
  assert.equal(taipeiDate('2026-12-23T16:00:00Z'), '2026-12-24')
})

test('unknown dates are not falsely marked unpublished', () => {
  const s = accountStatus(account, [report('2026-12-22', 'published'), report('2026-12-23', 'missed')], '2026-12-24')
  assert.equal(s.state, 'pending')
  assert.equal(s.pending, 2)
  assert.equal(s.confirmedMissed, 1)
  assert.equal(streakLabel(s), '連續 2 日尚未確認發布')
})

test('confirmed missing days and published today have correct distinct statuses', () => {
  const records = [report('2026-12-22', 'published'), report('2026-12-23', 'missed'), report('2026-12-24', 'missed')]
  const s = accountStatus(account, records, '2026-12-24')
  assert.equal(s.state, 'missed')
  assert.equal(streakLabel(s), '連續 2 日未更新')
  const updated = accountStatus(account, [records[0], records[1], report('2026-12-24','published')], '2026-12-24')
  assert.equal(updated.state, 'published')
  assert.equal(updated.pending, 0)
  assert.equal(updated.lastPublished, '2026-12-24')
})

test('paused accounts are excluded and new tracking does not invent historical days', () => {
  assert.equal(accountStatus({...account, active: false}, [], '2026-12-24').pending, 0)
  assert.equal(accountStatus({...account, startDate: '2026-12-24'}, [], '2026-12-24').pending, 1)
})

test('operations use independently synced keys; private owner and sync metadata remain excluded', () => {
  const day = report('2026-12-24', 'pending')
  assert.deepEqual(getOperations([account, day, { key: 'assistant' }]), { accounts: [account], reports: [day] })
  assert.equal(isSyncedSetting(account.key), true)
  assert.equal(isSyncedSetting(day.key), true)
  assert.equal(isSyncedSetting('cloudOwner'), false)
  assert.equal(isSyncedSetting('syncState'), false)
  assert.equal(metricValue(null), '—')
  assert.equal(metricValue(0), '0')
})

test('old five-tab layouts migrate to operations and preserve remaining order', () => {
  assert.deepEqual(normalizeBottomNav(['圖庫','待辦事項','專案','全域搜尋','作品集']), ['營運','圖庫','待辦事項','專案','全域搜尋'])
  assert.deepEqual(normalizeBottomNav(['圖庫','營運','專案','搜尋','待辦事項']), ['圖庫','營運','專案','待辦事項','全域搜尋'])
})

test('public snapshot metrics require scope and preserve unknown numbers', async () => {
  const { cleanPublicSnapshot } = await import('../src/operationsModel.js')
  const snap = cleanPublicSnapshot({ posts: '4', reels: '2', followers: '', comments: '0', contentScope: '全部可見', commentsScope: '最近 3 則', latestPostDate: '2026-12-23' }, '2026-12-24')
  assert.equal(snap.posts, 4)
  assert.equal(snap.reels, 2)
  assert.equal(snap.followers, null)
  assert.equal(snap.comments, 0)
  assert.equal(snap.reelViews, null)
  assert.throws(() => cleanPublicSnapshot({ comments: 8 }, '2026-12-24'), /統計範圍/)
  assert.throws(() => cleanPublicSnapshot({ posts: 1 }, '2026-12-24'), /查閱範圍/)
  assert.throws(() => cleanPublicSnapshot({ latestPostDate: '2026-12-25' }, '2026-12-24'), /日期無效/)
})

test('public follower growth uses two dated observations; private metrics are not reused', async () => {
  const { publicTracking, signedMetric } = await import('../src/operationsModel.js')
  const history = [
    { ...report('2026-12-24','published'), publicSnapshot: { followers: 112, latestPostDate: '2026-12-23', posts: 6, reels: 2 } },
    { ...report('2026-12-23','pending'), followers: 1000, views: 3456 },
    { ...report('2026-12-22','missed'), publicSnapshot: { followers: 115 } },
  ]
  const tracking = publicTracking(history, '2026-12-24')
  assert.equal(tracking.followerDelta, -3)
  assert.equal(tracking.previousDate, '2026-12-22')
  assert.equal(tracking.daysSince, 1)
  assert.equal(tracking.latest.reelViews, undefined)
  assert.equal(signedMetric(-3), '-3')
  assert.equal(signedMetric(0), '0')
  assert.equal(signedMetric(null), '—')
  assert.equal(publicTracking([history[0]], '2026-12-24').followerDelta, null)
  assert.deepEqual(publicTracking([history[1]], '2026-12-24').latest, {})
})

test('public profiles open only safe links and valid handles', async () => {
  const { publicProfileUrl } = await import('../src/operationsModel.js')
  assert.equal(publicProfileUrl({platform:'Instagram', handle:'@mrgc.ft'}), 'https://www.instagram.com/mrgc.ft')
  assert.equal(publicProfileUrl({platform:'Instagram', handle:'javascript:alert(1)'}), null)
  assert.equal(publicProfileUrl({platform:'Instagram', handle:''}), null)
  assert.equal(publicProfileUrl({platform:'其他', handle:'https://example.com/profile'}), 'https://example.com/profile')
})
