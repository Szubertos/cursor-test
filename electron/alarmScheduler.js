import { isPlayableName } from '../src/lib/playable.js'
import path from 'path'
import { pathToFileURL } from 'url'
import fs from 'fs'
import { app } from 'electron'

export function startScheduler(mainWindow) {
  setInterval(() => tick(mainWindow), 1000)
}

function tick(mainWindow) {
  console.log('tick called')
  const settings = getSettings()
  if (!settings.armed) return
  const now = new Date()
  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  const [hourStr, minuteStr] = settings.time.split(':')
  let targetMinutes = parseInt(hourStr, 10) * 60 + parseInt(minuteStr, 10)
  // If the target time has already passed today, treat it as tomorrow.
  if (currentMinutes >= targetMinutes) {
    targetMinutes += 24 * 60
  }
  // Convert current time to minutes in the same reference frame.
  let currentRef = currentMinutes
  if (currentMinutes < targetMinutes % (24 * 60)) {
    // we are before the target within the same day
    currentRef = currentMinutes
  } else {
    // we are after the target, adjust to tomorrow's minutes
    currentRef = currentMinutes + 24 * 60
  }
  if (currentRef < targetMinutes) return
  const logPath = path.join(app.getPath('userData'), 'alarm.log')
  const logMsg = `alarm trigger at ${now.toISOString()}\n`
  try { fs.appendFileSync(logPath, logMsg) } catch (e) { console.error('log error', e) }
  settings.armed = false
  saveSettings(settings)
  const folder = settings.folderPath
  if (!folder) {
    console.warn('Alarm triggered but no folder set in settings')
    return
  }
  const files = fs.readdirSync(folder).filter((f) => isPlayableName(f))
  if (files.length === 0) {
    console.warn('Alarm triggered but no playable files in folder', folder)
    return
  }
  const idx = Math.floor(Math.random() * files.length)
  const file = files[idx]
  const fileUrl = pathToFileURL(path.join(folder, file)).href
  const event = { src: fileUrl, label: file }
  if (mainWindow && mainWindow.webContents) {
    console.log('Sending alarm event to renderer', event)
    mainWindow.show()
    mainWindow.webContents.send('alarm', event)
  }
}

import { getSettings, saveSettings } from './settingsStore.js'

