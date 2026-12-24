// Coalesce rapid saves and server events; a request during a sync is never lost.
export function createSyncScheduler({
  perform, canRun, delay = 300, setTimer = setTimeout, clearTimer = clearTimeout,
}) {
  let timer = null
  let running = false
  let pending = false
  let stopped = false

  function request() {
    if (stopped) return
    pending = true
    if (running || timer !== null || !canRun()) return
    timer = setTimer(() => {
      timer = null
      if (pending) void runNow()
    }, delay)
  }

  async function runNow(resolution) {
    if (stopped) return
    if (running || !canRun()) {
      pending = true
      return
    }
    if (timer !== null) {
      clearTimer(timer)
      timer = null
    }
    running = true
    pending = false
    try {
      await perform(resolution)
    } finally {
      running = false
      if (pending && !stopped) request()
    }
  }

  function stop() {
    stopped = true
    pending = false
    if (timer !== null) clearTimer(timer)
    timer = null
  }

  return { request, runNow, stop }
}
