import { useState } from 'react'
import { db } from './db'
import { isDailyRecordKey, makeJournalRecord } from './dailyRecordModel'

export default function useDailyRecords() {
  const [records, setRecords] = useState([])
  async function reload() {
    setRecords(await db.settings.filter(row => isDailyRecordKey(row.key)).toArray())
  }
  async function save(draft) {
    const existing = draft.key ? await db.settings.get(draft.key) : null
    if (draft.key && (!existing || !isDailyRecordKey(draft.key))) throw new Error('找不到這筆紀錄。')
    const record = makeJournalRecord({ ...existing, ...draft }, Date.now(), existing?.id)
    await db.settings.put({ ...existing, ...record })
    await reload()
  }
  async function remove(key) {
    if (!isDailyRecordKey(key)) return
    await db.settings.delete(key)
    await reload()
  }
  return { records, reload, save, remove }
}
