import { useState } from 'react'
import Button from './ui/Button'
import Sheet from './ui/Sheet'
import { SettingLabel } from './SettingIcon'
import { accountKey, dayKey, PUBLIC_FIELDS, cleanPublicSnapshot } from './operationsModel'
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
    <label><SettingLabel icon="link">公開帳號代稱／網址</SettingLabel><input value={draft.handle} onChange={e => patch('handle', e.target.value)} /></label>
    <label><SettingLabel icon="assistant">負責人</SettingLabel><input value={draft.manager} onChange={e => patch('manager', e.target.value)} /></label>
    <div className="setting-row"><SettingLabel icon="today">每日追蹤</SettingLabel><button className={'switch ' + (draft.active ? 'on' : '')} role="switch" aria-checked={draft.active} aria-label="每日追蹤" onClick={() => patch('active', !draft.active)}><span /></button></div>
    {error && <p role="alert">{error}</p>}
    <Button variant="primary" full icon={Save} disabled={busy || !draft.name.trim()} onClick={save}>儲存帳號</Button>
  </Sheet>
}

export function ReportEditor({ account, report, today, onSave, onClose }) {
  const [draft, setDraft] = useState({ status: 'pending', note: '', ...report, publicSnapshot: report?.publicSnapshot || {} })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const patch = (field, value) => setDraft(current => ({ ...current, [field]: value }))
  const patchSnapshot = (key, value) => setDraft(current => ({ ...current, publicSnapshot: { ...current.publicSnapshot, [key]: value } }))
  async function save() {
    setBusy(true); setError('')
    try {
      const snapshot = cleanPublicSnapshot(draft.publicSnapshot, today)
      const proof = snapshot.latestPostDate === today || snapshot.todayPosts > 0 || snapshot.todayReels > 0
      if (draft.status === 'missed' && proof) throw new Error('已有今日公開發布資料，不能標記未更新。')
      await onSave({ ...draft, status: proof ? 'published' : draft.status, publicSnapshot: snapshot, source: '公開資料查核', key: dayKey(account.id, today), accountId: account.id, date: today, checkedAt: Date.now() })
    } catch (err) { setError(err.message || '儲存失敗') } finally { setBusy(false) }
  }
  return <Sheet title={'公開資料查核・' + account.name} onClose={onClose}>
    <label>發布狀態<select value={draft.status} onChange={e => patch('status', e.target.value)}>
      <option value="pending">尚未確認</option><option value="published">已更新</option><option value="missed">確認未更新</option>
    </select></label>
    <p className="ops-data-note">{today}・只填公開看得到的確切數字，不可見或僅顯示約數請留空。</p>
    <div className="ops-report-fields">
      {PUBLIC_FIELDS.map(([key, label]) => <label key={key}>{label}<input type="number" min="0" step="1" value={draft.publicSnapshot[key] ?? ''} onChange={e => patchSnapshot(key, e.target.value)} /></label>)}
    </div>
    <label>最近公開發布日期<input type="date" max={today} value={draft.publicSnapshot.latestPostDate || ''} onChange={e => patchSnapshot('latestPostDate', e.target.value)} /></label>
    <label>貼文與 Reels 查閱範圍<input value={draft.publicSnapshot.contentScope || ''} onChange={e => patchSnapshot('contentScope', e.target.value)} placeholder="例如：全部可見貼文／僅最近 10 則" /></label>
    <label>留言統計範圍<input value={draft.publicSnapshot.commentsScope || ''} onChange={e => patchSnapshot('commentsScope', e.target.value)} placeholder="例如：最新 3 則貼文" /></label>
    <label>觀看數統計範圍<input value={draft.publicSnapshot.viewsScope || ''} onChange={e => patchSnapshot('viewsScope', e.target.value)} placeholder="例如：最新 3 則 Reels 累計" /></label>
    <label>備註<textarea value={draft.note} onChange={e => patch('note', e.target.value)} /></label>
    {error && <p role="alert">{error}</p>}
    <Button variant="primary" full icon={Save} disabled={busy} onClick={save}>儲存紀錄</Button>
  </Sheet>
}
