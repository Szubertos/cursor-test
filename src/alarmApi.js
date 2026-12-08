const STORAGE_KEY = 'movie-alarm-settings'

export const defaultSettings = {
  time: '07:00',
  armed: false,
  folderLabel: '',
  rampMinutes: 2,
}

function clampRamp(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return defaultSettings.rampMinutes
  return Math.min(60, Math.max(0, Math.round(n)))
}

function normalizeTime(value) {
  if (typeof value !== 'string') return defaultSettings.time
  const match = value.match(/^(\d{2}):(\d{2})/)
  if (!match) return defaultSettings.time
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return defaultSettings.time
  return `${match[1]}:${match[2]}`
}

export function normalizeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  return {
    time: normalizeTime(src.time),
    armed: Boolean(src.armed),
    folderLabel: typeof src.folderLabel === 'string' ? src.folderLabel : '',
    folderPath: typeof src.folderPath === 'string' ? src.folderPath : '',
    rampMinutes: clampRamp(src.rampMinutes ?? defaultSettings.rampMinutes),
  }
}

export function hasDesktopShell() {
  return typeof window !== 'undefined' && window.alarm != null
}

function readBrowserSettings() {
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'))
  } catch {
    return { ...defaultSettings }
  }
}

function writeBrowserSettings(settings) {
  const next = normalizeSettings(settings)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Private mode or a full disk should not block the screen.
  }
  return next
}

export async function getSettings() {
  if (hasDesktopShell()) return normalizeSettings(await window.alarm.getSettings())
  return readBrowserSettings()
}

export async function saveSettings(settings) {
  const next = normalizeSettings(settings)
  if (hasDesktopShell()) return normalizeSettings(await window.alarm.saveSettings(next))
  return writeBrowserSettings(next)
}

export async function pickFolder() {
  if (hasDesktopShell()) return window.alarm.pickFolder()
  return null
}

export function onAlarm(listener) {
  if (hasDesktopShell() && typeof window.alarm.onAlarm === 'function') {
    return window.alarm.onAlarm(listener)
  }
  return () => {}
}
