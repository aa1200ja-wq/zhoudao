import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import Button from './ui/Button'
import Card from './ui/Card'
import { SettingLabel } from './SettingIcon'
import { DAILY_CATEGORIES, journalEntries } from './dailyRecordModel'
import { taipeiDate } from './operationsModel'

export default function DailyJournal({ records, onSave, onDelete, initialDate }) {
  const today = taipeiDate()
  const [date, setDate] = useState(initialDate || today)
  const [category, setCategory] = useState('飲食')
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const entries = journalEntries(records, date)
  const history = [...new Set(records.map(row => row.date))].sort().reverse()

  function clear() { setText(''); setEditing(null); setError('') }
  function selectDate(value) { if (value) { setDate(value); clear() } }
  async function submit(event) {
    event.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    setError('')
    try { await onSave({ ...editing, text, category, date }); clear() }
    catch (err) { setError(err.message || '儲存失敗。') }
    finally { setBusy(false) }
  }

  async function remove(record) {
    if (!window.confirm('確定刪除這筆紀錄？') || busy) return
    setBusy(true)
    try { await onDelete(record.key); if (editing?.key === record.key) clear() }
    catch { setError('刪除失敗，請稍後重試。') }
    finally { setBusy(false) }
  }

  return <div className="todo-page journal-page">
    <Card className="journal-date">
      <label>日期<input type="date" aria-label="紀錄日期" value={date} max={today}
        onChange={event => selectDate(event.target.value)} /></label>
      <Button size="sm" onClick={() => selectDate(today)}>今天</Button>
    </Card>
    <Card as="form" className="journal-form" onSubmit={submit}>
      <label>分類<select value={category} onChange={event => setCategory(event.target.value)}>
        {DAILY_CATEGORIES.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>內容<textarea rows={3} value={text} onChange={event => setText(event.target.value)}
        placeholder={category === '飲食' ? '今天吃了什麼？' : category === '運動' ? '今天做了哪些運動？' : '記下今天想保留的事…'} /></label>
      <div className="journal-actions">
        <Button variant="primary" icon={editing ? Pencil : Plus} type="submit" disabled={busy || !text.trim()}>
          {editing ? '儲存修改' : '新增紀錄'}
        </Button>
        {editing && <Button type="button" onClick={clear}>取消</Button>}
      </div>
    </Card>
    {error && <p role="alert" className="management-hint">{error}</p>}
    <h2 className="visual-section-heading">當日紀錄 <small>{entries.length} 筆</small></h2>
    {entries.length ? <div className="todo-list">
      {entries.map(record => <Card className="journal-entry" key={record.key}>
        <div><SettingLabel icon={record.category === '運動' ? 'breathing' : 'draft'}>{record.category}</SettingLabel>
          <small>{new Date(record.createdAt || record.updatedAt).toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit' })}</small></div>
        <p>{record.text}</p>
        <div className="journal-actions">
          <Button type="button" size="sm" icon={Pencil} onClick={() => { setEditing(record); setCategory(record.category); setText(record.text); setError('') }}>編輯</Button>
          <Button type="button" size="sm" icon={Trash2} onClick={() => remove(record)} disabled={busy}>刪除</Button>
        </div>
      </Card>)}
    </div> : <div className="todo-empty"><strong>這天還沒有紀錄</strong><p>可隨時記錄飲食、運動與其他生活事項。</p></div>}
    {!!history.length && <Card className="journal-date">
      <label>查看歷史紀錄<select value={history.includes(date) ? date : ''} onChange={event => selectDate(event.target.value)}>
        <option value="">選擇日期</option>
        {history.map(day => <option key={day}>{day}</option>)}
      </select></label>
    </Card>}
  </div>
}
