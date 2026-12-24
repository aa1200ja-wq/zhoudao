import { useEffect, useState } from 'react'
import { db } from './db'
import { getOperations, isOperationKey, accountStatus, taipeiDate } from './operationsModel'

export default function useOperations() {
  const [rows, setRows] = useState([])
  const [today, setToday] = useState(taipeiDate)
  useEffect(() => {
    const update = () => setToday(taipeiDate())
    const timer = window.setInterval(update, 30000)
    document.addEventListener('visibilitychange', update)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', update) }
  }, [])

  async function reload() {
    setRows(await db.settings.filter(row => isOperationKey(row.key)).toArray())
  }
  async function save(row) {
    await db.settings.put({ ...row, updatedAt: Date.now() })
    await reload()
  }
  const { accounts, reports } = getOperations(rows)
  const pending = accounts.filter(account => ['pending', 'missed'].includes(accountStatus(account, reports, today).state)).length
  return { accounts, reports, today, pending, reload, save }
}
