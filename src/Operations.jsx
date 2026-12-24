import { useState } from 'react'
import { ChevronRight, Plus, Bell, CheckCircle2, CalendarClock, CirclePause, ArrowLeft, Pencil, ExternalLink } from 'lucide-react'
import Button from './ui/Button'
import Card from './ui/Card'
import SettingIcon from './SettingIcon'
import { accountStatus, statusLabel, streakLabel, metricValue, publicTracking, signedMetric, publicProfileUrl } from './operationsModel'
import { AccountEditor, ReportEditor } from './OperationsEditor'

const stateIcons = { published: CheckCircle2, missed: Bell, pending: CalendarClock, paused: CirclePause }

export default function Operations({ accounts, reports, today, onSave, sync, initialAccountId = null }) {
  const [selected, setSelected] = useState(initialAccountId)
  const [editing, setEditing] = useState(null)
  const [reportEditor, setReportEditor] = useState(false)
  const items = accounts.map(account => {
    const status = accountStatus(account, reports, today)
    return { account, status, tracking: publicTracking(status.history, today) }
  })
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
        <div><h2>今日營運</h2><small>{today.replaceAll('-', '/')} ・公開資料追蹤</small></div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setEditing({})}>新增帳號</Button>
      </div>
      <div className="ops-overview">
        <Stat label="已更新" value={count('published')} tone="success" icon="completed" />
        <Stat label="尚未確認" value={count('pending')} tone="warning" icon="today" />
        <Stat label="未更新" value={count('missed')} tone="danger" icon="skipped" />
      </div>
      <div className="ops-heading"><h2>追蹤中的帳號</h2><small>{accounts.length} 個</small></div>
      {items.length ? <div className="ops-list">
        {items.map(({ account, status, tracking }) => <Card key={account.id} as="button" interactive
          className="ops-account-row" onClick={() => setSelected(account.id)}>
          <SettingIcon name="operations" size="large" />
          <div className="ops-account-copy">
            <strong>{account.name}</strong>
            <small>{account.platform} · {account.manager || '自行管理'}</small>
            <Status status={status} />
            {streakLabel(status) && <span className="ops-streak">{streakLabel(status)}</span>}
            {tracking.lastPostDate && <small>最近公開發布：{tracking.lastPostDate}</small>}
          </div>
          <ChevronRight aria-hidden="true" />
        </Card>)}
      </div> : <div className="ops-empty"><SettingIcon name="operations" size="large" />
        <strong>先加入要追蹤的帳號</strong><p>提供公開帳號連結，即可請小周查核回寫。</p></div>}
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

export function AccountDetail({ account, status, tracking, today, onEdit, onReport }) {
  const metrics = status.current || {}
  const { latest, latestReport, followerDelta, previousDate, lastPostDate, daysSince } = tracking
  const profileUrl = publicProfileUrl(account)
  const daily = metrics.publicSnapshot || {}
  return <>
    <Card className="ops-detail">
      <div className="ops-detail-header">
        <SettingIcon name="operations" size="large" />
        <div><h2>{account.name}</h2><small>{account.platform}{account.handle && ' · ' + account.handle} · {account.manager || '自行管理'}</small></div>
        <Button variant="ghost" size="sm" icon={Pencil} onClick={onEdit}>編輯</Button>
      </div>
      <Status status={status} />
      {streakLabel(status) && <p className="ops-streak">{streakLabel(status)}</p>}
      <small>最近公開發布：{lastPostDate || '尚未查到'}</small>
      {daysSince != null && <small>距最近公開發布 {daysSince} 日</small>}
      {profileUrl ? <a className="ops-profile-link" href={profileUrl} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />開啟公開帳號</a> : <small>尚未設定公開帳號連結</small>}
    </Card>
    <h2 className="visual-section-heading">公開內容 <small>{latestReport?.date || '尚無資料'}</small></h2>
    <div className="ops-metrics two">
      <Stat label="公開貼文" value={metricValue(latest.posts)} icon="prompt" />
      <Stat label="公開 Reels" value={metricValue(latest.reels)} icon="portfolio" />
      <Stat label="粉絲數" value={metricValue(latest.followers)} icon="assistant" />
      <Stat label="粉絲增減" value={signedMetric(followerDelta)} icon="breathing" />
    </div>
    {latest.contentScope && <small className="ops-data-note">內容範圍：{latest.contentScope}</small>}
    {followerDelta != null && <small className="ops-data-note">粉絲差值：{previousDate} 至 {latestReport.date} 的公開查核結果。</small>}
    <h2 className="visual-section-heading">可見互動</h2>
    <div className="ops-metrics two">
      <Stat label="公開留言數" value={metricValue(latest.comments)} icon="dialogue" />
      <Stat label="Reels 累計觀看" value={metricValue(latest.reelViews)} icon="visible" />
    </div>
    {latest.commentsScope && <small className="ops-data-note">留言範圍：{latest.commentsScope}</small>}
    {latest.viewsScope && <small className="ops-data-note">觀看範圍：{latest.viewsScope}</small>}
    <h2 className="visual-section-heading">今日發布 <small>{today}</small></h2>
    <div className="ops-metrics two">
      <Stat label="公開貼文" value={metricValue(daily.todayPosts)} icon="prompt" />
      <Stat label="公開 Reels" value={metricValue(daily.todayReels)} icon="portfolio" />
    </div>
    <small className="ops-data-note">— 代表未取得或無法確認，不代表 0。觀看數為公開累計值，非後台今日觀看。</small>
    <Card className="ops-detail">
      <div className="ops-heading"><h2>確認紀錄</h2><Button variant="secondary" size="sm" icon={Pencil} onClick={onReport}>查核紀錄</Button></div>
      <small>{metrics.checkedAt ? '最近查核：' + new Date(metrics.checkedAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' }) : '今天尚未查核'}</small>
      {metrics.source && <small>查核來源：{metrics.source}</small>}
      {metrics.note && <p>{metrics.note}</p>}
      {status.history.slice(0, 7).map(report => <div className="ops-history" key={report.key}>
        <span>{report.date}{report.publicSnapshot?.followers != null && <small> · 粉絲 {metricValue(report.publicSnapshot.followers)}</small>}</span><strong>{report.status === 'published' ? '已更新' : report.status === 'missed' ? '未更新' : '尚未確認'}</strong>
      </div>)}
    </Card>
  </>
}
