import { SettingTitle, SettingLabel, SettingActionIcon } from './SettingIcon'
import { useState } from 'react'
import { cloud } from './cloud/client'

const LABELS = { projects: '專案', library: '圖庫', inbox: '待辦',
  settings: '設定', portfolio: '作品集', activity: '活動紀錄' }

export default function CloudSettings({ sync }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function authenticate(register) {
    if (!email.trim() || password.length < 8) {
      setMessage('請輸入電子郵件與至少 8 字元密碼。')
      return
    }
    setBusy(true)
    try {
      const result = register
        ? await cloud.auth.signUp({ email: email.trim(), password, options: {
          emailRedirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href,
        } })
        : await cloud.auth.signInWithPassword({ email: email.trim(), password })
      if (result.error) throw result.error
      setPassword('')
      setMessage(register && !result.data.session
        ? '請到信箱完成電子郵件驗證，再回小周登入。' : '登入成功。')
    } catch (error) {
      setMessage(error.message)
    } finally { setBusy(false) }
  }

  return <details className="settings-card setting-accordion">
    <summary>
      <SettingTitle icon="cloud" title="私人雲端同步" description={sync.homeStatus} size="large" />
      <span className="accordion-chevron">⌄</span>
    </summary>
    <div className="accordion-body cloud-settings">
      {!sync.session ? <>
        <p>請用你的 Supabase 帳戶電子郵件建立小周的登入帳號。手機離線紀錄不需登入。</p>
        <label className="assistant-field"><SettingLabel icon="mail">電子郵件</SettingLabel>
          <input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="assistant-field"><SettingLabel icon="password">密碼</SettingLabel>
          <input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        <div className="pwa-action-grid">
          <button className="primary" disabled={busy || !sync.online} onClick={() => authenticate(false)}><SettingActionIcon name="login" />登入</button>
          <button className="secondary" disabled={busy || !sync.online} onClick={() => authenticate(true)}><SettingActionIcon name="create" />首次建立帳號</button>
        </div>
      </> : <>
        <p>{sync.session.user.email}</p>
        {sync.owner && sync.owner !== sync.session.user.id
          ? <p role="alert">這台裝置已綁定其他帳號；為保護本機資料，請以原帳號登入。</p>
          : !sync.enabled
            ? <><button className="primary full" disabled={!sync.online} onClick={sync.enable}><SettingActionIcon name="cloud" />啟用同步</button><p role="status">{sync.status}</p></>
            : <>
              <p role="status">{sync.online ? sync.status : '離線：恢復連線後會自動同步。'}</p>
              <div className="cloud-sync-mode" role="status">
                <span aria-hidden="true" className={'cloud-sync-dot' + (sync.realtime ? ' connected' : '')} />
                {!sync.online ? '離線・本機儲存' : sync.realtime ? '即時同步已連線' : '定期同步・15 秒備援'}
              </div>
              {sync.lastSync && <small>最近檢查：{new Date(sync.lastSync).toLocaleString('zh-TW')}</small>}
              <button className="primary full" disabled={sync.busy || !sync.online} onClick={() => sync.run()}><SettingActionIcon name="update" />立即同步</button>
              {sync.conflicts.map(item => <div className="cloud-conflict" key={item.key}>
                <strong>{LABELS[item.collection]}：{item.title}</strong>
                <p>兩份資料不同，已暫停這筆的同步。可先匯出本機備份。</p>
                <div className="pwa-action-grid">
                  <button className="secondary" disabled={sync.busy || !sync.online}
                    onClick={() => window.confirm('保留本機這筆並取代雲端版本？') && sync.run({ ...item, choice: 'local' })}><SettingActionIcon name="storage" />保留本機</button>
                  <button className="secondary" disabled={sync.busy || !sync.online}
                    onClick={() => window.confirm('保留雲端這筆並取代本機版本？') && sync.run({ ...item, choice: 'cloud' })}><SettingActionIcon name="cloud" />保留雲端</button>
                </div>
              </div>)}
            </>}
        <button className="ghost full" disabled={sync.busy} onClick={sync.signOut}><SettingActionIcon name="logout" />登出（保留本機資料）</button>
      </>}
      {message && <p role="status">{message}</p>}
    </div>
  </details>
}
