import { useRef } from 'react'

const BACKGROUNDS = [
  { id: 'cream', label: '奶油白' },
  { id: 'paper', label: '紙感' },
  { id: 'night', label: '夜色' },
  { id: 'clean', label: '極簡' },
]

export default function HomeBackgroundSettings({ preferences, onPreferenceChange, onBackgroundUpload }) {
  const input = useRef(null)
  return <details className="settings-card setting-accordion">
    <summary>
      <div><strong>首頁背景圖片</strong><p>自行更換小周桌面背景。</p></div>
      <span className="accordion-chevron">⌄</span>
    </summary>
    <div className="accordion-body">
      {preferences.backgroundImage && <img className="background-preview"
        src={preferences.backgroundImage} alt="目前首頁背景" />}
      <div className="background-options">
        {BACKGROUNDS.map(bg => <button key={bg.id}
          className={'background-swatch bg-' + bg.id + (preferences.homeBackground === bg.id ? ' selected' : '')}
          onClick={() => onPreferenceChange({ homeBackground: bg.id, backgroundImage: '' })}>
          <span>{bg.label}</span>
        </button>)}
      </div>
      <button className="secondary full" onClick={() => input.current?.click()}>上傳自訂背景</button>
      {preferences.backgroundImage && <button className="ghost full"
        onClick={() => onPreferenceChange({ homeBackground: 'cream', backgroundImage: '' })}>恢復預設背景</button>}
      <input ref={input} hidden type="file" accept="image/*" onChange={e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        onBackgroundUpload(file)
      }} />
    </div>
  </details>
}
