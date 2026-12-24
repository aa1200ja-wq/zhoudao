import { resolveBottomNav } from './navigation'
import SettingIcon from './SettingIcon'

export default function InnerNav({ page, items, onOpen }) {
  return <nav className="inner-nav" aria-label="主要導覽">
    {items.map(item => {
      const nav = resolveBottomNav(item)
      return <button
        key={nav.page}
        type="button"
        aria-current={page === nav.page ? 'page' : undefined}
        className={page === nav.page ? 'active' : ''}
        onClick={() => onOpen(nav.page)}
      >
        <SettingIcon name={nav.id} size="nav" />
        <span className="inner-nav-label">{nav.label}</span>
      </button>
    })}
  </nav>
}
