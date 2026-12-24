import { useMemo, useState } from 'react'
import { Search, X, ChevronRight, SearchX } from 'lucide-react'
import Card from './ui/Card'
import SettingIcon from './SettingIcon'

export default function GlobalSearch({ projects, inbox, library, records = [], accounts = [], onOpenPage, onOpenProject }) {
  const [query, setQuery] = useState('')

  const results = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return []

    const projectResults = projects
      .filter(project => matches(keyword, [
        project.name,
        project.status,
        project.category,
        project.manager,
        ...(Array.isArray(project.links) ? project.links.flatMap(link => [link?.label, link?.url]) : []),
        project.current,
        project.next,
        project.draft,
        project.flowText,
        project.currentStepDetail,
        project.currentTask,
        project.nextDetail,
        project.architectureText,
        project.changelogText,
      ]))
      .map(project => ({
        id: 'project-' + project.id,
        type: '專案',
        title: project.name,
        summary: project.current || project.next || '專案資料',
        action: () => onOpenProject(project),
      }))

    const inboxResults = inbox
      .filter(item => matches(keyword, [item.text]))
      .map(item => ({
        id: 'todo-' + item.id,
        type: '下一步',
        title: item.text,
        summary: '行動清單',
        action: () => onOpenPage('下一步'),
      }))

    const promptResults = library
      .filter(item => matches(keyword, [
        item.title,
        item.content,
        item.note,
        item.folder,
        ...(item.tags || []),
      ]))
      .map(item => ({
        id: 'prompt-' + item.id,
        type: '圖庫',
        title: item.title,
        summary: item.folder || '未整理',
        action: () => onOpenPage('圖庫'),
      }))

    const journalResults = records.filter(item => matches(keyword, [item.text, item.category, item.date]))
      .map(item => ({ id: item.key, type: '每日紀錄', title: item.text,
        summary: item.date + ' · ' + item.category, action: () => onOpenPage('每日紀錄', item.date) }))
    const operationResults = accounts.filter(item => matches(keyword, [item.name, item.handle, item.platform]))
      .map(item => ({ id: item.key, type: '營運', title: item.name,
        summary: item.platform || '營運帳號', action: () => onOpenPage('營運', item.id) }))
    return [...projectResults, ...inboxResults, ...journalResults, ...operationResults, ...promptResults]
  }, [query, projects, inbox, library, records = [], accounts = [], onOpenPage, onOpenProject])

  const groups = [
    { type: '專案', icon: 'project', page: '專案', total: projects.length },
    { type: '下一步', icon: 'todo', page: '下一步', total: inbox.length },
    { type: '每日紀錄', icon: 'journal', page: '每日紀錄', total: records.length },
    { type: '營運', icon: 'operations', page: '營運', total: accounts.length },
    { type: '圖庫', icon: 'prompt', page: '圖庫', total: library.length },
  ]

  return <div className="global-search-page">
    <div className="global-search-box">
      <Search aria-hidden="true" />
      <input
        aria-label="全域搜尋"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="搜尋關鍵字…"
      />
      {query && <button onClick={() => setQuery('')} aria-label="清除搜尋"><X aria-hidden="true" /></button>}
    </div>

    {!query.trim() ? <section className="search-category-list">
      <h2 className="visual-section-heading">瀏覽資料</h2>
      {groups.map(group => <Card key={group.type} as="button" interactive
        className="search-category-row" onClick={() => onOpenPage(group.page)}>
        <SettingIcon name={group.icon} size="large" />
        <strong>{group.type}</strong>
        <small>{group.total} 筆</small>
        <ChevronRight aria-hidden="true" />
      </Card>)}
    </section> : <>
      <div className="search-result-count" aria-live="polite">{results.length} 筆結果</div>
      {results.length ? groups.map(group => {
        const matches = results.filter(item => item.type === group.type)
        if (!matches.length) return null
        return <section className="search-result-group" key={group.type}>
          <h2 className="visual-section-heading"><SettingIcon name={group.icon} />{group.type}<small>{matches.length} 筆</small></h2>
          <div className="search-result-list">
            {matches.map(item => <Card as="button" interactive key={item.id}
              className="search-result-card" onClick={item.action}>
              <div><strong>{item.title}</strong><small>{item.summary}</small></div>
              <ChevronRight aria-hidden="true" />
            </Card>)}
          </div>
        </section>
      }) : <div className="search-empty-state">
        <SearchX aria-hidden="true" />
        <strong>找不到相關內容</strong>
        <p>可以換一個關鍵字再試。</p>
      </div>}
    </>}
  </div>
}

function matches(keyword, fields) {
  return fields.filter(Boolean).join(' ').toLowerCase().includes(keyword)
}
