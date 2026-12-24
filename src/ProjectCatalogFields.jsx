import { ExternalLink, Plus, Trash2 } from 'lucide-react'
import Button from './ui/Button'
import { SettingLabel } from './SettingIcon'
import { PROJECT_CATEGORIES, PROJECT_STATES, projectLinks, projectCategory, projectState } from './projectCatalog'

export function CatalogSummary({ project }) {
  const links = projectLinks(project)
  return <section className="catalog-detail-summary">
    <div className="catalog-detail-label"><SettingLabel icon="folder">分類</SettingLabel><strong>{projectCategory(project)}</strong></div>
    <div className="catalog-detail-label"><SettingLabel icon="assistant">負責人</SettingLabel><strong>{project.manager || '未指定'}</strong></div>
    <div className="catalog-detail-label"><SettingLabel icon="today">狀態</SettingLabel><strong>{projectState(project)}</strong></div>
    {links.length > 0 && <div className="catalog-links">
      {links.map((link, i) => <a key={i} href={link.url} target="_blank" rel="noopener noreferrer">
        <SettingLabel icon="link">{link.label}</SettingLabel><ExternalLink aria-hidden="true" />
      </a>)}
    </div>}
  </section>
}

export function CatalogFields({ draft, setDraft }) {
  const patch = (key, value) => setDraft(current => ({ ...current, [key]: value }))
  const links = Array.isArray(draft.links) ? draft.links : []
  function updateLink(index, field, value) {
    patch('links', links.map((link, i) => i === index ? { ...link, [field]: value } : link))
  }
  return <>
    <label><SettingLabel icon="folder">分類</SettingLabel>
      <input list="project-category-options" value={draft.category || ''} onChange={e => patch('category', e.target.value)} placeholder="例如：遊戲開發" />
      <datalist id="project-category-options">{PROJECT_CATEGORIES.map(item => <option key={item} value={item} />)}</datalist>
    </label>
    <label><SettingLabel icon="today">狀態</SettingLabel><select value={projectState(draft)} onChange={e => { const status = e.target.value; setDraft(current => ({ ...current, status, archived: status === '已完成' })) }}>
      {PROJECT_STATES.map(item => <option key={item}>{item}</option>)}
    </select></label>
    <label><SettingLabel icon="assistant">負責人</SettingLabel><input value={draft.manager || ''} onChange={e => patch('manager', e.target.value)} placeholder="小周、GPT、Dot、自己…" /></label>
    <details className="settings-card setting-accordion project-edit-detail">
      <summary><div><strong><SettingLabel icon="link">工作與成果連結</SettingLabel></strong><p>{links.length} 個連結</p></div><span className="accordion-chevron">⌄</span></summary>
      <div className="accordion-body project-edit-detail-body">
        {links.map((link, index) => <div key={index} className="catalog-link-editor">
          <label>連結名稱<input value={link.label || ''} onChange={e => updateLink(index, 'label', e.target.value)} placeholder="例如：GPT 對話" /></label>
          <label>網址<input type="url" value={link.url || ''} onChange={e => updateLink(index, 'url', e.target.value)} placeholder="https://…" /></label>
          <Button variant="danger" size="sm" icon={Trash2} onClick={() => patch('links', links.filter((_, i) => i !== index))}>移除連結</Button>
        </div>)}
        <Button variant="secondary" full icon={Plus} onClick={() => patch('links', [...links, { label: '', url: '' }])}>新增工作連結</Button>
      </div>
    </details>
  </>
}
