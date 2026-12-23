export const DEFAULT_BREATHING = {
  breathingEnabled: true,
  breathingAmplitude: 7.5,
  breathingDuration: 5,
}

function bounded(value, fallback, min, max) {
  if (value == null || !Number.isFinite(Number(value))) return fallback
  return Math.min(max, Math.max(min, Number(value)))
}

export function normalizeBreathing(saved) {
  return {
    breathingEnabled: saved?.breathingEnabled !== false,
    breathingAmplitude: bounded(saved?.breathingAmplitude, 7.5, 0, 10),
    breathingDuration: bounded(saved?.breathingDuration, 5, 2, 8),
  }
}

export function breathingStyle(saved) {
  const { breathingEnabled, breathingAmplitude, breathingDuration } = normalizeBreathing(saved)
  return {
    '--breath-x': 1 + (breathingEnabled ? breathingAmplitude : 0) / 160,
    '--breath-y': 1 + (breathingEnabled ? breathingAmplitude : 0) / 100,
    '--breath-duration': breathingDuration + 's',
    '--breath-play': breathingEnabled && breathingAmplitude > 0 ? 'running' : 'paused',
  }
}
