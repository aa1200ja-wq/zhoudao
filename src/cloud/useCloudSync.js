import { useCallback, useEffect, useRef, useState } from 'react'
import { db } from '../db'
import { cloud } from './client'
import { syncRecords } from './sync'

export default function useCloudSync(reload) {
  const [session, setSession] = useState(null)
  const [owner, setOwner] = useState(null)
  const [online, setOnline] = useState(navigator.onLine)
  const [status, setStatus] = useState('本機儲存')
  const [conflicts, setConflicts] = useState([])
  const [lastSync, setLastSync] = useState(null)
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const reloadRef = useRef(reload)
  reloadRef.current = reload

  useEffect(() => {
    let active = true
    db.settings.get('cloudOwner').then(value => { if (active) setOwner(value?.uid || null) })
    const { data: listener } = cloud.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next)
    })
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      active = false
      listener.subscription.unsubscribe()
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  const uid = session?.user?.id
  const enabled = Boolean(uid && owner === uid)
  const run = useCallback(async resolution => {
    if (!enabled || !navigator.onLine || inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setStatus('同步中')
    try {
      const result = await syncRecords(uid, resolution)
      setConflicts(result.conflicts)
      setLastSync(Date.now())
      setStatus(result.conflicts.length ? '有同步衝突' : '雲端已同步')
      if (result.changed) await reloadRef.current()
    } catch (error) {
      setStatus('同步失敗：' + (error?.message || '請稍後重試'))
    } finally {
      setBusy(false)
      inFlight.current = false
    }
  }, [enabled, uid])

  useEffect(() => {
    if (!enabled || !online) return
    const refresh = () => { if (document.visibilityState !== 'hidden') run() }
    refresh()
    const id = window.setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [enabled, online, run])

  async function enable() {
    if (!uid || !navigator.onLine || (owner && owner !== uid)) return
    if (!window.confirm('啟用後，這台裝置的紀錄及圖片將同步到你的私人雲端。既有資料會保留，衝突會等待你選擇。確定啟用？')) return
    const { data, error } = await cloud.rpc('zhoudao_can_sync')
    if (error || !data) {
      setStatus('此帳號未獲授權，未上傳任何資料。')
      return
    }
    // Store only the binding ID, never tokens or passwords in the backup database.
    await db.settings.put({ key: 'cloudOwner', uid })
    setOwner(uid)
  }

  async function signOut() {
    if (inFlight.current) return
    const { error } = await cloud.auth.signOut({ scope: 'local' })
    if (error) { setStatus('登出失敗：' + error.message); return }
    setStatus('本機儲存')
    setConflicts([])
  }

  return { session, owner, enabled, online, status, conflicts, lastSync, busy,
    run, enable, signOut, homeStatus: enabled ? (online ? status.split('：')[0] : '離線・本機儲存') : '本機儲存' }
}
