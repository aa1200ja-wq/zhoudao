import { useState } from 'react'
import { Archive, ArchiveRestore, Pencil, Save } from 'lucide-react'
import Button from './ui/Button'
import Sheet from './ui/Sheet'
import SettingIcon, { SettingLabel } from './SettingIcon'

export function ProjectModal({ project, onClose, onSave, onArchive }) {
  const [editing, setEditing] = useState(!project.id)
  const [draft, setDraft] = useState(project)
  if (!editing) {
    return <Sheet title="專案續接" onClose={onClose}>
      <div className="project-accordion-stack">
        <ProjectInfoAccordion
          icon="project"
          label="項目名稱"
          value={project.name || '尚未填寫'}
        >
          <p><strong>狀態：</strong>{project.status || '尚未填寫'}</p>
          <p><strong>進度：</strong>{project.progress ?? 0}%</p>
          <progress className="project-detail-progress" max={100} value={project.progress || 0} aria-label="專案進度" />
          <p><strong>最後更新：</strong>{project.updatedAt ? formatTime(project.updatedAt) : '尚無紀錄'}</p>
        </ProjectInfoAccordion>

        <ProjectInfoAccordion
          icon="today"
          label="目前步驟"
          value={project.current || '尚未填寫'}
        >
          <p><strong>目前步驟：</strong>{project.currentStepDetail || project.current || '尚未填寫'}</p>
          <p><strong>本次要做：</strong>{project.currentTask || project.current || '尚未填寫'}</p>
        </ProjectInfoAccordion>

        <ProjectInfoAccordion
          icon="next"
          label="下一步"
          value={project.next || '尚未填寫'}
        >
          <p><strong>下一步：</strong>{project.nextDetail || project.next || '尚未填寫詳細內容'}</p>
        </ProjectInfoAccordion>

        <ProjectInfoAccordion
          icon="draft"
          label="我的草稿"
          value={project.draft || '目前沒有草稿'}
        >
          <p>{project.draft || '目前沒有補充內容。'}</p>
        </ProjectInfoAccordion>

        <ProjectInfoAccordion
          icon="flow"
          label="專案流程表"
          value="步驟、目前進度與下一步"
        >
          <section className="project-flow-section">
            <h3>【專案流程表】</h3>
            <pre>{project.flowText || buildFallbackFlow(project)}</pre>
          </section>
          <section className="project-detail-status">
            <p><strong>目前步驟：</strong>{project.currentStepDetail || project.current || '尚未填寫'}</p>
            <p><strong>本次要做：</strong>{project.currentTask || project.current || '尚未填寫'}</p>
            <p><strong>下一步：</strong>{project.nextDetail || project.next || '尚未填寫'}</p>
          </section>
        </ProjectInfoAccordion>

        <ProjectInfoAccordion
          icon="details"
          label="專案詳細資料"
          value="README 式架構與版本紀錄"
        >
          <section className="project-readme-section">
            <h3>目前大架構</h3>
            <pre>{project.architectureText || '尚未建立專案架構摘要。'}</pre>
          </section>
          <section className="project-readme-section">
            <h3>版本變更紀錄</h3>
            <pre>{project.changelogText || '尚未建立版本變更紀錄。'}</pre>
          </section>
        </ProjectInfoAccordion>
      </div>

      <div className="project-modal-actions">
        <Button variant="secondary" full icon={Pencil} onClick={() => setEditing(true)}>
          編輯專案資料
        </Button>
        <Button
          variant={isArchived(project) ? 'secondary' : 'primary'}
          full
          icon={isArchived(project) ? ArchiveRestore : Archive}
          onClick={() => onArchive(project, !isArchived(project))}
        >
          {isArchived(project) ? '恢復進行中' : '標記完成並封存'}
        </Button>
      </div>
    </Sheet>
  }

  return <Sheet title={project.id ? '編輯專案' : '新增專案'} onClose={onClose}>
    <label><SettingLabel icon="project">項目名稱</SettingLabel><input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
    <label><SettingLabel icon="today">目前步驟</SettingLabel><textarea value={draft.current} onChange={e => setDraft({ ...draft, current: e.target.value })} /></label>
    <label><SettingLabel icon="next">下一步</SettingLabel><textarea value={draft.next} onChange={e => setDraft({ ...draft, next: e.target.value })} /></label>
    <label><SettingLabel icon="draft">我的草稿</SettingLabel><textarea value={draft.draft} onChange={e => setDraft({ ...draft, draft: e.target.value })} /></label>
    <details className="settings-card setting-accordion project-edit-detail">
      <summary>
        <div>
          <strong><SettingLabel icon="flow">專案流程表</SettingLabel></strong>
          <p>步驟、目前進度、本次要做與下一步。</p>
        </div>
        <span className="accordion-chevron">⌄</span>
      </summary>
      <div className="accordion-body project-edit-detail-body">
        <label>流程表
          <textarea
            className="flow-editor"
            value={draft.flowText || ''}
            onChange={e => setDraft({ ...draft, flowText: e.target.value })}
            placeholder={'☑ 步驟1：…\n☑ 步驟2：…\n□ 步驟3：…'}
          />
        </label>
        <label>目前步驟（詳細）
          <textarea value={draft.currentStepDetail || ''} onChange={e => setDraft({ ...draft, currentStepDetail: e.target.value })} />
        </label>
        <label>本次要做
          <textarea value={draft.currentTask || ''} onChange={e => setDraft({ ...draft, currentTask: e.target.value })} />
        </label>
        <label>下一步（詳細）
          <textarea value={draft.nextDetail || ''} onChange={e => setDraft({ ...draft, nextDetail: e.target.value })} />
        </label>
      </div>
    </details>

    <details className="settings-card setting-accordion project-edit-detail">
      <summary>
        <div>
          <strong><SettingLabel icon="details">專案詳細資料</SettingLabel></strong>
          <p>README 式架構摘要與版本累積紀錄。</p>
        </div>
        <span className="accordion-chevron">⌄</span>
      </summary>
      <div className="accordion-body project-edit-detail-body">
        <label>目前大架構
          <textarea
            className="readme-editor"
            value={draft.architectureText || ''}
            onChange={e => setDraft({ ...draft, architectureText: e.target.value })}
            placeholder={'### 目前大架構\n- 核心資料流…\n- 主要功能…\n- 儲存方式…'}
          />
        </label>
        <label>版本變更紀錄
          <textarea
            className="readme-editor"
            value={draft.changelogText || ''}
            onChange={e => setDraft({ ...draft, changelogText: e.target.value })}
            placeholder={'### V1\n- 建立中央資料庫\n\n### V2\n- 改成 GitHub 為長期記憶…'}
          />
        </label>
      </div>
    </details>

    <label><SettingLabel icon="breathing">進度</SettingLabel><input type="range" min="0" max="100" value={draft.progress} onChange={e => setDraft({ ...draft, progress: Number(e.target.value) })} /><span>{draft.progress}%</span></label>
    <Button
      variant="primary"
      full
      icon={Save}
      disabled={!draft.name.trim()}
      onClick={() => onSave(draft)}
    >
      {project.id ? '儲存修改' : '建立專案'}
    </Button>
  </Sheet>
}

function ProjectInfoAccordion({ icon, label, value, children }) {
  return <details className="settings-card setting-accordion project-info-accordion">
    <summary>
      <SettingIcon name={icon} size="large" />
      <div>
        <strong>{label}</strong>
        <p>{value}</p>
      </div>
      <span className="accordion-chevron">⌄</span>
    </summary>
    <div className="accordion-body project-info-body">
      {children}
    </div>
  </details>
}

function buildFallbackFlow(project) {
  return [
    '□ ' + (project.current || '目前步驟尚未填寫'),
    '□ ' + (project.next || '下一步尚未填寫'),
  ].join('\n')
}


function isArchived(project) {
  return Boolean(project.archived)
    || String(project.status || '').includes('完成')
    || String(project.status || '').includes('封存')
}

function formatTime(value) {
  return new Date(value).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
