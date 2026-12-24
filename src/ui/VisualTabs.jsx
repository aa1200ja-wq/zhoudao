import SettingIcon from '../SettingIcon'

export default function VisualTabs({ items, value, onChange, label }) {
  return <div className="visual-tabs" role="group" aria-label={label}
    style={{ '--tab-count': items.length }}>
    {items.map(item => <button key={item.id} type="button"
      aria-pressed={value === item.id} onClick={() => onChange(item.id)}>
      <div className="visual-tab-top">
        <SettingIcon name={item.icon} />
        <strong>{item.count}</strong>
      </div>
      <span>{item.label}</span>
    </button>)}
  </div>
}
