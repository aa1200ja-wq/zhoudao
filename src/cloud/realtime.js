// Events are only hints: always reconcile the actual rows with revision checks.
export function subscribeRecordChanges(cloud, uid, onChange, onStatus) {
  let active = true
  const channel = cloud.channel('zhoudao-records:' + uid)
  // The app deletes records by writing tombstones; hard DELETE events cannot be owner-filtered.
  for (const event of ['INSERT', 'UPDATE']) {
    channel.on('postgres_changes', {
      event, schema: 'public', table: 'zhoudao_records',
      filter: 'user_id=eq.' + uid,
    }, () => { if (active) onChange() })
  }
  channel.subscribe(status => {
      if (!active) return
      onStatus(status === 'SUBSCRIBED')
      if (status === 'SUBSCRIBED') onChange() // Catch up after reconnect.
    })
  return () => {
    active = false
    void cloud.removeChannel(channel)
  }
}
