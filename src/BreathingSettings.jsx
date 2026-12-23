import { DEFAULT_BREATHING } from './breathing'

export default function BreathingSettings({ draft, onDraftChange, onChange, characterVisible }) {
  const { breathingEnabled, breathingAmplitude, breathingDuration } = draft

  function change(patch) {
    onDraftChange(current => ({ ...current, ...patch }))
  }

  return <section className="breathing-settings">
    <div className="setting-row">
      <div><strong>待機呼吸動畫</strong><p>只會影響人物圖層。</p></div>
      <button type="button" className={'switch ' + (breathingEnabled ? 'on' : '')}
        role="switch" aria-checked={breathingEnabled} aria-label="待機呼吸動畫"
        onClick={() => change({ breathingEnabled: !breathingEnabled })}><span /></button>
    </div>
    {!characterVisible && <p>人物已隱藏；重新顯示人物即可看到呼吸效果。</p>}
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
      <button type="button" className="secondary" onClick={() => onDraftChange({ ...DEFAULT_BREATHING })}>恢復預設</button>
      <button type="button" className="primary" onClick={() => onChange(draft)}>儲存呼吸設定</button>
    </div>
  </section>
}
