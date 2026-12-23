import { ChevronLeft, ChevronRight } from 'lucide-react'
import SettingIcon from './SettingIcon'

export function HomeRailHandle({ side, open, onClick }) {
  const left = side === 'left'
  const Arrow = left === open ? ChevronLeft : ChevronRight
  const label = (open ? '收合' : '展開') + (left ? '左側快捷功能' : '右側功能')
  return <button type="button" className={'edge-handle edge-' + side}
    aria-expanded={open} aria-label={label} onClick={onClick}>
    <Arrow aria-hidden="true" strokeWidth={2.2} />
  </button>
}

export default function HomeShortcutRail({ items, side, onOpenPage }) {
  return <aside className={'icon-rail icon-rail-' + side}
    aria-label={side === 'left' ? '左側快捷功能' : '右側功能'}>
    {items.map((item, index) => <button type="button" key={item.id + index}
      className={'rail-item rail-' + side} onClick={() => onOpenPage(item.page)}>
      <SettingIcon name={item.id} size="rail" />
      <small>{item.label}</small>
    </button>)}
  </aside>
}
