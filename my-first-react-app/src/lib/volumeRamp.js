export function volumeRamp(elapsedMs, rampMinutes) {
  const minutes = Number(rampMinutes)
  const duration = (Number.isFinite(minutes) ? minutes : 0) * 60 * 1000
  if (duration <= 0) return 1
  const elapsed = Number(elapsedMs)
  if (!Number.isFinite(elapsed) || elapsed <= 0) return 0
  return Math.min(1, elapsed / duration)
}
