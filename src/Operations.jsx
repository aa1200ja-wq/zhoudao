import { useState } from 'react'
import { ChevronRight, Plus, Bell, CheckCircle2, CalendarClock, CirclePause, ArrowLeft, Pencil } from 'lucide-react'
import Button from './ui/Button'
import Card from './ui/Card'
import SettingIcon from './SettingIcon'
import { accountStatus, statusLabel, streakLabel, metricValue } from './operationsModel'
import { AccountEditor, ReportEditor } from './OperationsEditor'

const stateIcons = { published: CheckCircle2, missed: Bell, pending: CalendarClock, paused: CirclePause }

export default function Operations({ accounts, reports, today, onSave, sync }) {
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)
  const [reportEditor, setReportEditor] = useState(false)
  const items = accounts.map(account => ({ account, status: accountStatus(account, reports, today) }))
  const order = { missed: 0, pending: 1, published: 2, paused: 3 }
  items.sort((a, b) => order[a.status.state] - order[b.status.state] || b.status.pending - a.status.pending || a.account.name.localeCompare(b.account.name, 'zh-TW'))
  const current = items.find(item => item.account.id === selected)
  const count = state => items.filter(item => item.status.state === state).length

  return <div className="operations-page">
    {current ? <>
      <button className="ops-back" onClick={() => setSelected(null)}><ArrowLeft aria-hidden="true" />所有帳號</button>
      <AccountDetail {...current} today={today} onEdit={() => setEditing(current.account)}
        onReport={() => setReportEditor(true)} />
    </> : <>
      <div className="ops-heading">
        <div><h2>今日營運</h2><small>{today.replaceAll('-', '/')} ・台灣時間</small></div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setEditing({})}>新增帳號</Button>
      </div>
      <div className="ops-overview">
        <Stat label="已更新" value={count('published')} tone="success" icon="completed" />
        <Stat label="尚未確認" value={count('pending')} tone="warning" icon="today" />
        <Stat label="未更新" value={count('missed')} tone="danger" icon="skipped" />
      </div>
      <div className="ops-heading"><h2>追蹤中的帳號</h2><small>{accounts.length} 個</small></div>
      {items.length ? <div className="ops-list">
        {items.map(({ account, status }) => <Card key={account.id} as="button" interactive
          className="ops-account-row" onClick={() => setSelected(account.id)}>
          <SettingIcon name="operations" size="large" />
          <div className="ops-account-copy">
            <strong>{account.name}</strong>
            <small>{account.platform} · {account.manager || '自行管理'}</small>
            <Status status={status} />
            {streakLabel(status) && <span className="ops-streak">{streakLabel(status)}</span>}
          </div>
          <ChevronRight aria-hidden="true" />
        </Card>)}
      </div> : <div className="ops-empty"><SettingIcon name="operations" size="large" />
        <strong>先加入要追蹤的帳號</strong><p>每天確認發布進度，需要時可以請小周回寫紀錄。</p></div>}
    </>}
    <p className="ops-sync">{sync?.enabled ? sync.status : '本機儲存・登入私人雲端後可雙向同步'}</p>
    {editing && <AccountEditor account={editing} today={today} onClose={() => setEditing(null)}
      onSave={async row => { await onSave(row); setEditing(null) }} />}
    {reportEditor && current && <ReportEditor account={current.account} report={current.status.current}
      today={today} onClose={() => setReportEditor(false)}
      onSave={async row => { await onSave(row); setReportEditor(false) }} />}
  </div>
}

function Status({ status }) {
  const Icon = stateIcons[status.state]
  return <span className={'ops-status ' + status.state}><Icon aria-hidden="true" />{statusLabel[status.state]}</span>
}

function Stat({ label, value, icon, tone }) {
  return <div className={'ops-stat ' + tone}><SettingIcon name={icon} /><strong>{value}</strong><small>{label}</small></div>
}

function AccountDetail({ account, status, today, onEdit, onReport }) {
  const metrics = status.current || {}
  const totals = status.history.find(report => report.totalPosts != null || report.totalReels != null) || {}
  return <>
    <Card className="ops-detail">
      <div className="ops-detail-header">
        <SettingIcon name="operations" size="large" />
        <div><h2>{account.name}</h2><small>{account.platform}{account.handle && ' · ' + account.handle} · {account.manager || '自行管理'}</small></div>
        <Button variant="ghost" size="sm" icon={Pencil} onClick={onEdit}>編輯</Button>
      </div>
      <Status status={status} />
      {streakLabel(status) && <p className="ops-streak">{streakLabel(status)}</p>}
      <small>最近確認發布：{status.lastPublished || '尚無紀錄'}</small>
    </Card>
    <h2 className="visual-section-heading">累計內容</h2>
    <div className="ops-metrics two">
      <Stat label="貼文" value={metricValue(totals.totalPosts)} icon="prompt" />
      <Stat label="Reels" value={metricValue(totals.totalReels)} icon="portfolio" />
    </div>
    <h2 className="visual-section-heading">今日數據 <small>{today}</small></h2>
    <div className="ops-metrics">
      <Stat label="觀看次數" value={metricValue(metrics.views)} icon="visible" />
      <Stat label="貼文" value={metricValue(metrics.posts)} icon="prompt" />
      <Stat label="Reels" value={metricValue(metrics.reels)} icon="portfolio" />
    </div>
    <small className="ops-data-note">— 代表尚未取得，不代表 0。{totals.totalScope ? '累計範圍：' + totals.totalScope + '。' : ''}</small>
    <Card className="ops-detail">
      <div className="ops-heading"><h2>確認紀錄</h2><Button variant="secondary" size="sm" icon={Pencil} onClick={onReport}>紀錄</Button></div>
      <small>{metrics.checkedAt ? '最近查核：' + new Date(metrics.checkedAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' }) : '今天尚未查核'}</small>
      {metrics.source && <small>查核來源：{metrics.source}</small>}
      {metrics.note && <p>{metrics.note}</p>}
      {status.history.slice(0, 7).map(report => <div className="ops-history" key={report.key}>
        <span>{report.date}</span><strong>{report.status === 'published' ? '已更新' : report.status === 'missed' ? '未更新' : '尚未確認'}</strong>
      </div>)}
    </Card>
  </>
}
