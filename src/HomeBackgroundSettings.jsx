import { SettingLabel, SettingActionIcon } from './SettingIcon'
import { useRef } from 'react'

const BACKGROUNDS = [
  { id: 'cream', label: '奶油白' },
  { id: 'paper', label: '紙感' },
  { id: 'night', label: '夜色' },
  { id: 'clean', label: '極簡' },
]

export default function HomeBackgroundSettings({ preferences, onPreferenceChange, onBackgroundUpload }) {
  const input = useRef(null)
  return <section className="appearance-group">
    <h3><SettingLabel icon="background">底層 · 背景圖片</SettingLabel></h3>
    <p>上傳整張桌布，或選擇內建背景。背景不會呼吸。</p>
    {preferences.backgroundImage && <img className="background-preview"
      src={preferences.backgroundImage} alt="目前首頁背景" />}
    <div className="background-options">
      {BACKGROUNDS.map(bg => <button key={bg.id}
        className={'background-swatch bg-' + bg.id + (!preferences.backgroundImage && preferences.homeBackground === bg.id ? ' selected' : '')}
        onClick={() => onPreferenceChange({ homeBackground: bg.id, backgroundImage: '' })}>
        <SettingLabel icon={bg.id}>{bg.label}</SettingLabel>
      </button>)}
    </div>
    <button className="secondary full" onClick={() => input.current?.click()}><SettingActionIcon name="import" />上傳自訂背景</button>
    {preferences.backgroundImage && <button className="ghost full"
      onClick={() => onPreferenceChange({ homeBackground: 'cream', backgroundImage: '' })}><SettingActionIcon name="reset" />恢復預設背景</button>}
    <input ref={input} hidden type="file" accept="image/*" onChange={e => {
      const file = e.target.files?.[0]
      e.target.value = ''
      if (file) onBackgroundUpload(file)
    }} />
  </section>
}
