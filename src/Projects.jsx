import { useState } from 'react'
import Card from './ui/Card'
import Button from './ui/Button'
import SettingIcon from './SettingIcon'
import { ChevronRight, Plus, Search } from 'lucide-react'
import { PROJECT_STATES, CATEGORY_ICONS, filteredProjects, groupProjects, projectState } from './projectCatalog'

export function Projects({ projects, onEdit, onAdd }) {
  const [tab, setTab] = useState('未封存')
  const [query, setQuery] = useState('')
  const visible = filteredProjects(projects, tab, query)
  const groups = groupProjects(visible)
  return <div className="projects-page project-catalog">
    <div className="project-list-heading">
      <div><h2>專案目錄</h2><small>{filteredProjects(projects).length} 個未封存專案</small></div>
      <Button variant="primary" size="sm" icon={Plus} onClick={onAdd}>新增專案</Button>
    </div>
    <label className="catalog-search">
      <Search aria-hidden="true" />
      <input aria-label="搜尋專案" placeholder="搜尋專案、分類、負責人…" value={query} onChange={e => setQuery(e.target.value)} />
    </label>
    <div className="catalog-filters" role="group" aria-label="專案狀態">
      {['未封存', ...PROJECT_STATES].map(state => <button key={state} type="button"
        aria-pressed={tab === state} onClick={() => setTab(state)}>
        {state} <small>{filteredProjects(projects, state).length}</small>
      </button>)}
    </div>
    {groups.length ? groups.map(([category, items]) => <section className="catalog-group" key={category}>
      <h2 className="visual-section-heading"><SettingIcon name={CATEGORY_ICONS[category] || 'folder'} />{category}<small>{items.length} 個</small></h2>
      <div className="catalog-items">{items.map(project => <ProjectRow key={project.id} project={project}
        icon={CATEGORY_ICONS[category] || 'folder'} onEdit={onEdit} />)}</div>
    </section>) : <div className="project-empty">
      <strong>沒有符合的專案</strong><p>{query ? '試試其他關鍵字。' : '新增專案，或切換狀態。'}</p>
    </div>}
  </div>
}

function ProjectRow({ project, icon, onEdit }) {
  const state = projectState(project)
  const tone = { 籌備中: 'planned', 進行中: 'active', 待驗收: 'review', 暫停: 'paused', 已完成: 'done' }[state]
  return <Card as="button" interactive className="catalog-project-row" onClick={() => onEdit(project)}>
    <SettingIcon name={icon} size="large" />
    <div className="catalog-project-copy">
      <strong>{project.name}</strong>
      <span className="catalog-project-meta"><span className={'catalog-status ' + tone}>{state}</span>{project.manager || '未指定負責人'}</span>
      {project.current && <small>{project.current}</small>}
    </div>
    <ChevronRight aria-hidden="true" />
  </Card>
}
