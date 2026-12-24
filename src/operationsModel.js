export const ACCOUNT_PREFIX = 'ops-account:'
export const DAY_PREFIX = 'ops-day:'
export const isOperationKey = key => typeof key === 'string' &&
  (key.startsWith(ACCOUNT_PREFIX) || key.startsWith(DAY_PREFIX))

export function taipeiDate(time = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(time))
  const part = type => parts.find(p => p.type === type)?.value
  return [part('year'), part('month'), part('day')].join('-')
}

export function previousDate(day) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

export const accountKey = id => ACCOUNT_PREFIX + id
export const dayKey = (id, day) => DAY_PREFIX + id + ':' + day

export function getOperations(rows = []) {
  const accounts = rows.filter(row => row.key?.startsWith(ACCOUNT_PREFIX))
  const reports = rows.filter(row => row.key?.startsWith(DAY_PREFIX))
  return { accounts, reports }
}

export function accountStatus(account, reports, today = taipeiDate()) {
  const history = reports.filter(r => r.accountId === account.id && r.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date))
  const byDate = new Map(history.map(r => [r.date, r]))
  const current = byDate.get(today)
  const lastPublished = history.find(r => r.status === 'published')?.date || null
  const start = account.startDate || today
  let pending = 0, confirmedMissed = 0
  // No retroactive obligation before an account starts tracking.
  if (account.active !== false) {
    for (let day = today; day >= start && pending < 36600; day = previousDate(day)) {
      const report = byDate.get(day)
      if (report?.status === 'published') break
      pending++
      if (report?.status === 'missed') confirmedMissed++
    }
  }
  const state = account.active === false ? 'paused'
    : current?.status === 'published' ? 'published'
      : current?.status === 'missed' ? 'missed' : 'pending'
  return { state, current, lastPublished, pending, confirmedMissed, history }
}

export const statusLabel = {
  paused: '暫停追蹤', published: '今日已更新', missed: '今日未更新', pending: '今日尚未確認',
}

export function streakLabel(status) {
  if (!status.pending) return ''
  return status.pending === status.confirmedMissed
    ? '連續 ' + status.pending + ' 日未更新'
    : '連續 ' + status.pending + ' 日尚未確認發布'
}

export const metricValue = value => Number.isFinite(value) && value >= 0 ? value.toLocaleString('zh-TW') : '—'

export function optionalNumber(value) {
  if (value === '' || value == null) return null
  const number = Number(value)
  return Number.isSafeInteger(number) && number >= 0 ? number : null
}

// Public observations are separate from legacy private/owner-only metrics.
export const PUBLIC_FIELDS = [
  ['posts', '公開貼文數'], ['reels', '公開 Reels 數'],
  ['followers', '粉絲數'], ['comments', '公開留言數'], ['reelViews', '公開 Reels 觀看數'],
  ['todayPosts', '今日公開貼文'], ['todayReels', '今日公開 Reels'],
]

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function cleanPublicSnapshot(draft, today) {
  const snapshot = Object.fromEntries(PUBLIC_FIELDS.map(([key]) => [key, optionalNumber(draft[key])]))
  const latestPostDate = draft.latestPostDate || null
  if (latestPostDate && (!validDate(latestPostDate) || latestPostDate > today)) throw new Error('最近公開發布日期無效。')
  const contentScope = String(draft.contentScope || '').trim()
  const commentsScope = String(draft.commentsScope || '').trim()
  const viewsScope = String(draft.viewsScope || '').trim()
  if ((snapshot.posts != null || snapshot.reels != null) && !contentScope) throw new Error('請說明貼文與 Reels 的查閱範圍。')
  if (snapshot.comments != null && !commentsScope) throw new Error('請說明留言數的統計範圍。')
  if (snapshot.reelViews != null && !viewsScope) throw new Error('請說明 Reels 觀看數的統計範圍。')
  return { ...snapshot, latestPostDate, contentScope, commentsScope, viewsScope }
}

const hasPublicData = report => {
  const snapshot = report.publicSnapshot
  return snapshot && (PUBLIC_FIELDS.some(([key]) => Number.isSafeInteger(snapshot[key]) && snapshot[key] >= 0)
    || validDate(snapshot.latestPostDate))
}

export function publicTracking(history, today) {
  const publicReports = history.filter(r => r.date <= today && hasPublicData(r))
    .sort((a, b) => b.date.localeCompare(a.date))
  const latestReport = publicReports[0]
  const latest = latestReport?.publicSnapshot || {}
  const currentFollowers = latest.followers
  const earlier = publicReports.find(r => r.date < latestReport?.date
    && Number.isSafeInteger(r.publicSnapshot.followers) && r.publicSnapshot.followers >= 0)
  const followerDelta = Number.isSafeInteger(currentFollowers) && currentFollowers >= 0 && earlier
    ? currentFollowers - earlier.publicSnapshot.followers : null
  const lastPostDate = publicReports.find(r => validDate(r.publicSnapshot.latestPostDate)
    && r.publicSnapshot.latestPostDate <= r.date)?.publicSnapshot.latestPostDate || null
  const daysSince = lastPostDate ? Math.round((Date.parse(today) - Date.parse(lastPostDate)) / 86400000) : null
  return { latest, latestReport, followerDelta, previousDate: earlier?.date || null, lastPostDate, daysSince }
}

export function signedMetric(value) {
  if (!Number.isSafeInteger(value)) return '—'
  return (value > 0 ? '+' : '') + value.toLocaleString('zh-TW')
}

export function publicProfileUrl(account) {
  const handle = String(account?.handle || '').trim()
  if (!handle) return null
  if (/^https?:\/\//i.test(handle)) {
    try { const url = new URL(handle); return url.protocol === 'https:' ? url.href : null } catch { return null }
  }
  const name = handle.replace(/^@/, '')
  if (!/^[\w.\-]+$/.test(name)) return null
  const base = { Instagram: 'https://www.instagram.com/', Facebook: 'https://www.facebook.com/',
    Threads: 'https://www.threads.net/@', YouTube: 'https://www.youtube.com/@', TikTok: 'https://www.tiktok.com/@' }[account.platform]
  return base ? base + encodeURIComponent(name) : null
}
