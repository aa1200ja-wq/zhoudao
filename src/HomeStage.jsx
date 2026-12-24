import { useMemo, useState } from 'react'
import { DEFAULT_SHORTCUTS, RIGHT_ACTIONS, resolveShortcut } from './navigation'
import { breathingStyle } from './breathing'
import { Bell } from 'lucide-react'
import HomeShortcutRail, { HomeRailHandle } from './HomeShortcutRail'

export default function HomeStage({
  assistant,
  preferences,
  projects,
  syncStatus,
  pendingOperations = 0,
  priorityAction,
  onOpenPage,
  preview = false,
}) {
  const [leftOpen, setLeftOpen] = useState(false)
  const [rightOpen, setRightOpen] = useState(false)
  const [lineIndex, setLineIndex] = useState(0)

  const activeProject = useMemo(() => {
    if (assistant.activeProjectId) {
      const selected = projects.find(project => project.id === assistant.activeProjectId)
      if (selected && !isCompleted(selected)) return selected
    }
    return projects.find(project => !isCompleted(project)) || projects[0] || null
  }, [assistant.activeProjectId, projects])

  const fallbackLines = useMemo(() => {
    const lines = []
    if (assistant.dynamicDialogue && priorityAction) lines.push('最優先：' + priorityAction.text)
    if (assistant.dynamicDialogue && activeProject) {
      if (activeProject.current) lines.push(activeProject.name + '：目前 ' + activeProject.current)
      if (activeProject.next) lines.push(activeProject.name + '：下一步 ' + activeProject.next)
    }
    lines.push(...(assistant.customLines || []))
    return lines.length ? lines : ['今天想先做什麼？']
  }, [assistant.customLines, assistant.dynamicDialogue, activeProject, priorityAction])

  function sayNext() {
    setLineIndex(index => (index + 1) % fallbackLines.length)
  }

  const line = fallbackLines[lineIndex % fallbackLines.length]
  const shortcuts = (preferences.shortcuts?.length === 4
    ? preferences.shortcuts
    : DEFAULT_SHORTCUTS).map(resolveShortcut)

  const bgStyle = preferences.backgroundImage
    ? { backgroundImage: 'linear-gradient(rgba(12,14,18,.12),rgba(12,14,18,.24)),url("' + preferences.backgroundImage + '")' }
    : undefined

  return <section className={'stage home-bg-' + preferences.homeBackground} style={bgStyle}>
    <div className="scene-glass" aria-hidden="true" />

    <header className="identity-strip">
      <span>◇</span><b>周到</b><small>{syncStatus}</small>
    </header>

    {!preview && <>
      <button type="button" className="home-operations-alert" onClick={() => onOpenPage('營運')} aria-label={`營運提醒，${pendingOperations} 個帳號待確認`}>
        <Bell aria-hidden="true" />營運{pendingOperations > 0 && <b>{pendingOperations}</b>}
      </button>
      <HomeRailHandle side="left" open={leftOpen}
        onClick={() => { setLeftOpen(!leftOpen); setRightOpen(false) }} />
      {leftOpen && <HomeShortcutRail items={shortcuts} side="left" onOpenPage={onOpenPage} />}
      <HomeRailHandle side="right" open={rightOpen}
        onClick={() => { setRightOpen(!rightOpen); setLeftOpen(false) }} />
      {rightOpen && <HomeShortcutRail items={RIGHT_ACTIONS} side="right" onOpenPage={onOpenPage} />}
    </>}

    {assistant.characterVisible !== false && <section className="hero-zone">
      <button className="hero-button" onClick={sayNext} aria-label="點擊小助手">
        {assistant.image
          ? <img className="hero-image" style={breathingStyle(assistant)} src={assistant.image} alt="小助手" />
          : <div className="hero-placeholder"><span>{assistant.name || '小周'}</span><small>到設定放入首頁人物</small></div>}
      </button>
    </section>}

    <button className="dialogue-layer" onClick={sayNext}>
      <span className="dialogue-name">{assistant.name || '小周'}</span>
      <span className="dialogue-rule" />
      <p>{line}</p>
    </button>
  </section>
}

function isCompleted(project) {
  const status = String(project?.status || '')
  return Boolean(project?.archived)
    || status.includes('完成')
    || status.includes('封存')
    || status.includes('結案')
}
