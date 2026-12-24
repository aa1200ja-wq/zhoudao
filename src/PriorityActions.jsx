import { useState } from 'react'
import { ArrowUp, ArrowDown, ArrowUpToLine, Check, MoreHorizontal, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import Button from './ui/Button'
import VisualTabs from './ui/VisualTabs'
import { SettingLabel } from './SettingIcon'
import Todo from './Todo'
import { activePriority, splitInbox } from './priorityModel'
import { taipeiDate } from './operationsModel'

export default function PriorityActions({ items, onAdd, onUpdate, onDelete, onMove, onConvert }) {
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(null)
  const [selectedTab, setTab] = useState('active')
  const [menu, setMenu] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { priorities, legacy } = splitInbox(items)
  const tab = selectedTab === 'legacy' && !legacy.length ? 'active' : selectedTab
  const active = activePriority(priorities)
  const done = priorities.filter(item => item.completed).sort((a, b) => b.updatedAt - a.updatedAt)
  const visible = tab === 'done' ? done : active

  async function perform(action) {
    if (busy) return false
    setBusy(true)
    setError('')
    try { await action(); return true }
    catch { setError('無法儲存，請稍後重試。'); return false }
    finally { setBusy(false) }
  }

  async function submit(event) {
    event.preventDefault()
    if (!text.trim()) return
    const ok = await perform(() => editing
      ? onUpdate(editing, { text: text.trim() })
      : onAdd(text, true))
    if (ok) { setText(''); setEditing(null); setTab('active') }
  }

  const selectTab = value => { setTab(value); setMenu(null); setEditing(null); setText('') }
  const edit = item => { setEditing(item); setText(item.text); setTab('active'); setMenu(null) }

  return <div className="todo-page priority-page">
    <VisualTabs label="行動狀態" value={tab} onChange={selectTab} items={[
      { id: 'active', label: '待執行', icon: 'todo', count: active.length },
      { id: 'done', label: '已完成', icon: 'completed', count: done.length },
      ...(legacy.length ? [{ id: 'legacy', label: '原每日待辦', icon: 'today', count: legacy.length }] : []),
    ]} />
    {error && <p role="alert" className="management-hint">{error}</p>}
    {tab === 'legacy' && legacy.length > 0 ? <>
      <p className="management-hint">保留原每日待辦，可將單次工作移入優先清單。</p>
      <Todo items={legacy} onAdd={value => onAdd(value, false)} onUpdate={onUpdate} onDelete={onDelete}
        onConvert={onConvert} onPromote={async item => {
          const ok = await perform(() => onUpdate(item, {
            recurring: 'once', completed: false, completedDate: '', skippedDate: '', pinned: false,
          }))
          if (ok) selectTab('active')
        }} />
    </> : <>
      {tab !== 'done' && <form className="composer todo-composer" onSubmit={submit}>
        <textarea aria-label={editing ? '編輯行動' : '新增下一步'} value={text}
          onChange={event => setText(event.target.value)} rows={2}
          placeholder={editing ? '修改行動內容…' : '新增下一步要做的事…'} />
        <Button type="submit" variant="primary" icon={editing ? Pencil : Plus}
          disabled={busy || !text.trim()}>{editing ? '儲存' : '新增'}</Button>
        {editing && <Button type="button" onClick={() => { setEditing(null); setText('') }}>取消編輯</Button>}
      </form>}
      {visible.length ? <div className="todo-list">
        {visible.map((item, index) => <article key={item.id}
          className={'todo-item ' + (item.completed ? 'done' : index === 0 ? 'priority-first' : '')}>
          <button type="button" className={'todo-check ' + (item.completed ? 'checked' : '')}
            disabled={busy} aria-label={item.completed ? '恢復行動' : '完成行動'}
            onClick={() => perform(() => onUpdate(item, { completed: !item.completed,
              completedDate: item.completed ? '' : taipeiDate(), skippedDate: '' }))}>
            {item.completed && <Check aria-hidden="true" />}
          </button>
          <button type="button" className="todo-main" onClick={() => setMenu(menu === item.id ? null : item.id)}>
            <div className="todo-text-row"><p>{item.text}</p></div>
            <small><SettingLabel icon={item.completed ? 'completed' : 'next'}>
              {item.completed ? '已完成' : index === 0 ? '最優先的下一步' : '順序 ' + (index + 1)}
            </SettingLabel></small>
          </button>
          <button type="button" className="todo-more" aria-label="更多操作"
            aria-expanded={menu === item.id} onClick={() => setMenu(menu === item.id ? null : item.id)}>
            <MoreHorizontal aria-hidden="true" />
          </button>
          {menu === item.id && <div className="todo-menu management-menu">
            {!item.completed && <>
              {index > 0 && <button disabled={busy} onClick={() => { perform(() => onMove(item.id, 'first')); setMenu(null) }}><ArrowUpToLine />設為最優先</button>}
              {index > 0 && <button disabled={busy} onClick={() => { perform(() => onMove(item.id, -1)); setMenu(null) }}><ArrowUp />往前一位</button>}
              {index < active.length - 1 && <button disabled={busy} onClick={() => { perform(() => onMove(item.id, 1)); setMenu(null) }}><ArrowDown />往後一位</button>}
              <button onClick={() => edit(item)}><Pencil />編輯內容</button>
            </>}
            {item.completed && <button disabled={busy} onClick={() => { perform(() => onUpdate(item, { completed: false, completedDate: '' })); setMenu(null) }}><RotateCcw />恢復到清單</button>}
            <button className="danger" disabled={busy} onClick={() => {
              if (window.confirm('確定刪除這項行動？')) perform(() => onDelete(item.id))
              setMenu(null)
            }}><Trash2 />刪除行動</button>
          </div>}
        </article>)}
      </div> : <div className="todo-empty">
        <strong>{tab === 'done' ? '還沒有完成的行動' : '目前沒有待執行的行動'}</strong>
        <p>{tab === 'done' ? '完成後會保留在這裡。' : '新增行動後，清單第一項就是最優先的下一步。'}</p>
      </div>}
    </>}
  </div>
}
