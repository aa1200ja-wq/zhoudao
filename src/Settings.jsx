import { SettingTitle, SettingLabel } from './SettingIcon'
import AssistantSettings from './AssistantSettings'
import BottomNavOrder from './BottomNavOrder'
import PwaInstall from './PwaInstall'
import ActivityLogSettings from './ActivityLogSettings'
import HomeAppearanceSettings from './HomeAppearanceSettings'
import CloudSettings from './CloudSettings'
import { DEFAULT_BOTTOM_NAV, DEFAULT_SHORTCUTS, SHORTCUT_OPTIONS, resolveShortcut } from './navigation'

export default function Settings({
  assistant,
  sync,
  projects,
  preferences,
  onAssistantUpload,
  onAssistantChange,
  onPreferenceChange,
  onBackgroundUpload,
  onOpenPage,
}) {
  const shortcuts = preferences.shortcuts?.length === 4
    ? preferences.shortcuts
    : DEFAULT_SHORTCUTS
  const bottomNav = preferences.bottomNav?.length === 5
    ? preferences.bottomNav
    : DEFAULT_BOTTOM_NAV

  function setShortcut(index, id) {
    const next = [...shortcuts]
    next[index] = id
    onPreferenceChange({ shortcuts: next })
  }


  return <div className="settings-page">
    <p className="settings-section-label">一般</p>
    <details className="settings-card setting-accordion">
      <summary>
        <SettingTitle icon="display" title="顯示與預覽" description="深色模式、手機預覽。" size="large" />
        <span className="accordion-chevron">⌄</span>
      </summary>
      <div className="accordion-body">
        <div className="setting-row">
          <SettingTitle icon="dark" title="深色模式" description="切換整個介面的明暗主題。" />
          <button
            className={'switch ' + (preferences.darkMode ? 'on' : '')}
            onClick={() => onPreferenceChange({ darkMode: !preferences.darkMode })}
            aria-label="切換深色模式"
          ><span /></button>
        </div>
        <div className="setting-row setting-divider">
          <SettingTitle icon="phone" title="手機預覽模式" description="桌機上縮成手機寬度檢查 UI。" />
          <button
            className={'switch ' + (preferences.mobilePreview ? 'on' : '')}
            onClick={() => onPreferenceChange({ mobilePreview: !preferences.mobilePreview })}
            aria-label="切換手機預覽模式"
          ><span /></button>
        </div>
      </div>
    </details>

    <HomeAppearanceSettings
      assistant={assistant}
      preferences={preferences}
      projects={projects}
      onAssistantUpload={onAssistantUpload}
      onAssistantChange={onAssistantChange}
      onPreferenceChange={onPreferenceChange}
      onBackgroundUpload={onBackgroundUpload}
    />

    <AssistantSettings
      assistant={assistant}
      projects={projects}
      onAssistantChange={onAssistantChange}
    />

    <PwaInstall />
    <CloudSettings sync={sync} />

    <p className="settings-section-label">外觀與導覽</p>
    <details className="settings-card setting-accordion">
      <summary>
        <SettingTitle icon="navigation" title="底部導覽列" description="拖曳 5 個入口調整順序。" size="large" />
        <span className="accordion-chevron">⌄</span>
      </summary>
      <div className="accordion-body">
        <BottomNavOrder
          items={bottomNav}
          onChange={next => onPreferenceChange({ bottomNav: next })}
        />
      </div>
    </details>

    <details className="settings-card setting-accordion">
      <summary>
        <SettingTitle icon="shortcuts" title="左側快捷功能" description="設定首頁左側 4 個快捷位置。" size="large" />
        <span className="accordion-chevron">⌄</span>
      </summary>
      <div className="accordion-body">
        <div className="shortcut-settings">
          {shortcuts.map((id, index) => {
            const current = resolveShortcut(id)
            return <label className="shortcut-select" key={index}>
              <SettingLabel icon={current.id}>位置 {index + 1}</SettingLabel>
              <select value={current.id} onChange={e => setShortcut(index, e.target.value)}>
                {SHORTCUT_OPTIONS.map(option => <option key={option.id} value={option.id}>
                  {option.icon} {option.label}
                </option>)}
              </select>
            </label>
          })}
        </div>
      </div>
    </details>

    <p className="settings-section-label">其他功能</p>
    <button className="settings-card settings-portfolio-link" onClick={() => onOpenPage('作品集')}>
      <SettingTitle icon="portfolio" title="作品集" description="查看已上線的作品。" size="large" />
      <span className="accordion-chevron">›</span>
    </button>
    <p className="settings-section-label">系統</p>
    <ActivityLogSettings />
  </div>
}