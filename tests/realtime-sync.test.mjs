import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSyncScheduler } from '../src/cloud/syncScheduler.js'
import { observeLocalCommits } from '../src/cloud/observeLocalCommits.js'
import { subscribeRecordChanges } from '../src/cloud/realtime.js'

function fakeClock() {
  let next = 0
  const tasks = new Map()
  return {
    tasks,
    setTimer(fn) { const id = ++next; tasks.set(id, fn); return id },
    clearTimer(id) { tasks.delete(id) },
    async flush() {
      for (const [id, fn] of [...tasks]) {
        tasks.delete(id)
        fn()
      }
      await Promise.resolve()
      await Promise.resolve()
    },
  }
}

test('rapid saves and remote notifications coalesce to one sync', async () => {
  const clock = fakeClock()
  let runs = 0
  const q = createSyncScheduler({ perform: async () => { runs++ }, canRun: () => true, ...clock })
  q.request(); q.request(); q.request()
  assert.equal(clock.tasks.size, 1)
  await clock.flush()
  assert.equal(runs, 1)
})

test('a change during an active transfer is reconciled again without overlap', async () => {
  const clock = fakeClock()
  let runs = 0, finish
  const q = createSyncScheduler({
    canRun: () => true, ...clock,
    perform: async () => { if (++runs === 1) await new Promise(resolve => { finish = resolve }) },
  })
  const first = q.runNow()
  q.request(); q.request()
  assert.equal(runs, 1)
  finish()
  await first
  await clock.flush()
  assert.equal(runs, 2)
})

test('offline edits wait until reconnect, stop cancels a scheduled run', async () => {
  const clock = fakeClock()
  let online = false, runs = 0
  const q = createSyncScheduler({ ...clock, canRun: () => online, perform: async () => { runs++ } })
  q.request()
  assert.equal(clock.tasks.size, 0)
  online = true
  q.request()
  await clock.flush()
  assert.equal(runs, 1)
  q.request()
  q.stop()
  await clock.flush()
  assert.equal(runs, 1)
})

test('only committed eligible changes trigger sync and a transaction triggers once', () => {
  const hooks = new Map()
  const db = { table: name => ({ hook: (event, callback) => {
    const id = name + ':' + event
    if (callback) hooks.set(id, callback)
    else return { unsubscribe() { hooks.delete(id) } }
  } }) }
  let runs = 0
  const stop = observeLocalCommits(db, () => { runs++ })
  const callbacks = []
  const tx = { on(type, callback) { assert.equal(type, 'complete'); callbacks.push(callback) } }
  hooks.get('inbox:creating')('todo-id', {}, tx)
  hooks.get('projects:updating')({}, 'project-id', {}, tx)
  hooks.get('settings:updating')({}, 'cloudOwner', {}, tx)
  assert.equal(runs, 0)
  assert.equal(callbacks.length, 1)
  callbacks[0]()
  assert.equal(runs, 1)
  assert.ok(!hooks.has('syncMeta:creating'))
  stop()
  assert.equal(hooks.size, 0)
})

test('realtime filters each supported event by owner and unsubscribes', () => {
  const events = [], statuses = []
  let received = 0, statusCallback, removed = false
  const channel = {
    on(type, filter, callback) { events.push({ type, filter, callback }); return this },
    subscribe(callback) { statusCallback = callback; return this },
  }
  const cloud = { channel: () => channel, removeChannel(value) { assert.equal(value, channel); removed = true } }
  const stop = subscribeRecordChanges(cloud, 'owner-uuid', () => { received++ }, value => statuses.push(value))
  assert.deepEqual(events.map(e => e.filter.event), ['INSERT', 'UPDATE'])
  for (const item of events) assert.equal(item.filter.filter, 'user_id=eq.owner-uuid')
  statusCallback('SUBSCRIBED')
  events[0].callback()
  statusCallback('CHANNEL_ERROR')
  assert.equal(received, 2)
  assert.deepEqual(statuses, [true, false])
  stop()
  events[0].callback()
  assert.equal(received, 2)
  assert.equal(removed, true)
})
