import { useState } from 'react'
import { PanelsTopLeft, Pencil, Plus, Save, Trash2, ArrowUpRight, Globe } from 'lucide-react'
import Button from './ui/Button'
import Card from './ui/Card'
import Sheet from './ui/Sheet'
import SettingIcon, { SettingLabel } from './SettingIcon'

export default function Portfolio({ items, onSave, onDelete }) {
  const [editing, setEditing] = useState(null)

  return <div className="portfolio-page">
    <div className="portfolio-toolbar">
      <div className="portfolio-heading">
        <SettingIcon name="portfolio" size="large" />
        <div><strong>已上線作品</strong><p>{items.length} 件作品</p></div>
      </div>
      <Button variant="primary" size="sm" icon={Plus} onClick={() => setEditing(emptyItem())}>
        新增
      </Button>
    </div>

    {items.length ? <div className="portfolio-grid">
      {items.map(item => <Card as="article" className="portfolio-card" key={item.id}>
        <button className="portfolio-open" onClick={() => openUrl(item.url)}>
          <div className={'portfolio-thumb ' + (!item.image ? 'no-image' : '')}>
            {item.image ? <img src={item.image} alt={item.title} /> : <Globe aria-hidden="true" />}
            <span className="portfolio-link-icon"><ArrowUpRight aria-hidden="true" /></span>
          </div>
          <div className="portfolio-copy">
            <strong>{item.title}</strong>
            <small title={item.url}><Globe aria-hidden="true" />{displayDomain(item.url)}</small>
          </div>
        </button>
        <div className="portfolio-actions">
          <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(item)}>編輯</Button>
          <Button variant="danger" size="sm" icon={Trash2} onClick={() => onDelete(item.id)}>刪除</Button>
        </div>
      </Card>)}
    </div> : <div className="portfolio-empty">
      <PanelsTopLeft aria-hidden="true" />
      <strong>還沒有作品</strong>
      <p>把已上線的 PWA 或網站加進來，之後可以直接點開。</p>
    </div>}

    {editing && <PortfolioEditor
      item={editing}
      onClose={() => setEditing(null)}
      onSave={async item => {
        await onSave(item)
        setEditing(null)
      }}
    />}
  </div>
}

function PortfolioEditor({ item, onClose, onSave }) {
  const [draft, setDraft] = useState(item)

  async function chooseImage(file) {
    if (!file) return
    setDraft({ ...draft, image: await toDataUrl(file) })
  }

  return <Sheet title={draft.id ? '編輯作品' : '新增作品'} onClose={onClose}>
    <label><SettingLabel icon="name">名稱</SettingLabel><input value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
    <label><SettingLabel icon="link">網址</SettingLabel><input value={draft.url} onChange={e => setDraft({ ...draft, url: e.target.value })} placeholder="https://..." /></label>
    <label className="upload"><SettingLabel icon="background">選擇縮圖</SettingLabel><input type="file" accept="image/*" onChange={e => chooseImage(e.target.files?.[0])} /></label>
    {draft.image && <img className="preview" src={draft.image} alt="作品縮圖預覽" />}
    <Button
      variant="primary"
      full
      icon={Save}
      disabled={!draft.title.trim() || !draft.url.trim()}
      onClick={() => onSave({ ...draft, url: normalizeUrl(draft.url) })}
    >儲存作品</Button>
  </Sheet>
}

function emptyItem() {
  return { title: '', url: '', image: '' }
}

function normalizeUrl(url) {
  const value = url.trim()
  return /^https?:\/\//i.test(value) ? value : 'https://' + value
}

function displayDomain(url) {
  try { return new URL(normalizeUrl(url)).hostname } catch { return url }
}

function openUrl(url) {
  window.open(normalizeUrl(url), '_blank', 'noopener,noreferrer')
}

function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}