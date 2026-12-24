import { useEffect, useState } from 'react'
import { db, seedDb } from './db'
import HomeStage from './HomeStage'
import Settings from './Settings'
import PromptLibrary from './PromptLibrary'
import GlobalSearch from './GlobalSearch'
import PriorityActions from './PriorityActions'
import DailyJournal from './DailyJournal'
import useDailyRecords from './useDailyRecords'
import { activePriority } from './priorityModel'
import { addInboxRecord, patchInboxRecord, deleteInboxRecord, convertInboxRecord, movePriorityRecord } from './inboxStore'
import { Projects, ProjectModal } from './ProjectViews'
import InnerNav from './InnerNav'
import Portfolio from './Portfolio'
import Operations from './Operations'
import useOperations from './useOperations'
import { HomeIcon, SettingsIcon } from './AppIcons'
import { normalizeBottomNav } from './navigation'
import { DEFAULT_ASSISTANT, normalizeAssistant } from './assistantConfig'
import { DEFAULT_PREFS, EMPTY_PROJECT } from './appDefaults'
import { toDataUrl } from './fileUtils'
import { saveProjectRecord, archiveProjectRecord, deleteProjectRecord } from './projectStore'
import useCloudSync from './cloud/useCloudSync'

export default function App() {
  const [page, setPage] = useState('首頁')
  const [pageFocus, setPageFocus] = useState(null)
  const [projects, setProjects] = useState([])
  const [library, setLibrary] = useState([])
  const [inbox, setInbox] = useState([])
  const [portfolio, setPortfolio] = useState([])
  const operations = useOperations()
  const journal = useDailyRecords()
  const [assistant, setAssistant] = useState(DEFAULT_ASSISTANT)
  const [preferences, setPreferences] = useState(DEFAULT_PREFS)
  const [modal, setModal] = useState(null)
  const [ready, setReady] = useState(false)
  const sync = useCloudSync(reload, ready)
  async function reload() {
    setProjects(await db.projects.orderBy('updatedAt').reverse().toArray())
    setLibrary(await db.library.orderBy('updatedAt').reverse().toArray())
    setInbox(await db.inbox.orderBy('updatedAt').reverse().toArray())
    setPortfolio(await db.portfolio.orderBy('updatedAt').reverse().toArray())
    await operations.reload()
    await journal.reload()
    setAssistant(normalizeAssistant(await db.settings.get('assistant')))
    const saved = await db.settings.get('preferences')
    setPreferences({
      ...DEFAULT_PREFS,
      ...(saved || {}),
      shortcuts: saved?.shortcuts?.length === 4 ? saved.shortcuts : DEFAULT_PREFS.shortcuts,
      bottomNav: normalizeBottomNav(saved?.bottomNav),
    })
  }
  useEffect(() => { seedDb().then(reload).then(() => setReady(true)) }, [])

  function openPage(name, detail) {
    setPage(name)
    setPageFocus(name === '專案' ? null : detail || null)
    if (name === '專案' && detail) setModal(detail)
  }

  async function saveProject(project) {
    await saveProjectRecord(project)
    setModal(null)
    reload()
  }

  async function setProjectArchived(project, archived) {
    await archiveProjectRecord(project, archived)
    setModal(null)
    reload()
  }

  async function removeProject(project) {
    await deleteProjectRecord(project)
    setModal(null)
    reload()
  }

  const addInbox = (text, priority) => addInboxRecord(text, priority).then(reload)
  const updateInbox = (item, patch) => patchInboxRecord(item.id, patch).then(reload)
  const deleteInbox = id => deleteInboxRecord(id).then(reload)
  const convertInboxToProject = item => convertInboxRecord(item).then(reload)
  const movePriority = (id, offset) => movePriorityRecord(id, offset).then(reload)

  async function saveLibrary(item) {
    const id = item.id || 'library-' + crypto.randomUUID()
    await db.library.put({ ...item, id, updatedAt: Date.now() })
    reload()
  }

  async function savePortfolio(item) {
    const id = item.id || 'portfolio-' + crypto.randomUUID()
    await db.portfolio.put({ ...item, id, updatedAt: Date.now() })
    reload()
  }

  async function deletePortfolio(id) {
    await db.portfolio.delete(id)
    reload()
  }

  async function updateAssistant(patch) {
    const current = await db.settings.get('assistant')
    const next = normalizeAssistant({ ...current, ...patch, key: 'assistant' })
    await db.settings.put(next)
    reload()
  }

  async function uploadAssistant(file) {
    if (!file) return
    await updateAssistant({ image: await toDataUrl(file) })
  }

  async function updatePreferences(patch) {
    const current = await db.settings.get('preferences')
    const next = { ...DEFAULT_PREFS, ...current, ...patch, key: 'preferences' }
    await db.settings.put(next)
    reload()
  }

  async function uploadBackground(file) {
    if (!file) return
    await updatePreferences({ homeBackground: 'custom', backgroundImage: await toDataUrl(file) })
  }

  return <main className={'app-shell ' + (page !== '首頁' ? 'inner-app ' : '') + (preferences.darkMode ? 'dark ' : '') + (preferences.mobilePreview ? 'preview-mobile' : '')}>
    {page === '首頁' ? <HomeStage
      assistant={assistant}
      preferences={preferences}
      projects={projects}
      syncStatus={sync.homeStatus}
      pendingOperations={operations.pending}
      priorityAction={activePriority(inbox)[0]}
      onOpenPage={openPage}
    /> : <>
      <header className="page-header">
        <button className="corner-nav-button" onClick={() => setPage('首頁')} aria-label="首頁">
          <HomeIcon />
        </button>
        <div><p>周到</p><h1>{page}</h1></div>
        <button className="corner-nav-button" onClick={() => setPage('設定')} aria-label="設定">
          <SettingsIcon />
        </button>
      </header>

      <section className="page">
        {page === '營運' && <Operations key={pageFocus || 'operations'} initialAccountId={pageFocus} accounts={operations.accounts} reports={operations.reports} today={operations.today} onSave={operations.save} sync={sync} />}
        {page === '專案' && <Projects
          projects={projects}
          onEdit={setModal}
          onAdd={() => setModal(EMPTY_PROJECT)}
        />}
        {page === '下一步' && <PriorityActions
          items={inbox}
          onAdd={addInbox}
          onUpdate={updateInbox}
          onDelete={deleteInbox}
          onConvert={convertInboxToProject}
          onMove={movePriority}
        />}
        {page === '每日紀錄' && <DailyJournal key={pageFocus || 'journal'} initialDate={pageFocus} records={journal.records} onSave={journal.save} onDelete={journal.remove} />}
        {page === '圖庫' && <PromptLibrary
          items={library}
          folders={preferences.promptFolders}
          onSave={saveLibrary}
          onFoldersChange={folders => updatePreferences({ promptFolders: folders })}
        />}
        {page === '全域搜尋' && <GlobalSearch
          projects={projects}
          inbox={inbox}
          library={library}
          records={journal.records}
          accounts={operations.accounts}
          onOpenPage={openPage}
          onOpenProject={project => setModal(project)}
        />}
        {page === '作品集' && <Portfolio
          items={portfolio}
          onSave={savePortfolio}
          onDelete={deletePortfolio}
        />}
        {page === '設定' && <Settings
          assistant={assistant}
          sync={sync}
          projects={projects}
          preferences={preferences}
          onAssistantUpload={uploadAssistant}
          onAssistantChange={updateAssistant}
          onPreferenceChange={updatePreferences}
          onBackgroundUpload={uploadBackground}
          onOpenPage={openPage}
        />}
      </section>

      <InnerNav page={page} items={normalizeBottomNav(preferences.bottomNav)} onOpen={openPage} />
    </>}

    {modal && <ProjectModal
      project={modal}
      onClose={() => setModal(null)}
      onSave={saveProject}
      onArchive={setProjectArchived}
      onDelete={removeProject}
    />}
  </main>
}

