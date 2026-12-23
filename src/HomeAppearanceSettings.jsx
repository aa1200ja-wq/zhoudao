import { SettingTitle, SettingLabel } from './SettingIcon'
import { useEffect, useState } from 'react'
import HomeStage from './HomeStage'
import HomeBackgroundSettings from './HomeBackgroundSettings'
import HomeCharacterSettings from './HomeCharacterSettings'
import BreathingSettings from './BreathingSettings'
import { normalizeBreathing } from './breathing'

export default function HomeAppearanceSettings({
  assistant, preferences, projects, onAssistantUpload, onAssistantChange,
  onPreferenceChange, onBackgroundUpload,
}) {
  const [draft, setDraft] = useState(() => normalizeBreathing(assistant))
  useEffect(() => {
    setDraft(normalizeBreathing(assistant))
  }, [assistant.breathingEnabled, assistant.breathingAmplitude, assistant.breathingDuration])

  return <details className="settings-card setting-accordion" open>
    <summary>
      <SettingTitle icon="appearance" title="首頁外觀" description="背景、人物、呼吸動畫與合成預覽。" size="large" />
      <span className="accordion-chevron">⌄</span>
    </summary>
    <div className="accordion-body appearance-settings">
      <section className="appearance-group">
        <h3><SettingLabel icon="preview">首頁合成預覽</SettingLabel></h3>
        <div className="appearance-preview" inert>
          <HomeStage preview assistant={{ ...assistant, ...draft }} preferences={preferences}
            projects={projects} syncStatus="" />
        </div>
        <p>背景與人物會即時更新；呼吸調整後請按儲存。</p>
      </section>
      <HomeBackgroundSettings preferences={preferences}
        onPreferenceChange={onPreferenceChange} onBackgroundUpload={onBackgroundUpload} />
      <HomeCharacterSettings assistant={assistant} onAssistantUpload={onAssistantUpload}
        onAssistantChange={onAssistantChange} />
      <section className="appearance-group">
        <h3><SettingLabel icon="animation">人物動畫</SettingLabel></h3>
        <BreathingSettings draft={draft} onDraftChange={setDraft} onChange={onAssistantChange}
          characterVisible={assistant.characterVisible !== false} />
      </section>
    </div>
  </details>
}
