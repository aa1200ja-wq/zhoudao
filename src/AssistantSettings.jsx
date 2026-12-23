import { SettingTitle, SettingLabel, SettingActionIcon } from './SettingIcon'
import { useEffect, useState } from 'react'

export default function AssistantSettings({
  assistant,
  projects,
  onAssistantChange,
}) {
  const [name, setName] = useState(assistant.name || '小周')
  const [lines, setLines] = useState((assistant.customLines || []).join('\n'))

  useEffect(() => {
    setName(assistant.name || '小周')
    setLines((assistant.customLines || []).join('\n'))
  }, [assistant.name, assistant.customLines])

  const activeValue = assistant.activeProjectId || '__auto__'

  function saveTextSettings() {
    onAssistantChange({
      name: name.trim() || '小周',
      customLines: lines
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean),
    })
  }

  return <details className="settings-card setting-accordion">
    <summary>
      <SettingTitle icon="assistant" title="小助理名稱與台詞" description="名字、當前專案與台詞本。" size="large" />
      <span className="accordion-chevron">⌄</span>
    </summary>

    <div className="accordion-body assistant-config">
      <label className="assistant-field">
        <SettingLabel icon="name">人物名字</SettingLabel>
        <input value={name} onChange={e => setName(e.target.value)} />
      </label>

      <label className="assistant-field">
        <SettingLabel icon="project">當前專案</SettingLabel>
        <select
          value={activeValue}
          onChange={e => onAssistantChange({
            activeProjectId: e.target.value === '__auto__' ? '' : e.target.value,
          })}
        >
          <option value="__auto__">自動：最近進行中的專案</option>
          {projects.map(project => (
            <option key={project.id} value={project.id}>{project.name}</option>
          ))}
        </select>
      </label>

      <div className="setting-row assistant-toggle">
        <SettingTitle icon="dialogue" title="動態專案台詞" description="自動讀取當前專案的目前步驟、本次要做與下一步。" />
        <button
          className={'switch ' + (assistant.dynamicDialogue ? 'on' : '')}
          onClick={() => onAssistantChange({
            dynamicDialogue: !assistant.dynamicDialogue,
          })}
          aria-label="切換動態專案台詞"
        >
          <span />
        </button>
      </div>

      <label className="assistant-field">
        <SettingLabel icon="lines">台詞本</SettingLabel>
        <textarea
          value={lines}
          onChange={e => setLines(e.target.value)}
          placeholder={'一行一句，例如：\n有想法先記下來。\n先做完一件再開新的。'}
        />
        <small>點首頁人物時，會和動態專案台詞一起輪播。</small>
      </label>

      <button className="primary full" onClick={saveTextSettings}>
        <SettingActionIcon name="save" />儲存名字與台詞
      </button>
    </div>
  </details>
}
