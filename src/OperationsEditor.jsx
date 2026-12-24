import { useState } from 'react'
import Button from './ui/Button'
import Sheet from './ui/Sheet'
import { SettingLabel } from './SettingIcon'
import { accountKey, dayKey, optionalNumber } from './operationsModel'
import { Save } from 'lucide-react'

export function AccountEditor({ account, today, onClose, onSave }) {
  const [draft, setDraft] = useState({ name: '', platform: 'Instagram', handle: '', manager: '自行管理', active: true, ...account })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const patch = (field, value) => setDraft(current => ({ ...current, [field]: value }))
  async function save() {
    setBusy(true); setError('')
    try {
      const id = account.id || crypto.randomUUID()
      await onSave({ ...draft, id, key: accountKey(id), name: draft.name.trim(),
        handle: draft.handle.trim(), startDate: account.active === false && draft.active ? today : account.startDate || today })
    } catch (err) { setError(err.message || '儲存失敗') } finally { setBusy(false) }
  }
  return <Sheet title={account.id ? '編輯營運帳號' : '新增營運帳號'} onClose={onClose}>
    <label><SettingLabel icon="name">帳號名稱</SettingLabel><input value={draft.name} onChange={e => patch('name', e.target.value)} /></label>
    <label><SettingLabel icon="operations">平台</SettingLabel><select value={draft.platform} onChange={e => patch('platform', e.target.value)}>
      {['Instagram','Facebook','Threads','YouTube','TikTok','其他'].map(value => <option key={value}>{value}</option>)}
    </select></label>
    <label><SettingLabel icon="link">帳號代稱／網址（選填）</SettingLabel><input value={draft.handle} onChange={e => patch('handle', e.target.value)} /></label>
    <label><SettingLabel icon="assistant">負責人</SettingLabel><input value={draft.manager} onChange={e => patch('manager', e.target.value)} /></label>
    <div className="setting-row"><SettingLabel icon="today">每日追蹤</SettingLabel><button className={'switch ' + (draft.active ? 'on' : '')} role="switch" aria-checked={draft.active} aria-label="每日追蹤" onClick={() => patch('active', !draft.active)}><span /></button></div>
    {error && <p role="alert">{error}</p>}
    <Button variant="primary" full icon={Save} disabled={busy || !draft.name.trim()} onClick={save}>儲存帳號</Button>
  </Sheet>
}

const fields = [
  ['posts','今日貼文'], ['reels','今日 Reels'], ['views','今日觀看次數'],
  ['totalPosts','累計貼文'], ['totalReels','累計 Reels'],
]

export function ReportEditor({ account, report, today, onSave, onClose }) {
  const [draft, setDraft] = useState({ status: 'pending', source: '本人回報', note: '', ...report })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const patch = (field, value) => setDraft(current => ({ ...current, [field]: value }))
  async function save() {
    setBusy(true); setError('')
    try {
      const values = Object.fromEntries(fields.map(([key]) => [key, optionalNumber(draft[key])]))
      if (draft.status === 'missed' && (values.posts > 0 || values.reels > 0)) throw new Error('已填寫發布篇數，狀態不能是未更新。')
      await onSave({ ...draft, ...values, key: dayKey(account.id, today), accountId: account.id, date: today, checkedAt: Date.now() })
    } catch (err) { setError(err.message || '儲存失敗') } finally { setBusy(false) }
  }
  return <Sheet title={'確認 ' + account.name + '・' + today} onClose={onClose}>
    <label>發布狀態<select value={draft.status} onChange={e => patch('status', e.target.value)}>
      <option value="pending">尚未確認</option><option value="published">已更新</option><option value="missed">確認未更新</option>
    </select></label>
    <p className="ops-data-note">數據未知請留空；不要填 0 取代未知數字。</p>
    <div className="ops-report-fields">
      {fields.map(([key, label]) => <label key={key}>{label}<input type="number" min="0" step="1" value={draft[key] ?? ''} onChange={e => patch(key, e.target.value)} /></label>)}
    </div>
    <label>累計數據範圍<input value={draft.totalScope || ''} onChange={e => patch('totalScope', e.target.value)} placeholder="例如：自 12/17 起" /></label>
    <label>查核來源<input value={draft.source} onChange={e => patch('source', e.target.value)} /></label>
    <label>備註<textarea value={draft.note} onChange={e => patch('note', e.target.value)} /></label>
    {error && <p role="alert">{error}</p>}
    <Button variant="primary" full icon={Save} disabled={busy} onClick={save}>儲存紀錄</Button>
  </Sheet>
}
