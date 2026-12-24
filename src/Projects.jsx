import { useState } from 'react'
import Card from './ui/Card'
import Button from './ui/Button'
import VisualTabs from './ui/VisualTabs'
import SettingIcon, { SettingLabel } from './SettingIcon'
import { ChevronRight, Plus } from 'lucide-react'

export function Projects({ projects, onEdit, onAdd }) {
  const [tab, setTab] = useState('active')
  const active = projects.filter(project => !isArchived(project))
  const archived = projects.filter(isArchived)
  const visible = tab === 'archived' ? archived : active

  return <div className="projects-page">
    <VisualTabs label="專案狀態" value={tab} onChange={setTab} items={[
      { id: 'active', label: '進行中', icon: 'project', count: active.length },
      { id: 'archived', label: '已完成', icon: 'archive', count: archived.length },
    ]} />
    <section className="project-list-section">
      <div className="project-list-heading">
        <h2>{tab === 'archived' ? '已完成／封存' : '進行中專案'}</h2>
        <Button variant="primary" size="sm" icon={Plus} onClick={onAdd}>新增專案</Button>
      </div>

      {visible.length ? <div className="stack project-card-stack">
        {visible.map(project => (
          <ProjectCard key={project.id} project={project} onEdit={onEdit} />
        ))}
      </div> : <div className="project-empty">
        <strong>{tab === 'archived' ? '目前沒有完成專案' : '目前沒有進行中專案'}</strong>
        <p>{tab === 'archived' ? '完成後的專案會保留在這裡。' : '新增一個專案開始記錄。'}</p>
      </div>}
    </section>
  </div>
}

function ProjectCard({ project, onEdit }) {
  const archived = isArchived(project)
  const progress = Math.max(0, Math.min(100, Number(project.progress) || 0))

  return <Card as="button" interactive className="project-card" onClick={() => onEdit(project)}>
    <div className="project-card-top">
      <SettingIcon name={archived ? 'archive' : 'project'} size="large" />
      <div>
        <span className="project-status-badge">{archived ? '已完成' : (project.status || '進行中')}</span>
        <strong>{project.name}</strong>
      </div>
      <ChevronRight className="project-card-arrow" aria-hidden="true" />
    </div>

    <div className="project-progress-row">
      <span>進度</span>
      <strong>{progress}%</strong>
    </div>
    <div className="progress project-card-progress" role="progressbar" aria-label="專案進度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
      <i style={{ width: progress + '%' }} />
    </div>

    <div className="project-card-copy">
      <div>
        <small><SettingLabel icon="today">目前</SettingLabel></small>
        <p>{project.current || '尚未填寫'}</p>
      </div>
      <div className="project-next-block">
        <small><SettingLabel icon="next">下一步</SettingLabel></small>
        <p>{archived ? '已封存，可隨時查看' : (project.next || '尚未填寫')}</p>
      </div>
    </div>
  </Card>
}

function isArchived(project) {
  return Boolean(project.archived)
    || String(project.status || '').includes('完成')
    || String(project.status || '').includes('封存')
}
