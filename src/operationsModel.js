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
