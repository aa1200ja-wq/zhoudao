import { useCallback, useEffect, useRef, useState } from 'react'
import { db } from '../db'
import { cloud } from './client'
import { syncRecords } from './sync'
import { createSyncScheduler } from './syncScheduler'
import { observeLocalCommits } from './observeLocalCommits'
import { subscribeRecordChanges } from './realtime'

export default function useCloudSync(reload, ready = false) {
  const [session, setSession] = useState(null)
  const [owner, setOwner] = useState(null)
  const [online, setOnline] = useState(navigator.onLine)
  const [status, setStatus] = useState('本機儲存')
  const [conflicts, setConflicts] = useState([])
  const [lastSync, setLastSync] = useState(null)
  const [busy, setBusy] = useState(false)
  const [realtime, setRealtime] = useState(false)
  const schedulerRef = useRef(null)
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
  const perform = useCallback(async resolution => {
    if (!enabled || !ready || !navigator.onLine || inFlight.current) return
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
  }, [enabled, uid, ready])

  useEffect(() => {
    if (!enabled || !ready || !uid) return
    const scheduler = createSyncScheduler({
      perform,
      canRun: () => navigator.onLine && document.visibilityState !== 'hidden',
    })
    schedulerRef.current = scheduler
    const refresh = () => scheduler.request()
    const stopLocal = observeLocalCommits(db, refresh)
    const stopRealtime = subscribeRecordChanges(cloud, uid, refresh, setRealtime)
    refresh()
    // Reconcile on foreground, reconnection and a safety poll even if realtime is unavailable.
    const id = window.setInterval(refresh, 15000)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      scheduler.stop()
      schedulerRef.current = null
      stopLocal()
      stopRealtime()
      setRealtime(false)
      window.clearInterval(id)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [enabled, uid, ready, perform])

  const run = useCallback(resolution => schedulerRef.current?.runNow(resolution), [])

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

  return { session, owner, enabled, online, status, conflicts, lastSync, busy, realtime: online && realtime,
    run, enable, signOut, homeStatus: enabled ? (online ? status.split('：')[0] : '離線・本機儲存') : '本機儲存' }
}
