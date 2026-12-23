import { useEffect, useState } from 'react'
import { DEFAULT_BREATHING, breathingStyle, normalizeBreathing } from './breathing'

export default function BreathingSettings({ assistant, onChange }) {
  const [draft, setDraft] = useState(() => normalizeBreathing(assistant))
  const { breathingEnabled, breathingAmplitude, breathingDuration } = draft
  useEffect(() => {
    setDraft(normalizeBreathing(assistant))
  }, [assistant.breathingEnabled, assistant.breathingAmplitude, assistant.breathingDuration])

  function change(patch) {
    setDraft(current => ({ ...current, ...patch }))
  }

  return <section className="breathing-settings">
    <div className="setting-row">
      <div><strong>待機呼吸動畫</strong><p>人物會微微放大縮小。</p></div>
      <button type="button" className={'switch ' + (breathingEnabled ? 'on' : '')}
        role="switch" aria-checked={breathingEnabled} aria-label="待機呼吸動畫"
        onClick={() => change({ breathingEnabled: !breathingEnabled })}><span /></button>
    </div>
    {assistant.image && <div className="breathing-preview">
      <img src={assistant.image} alt="人物呼吸效果預覽" style={breathingStyle(draft)} />
    </div>}
    <label className="breathing-slider">
      <span>呼吸幅度 <strong>{breathingAmplitude}%</strong></span>
      <input type="range" min="0" max="10" step=".5" value={breathingAmplitude}
        onChange={e => change({ breathingAmplitude: Number(e.target.value) })} />
    </label>
    <label className="breathing-slider">
      <span>呼吸週期 <strong>{breathingDuration} 秒</strong></span>
      <input type="range" min="2" max="8" step=".5" value={breathingDuration}
        onChange={e => change({ breathingDuration: Number(e.target.value) })} />
    </label>
    <div className="pwa-action-grid">
      <button type="button" className="secondary" onClick={() => setDraft({ ...DEFAULT_BREATHING })}>恢復預設</button>
      <button type="button" className="primary" onClick={() => onChange(draft)}>儲存呼吸設定</button>
    </div>
  </section>
}
