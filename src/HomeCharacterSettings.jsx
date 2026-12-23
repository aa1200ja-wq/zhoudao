import { SettingTitle, SettingLabel, SettingActionIcon } from './SettingIcon'
import { useRef } from 'react'
import { DEMO_HOME_IMAGE } from './demoData'

export default function HomeCharacterSettings({ assistant, onAssistantUpload, onAssistantChange }) {
  const input = useRef(null)
  const visible = assistant.characterVisible !== false
  return <section className="appearance-group">
    <h3><SettingLabel icon="character">上層 · 人物圖片</SettingLabel></h3>
    <div className="setting-row">
      <SettingTitle icon="visible" title="顯示人物" description="整張照片當桌布時，可關閉人物圖層。原人物圖片會保留。" />
      <button type="button" className={'switch ' + (visible ? 'on' : '')}
        role="switch" aria-checked={visible} aria-label="顯示人物"
        onClick={() => onAssistantChange({ characterVisible: !visible })}><span /></button>
    </div>
    <div className="assistant-setting">
      <div className="settings-avatar">
        {assistant.image
          ? <img src={assistant.image} alt="目前人物圖片" />
          : <span>{assistant.name || '小周'}</span>}
      </div>
      <div className="setting-actions">
        <button className="secondary small" onClick={() => input.current?.click()}><SettingActionIcon name="character" />更換人物圖片</button>
        <button className="ghost small" onClick={() => onAssistantChange({ image: DEMO_HOME_IMAGE })}><SettingActionIcon name="reset" />恢復預設人物</button>
      </div>
    </div>
    <p>建議使用透明背景 PNG 或 WebP，才不會遮住底層背景。</p>
    <input ref={input} hidden type="file" accept="image/*" onChange={e => {
      const file = e.target.files?.[0]
      e.target.value = ''
      if (file) onAssistantUpload(file)
    }} />
  </section>
}
