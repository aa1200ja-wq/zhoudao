import {
  Activity, ArrowDownToLine, ArrowUpFromLine, BookOpen, CheckSquare,
  Cloud, Eye, FolderKanban, Grid2X2, HardDrive, History, Image,
  Info, LayoutDashboard, LockKeyhole, LogIn, LogOut, Mail, Maximize2,
  MessageCircle, MonitorSmartphone, Moon, Palette, PanelLeft, Plus,
  RefreshCw, ScanEye, Search, Settings2, Smartphone, Timer, UserRound,
  Wifi, Zap, Waves, RotateCcw, Save, Briefcase, MoveVertical, Sun, FileText, Square, CalendarCheck, CalendarDays, CalendarMinus, ArrowRight,
  Archive, BadgeCheck, Heart, Folder, Link2, Pin, ListChecks, Layers, Gamepad2,
} from 'lucide-react'

const icons = {
  display: [MonitorSmartphone, 'blue'], appearance: [Palette, 'violet'],
  assistant: [UserRound, 'rose'], pwa: [Smartphone, 'teal'],
  cloud: [Cloud, 'blue'], navigation: [Grid2X2, 'indigo'],
  shortcuts: [PanelLeft, 'amber'], logs: [History, 'slate'],
  dark: [Moon, 'indigo'], phone: [Smartphone, 'blue'],
  preview: [ScanEye, 'teal'], background: [Image, 'green'],
  character: [UserRound, 'rose'], visible: [Eye, 'violet'],
  animation: [Waves, 'teal'], breathing: [Activity, 'teal'],
  amplitude: [Maximize2, 'violet'], duration: [Timer, 'amber'],
  name: [UserRound, 'rose'], project: [FolderKanban, 'amber'],
  dialogue: [MessageCircle, 'blue'], lines: [BookOpen, 'violet'],
  version: [Info, 'slate'], online: [Wifi, 'blue'],
  storage: [HardDrive, 'slate'], install: [ArrowDownToLine, 'teal'],
  update: [RefreshCw, 'blue'], export: [ArrowUpFromLine, 'green'],
  import: [ArrowDownToLine, 'amber'], mail: [Mail, 'blue'],
  password: [LockKeyhole, 'slate'], login: [LogIn, 'teal'],
  logout: [LogOut, 'slate'], create: [Plus, 'green'],
  reset: [RotateCcw, 'slate'], save: [Save, 'teal'],
  todo: [CheckSquare, 'green'], journal: [BookOpen, 'violet'], prompt: [Image, 'rose'],
  search: [Search, 'blue'], portfolio: [Briefcase, 'amber'],
  settings: [Settings2, 'slate'], quick: [Zap, 'amber'],
  position: [MoveVertical, 'indigo'], layout: [LayoutDashboard, 'violet'],
  operations: [LayoutDashboard, 'teal'], game: [Gamepad2, 'violet'],
  today: [CalendarDays, 'blue'], skipped: [CalendarMinus, 'slate'],
  completed: [CalendarCheck, 'green'], next: [ArrowRight, 'amber'],
  archive: [Archive, 'green'], verified: [BadgeCheck, 'green'],
  favorite: [Heart, 'rose'], folder: [Folder, 'amber'],
  link: [Link2, 'blue'], pin: [Pin, 'amber'], flow: [ListChecks, 'violet'],
  details: [Layers, 'slate'], draft: [FileText, 'blue'],
  cream: [Sun, 'amber'], paper: [FileText, 'slate'], night: [Moon, 'indigo'], clean: [Square, 'teal'],
}

export default function SettingIcon({ name, size = 'small' }) {
  const [Icon, tone] = icons[name] || icons.settings
  return <span className={'setting-icon setting-icon-' + size + ' tone-' + tone}
    data-setting-icon={name} aria-hidden="true"><Icon strokeWidth={2} /></span>
}

export function SettingTitle({ icon, title, description, size = 'small' }) {
  return <div className="setting-icon-title">
    <SettingIcon name={icon} size={size} />
    <div className="setting-icon-copy">
      <strong>{title}</strong>
      {description != null && <p>{description}</p>}
    </div>
  </div>
}

export function SettingLabel({ icon, children }) {
  return <span className="setting-icon-label"><SettingIcon name={icon} />{children}</span>
}

export function SettingActionIcon({ name }) {
  return <SettingIcon name={name} size="action" />
}
