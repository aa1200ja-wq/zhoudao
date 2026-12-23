export function reconcile({ local, localMissing, remote, base, equal, choice }) {
  if (choice === 'local') return 'push'
  if (choice === 'cloud') return 'pull'
  if (!remote) return localMissing ? 'skip' : 'push'
  if (equal) return 'accept'
  if (!base) return localMissing ? 'pull' : 'conflict'
  const localChanged = local !== base.hash
  const remoteChanged = remote.revision !== base.revision
  if (localChanged && remoteChanged) return 'conflict'
  if (localChanged) return 'push'
  if (remoteChanged) return 'pull'
  return 'skip'
}
