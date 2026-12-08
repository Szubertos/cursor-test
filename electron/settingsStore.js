import { app } from 'electron'
import fs from 'fs'
import path from 'path'

// Use a dedicated sub‑folder so that permissions are less likely to be
// affected by the system's roaming policy.  Create the folder if it does not
// exist.
// Try the default userData folder first; if writing fails, fall back to D:\MovieAlarm
let settingsPath;
const userDir = path.join(app.getPath('userData'), 'MovieAlarm');
try {
  if (!fs.existsSync(userDir)) fs.mkdirSync(userDir, { recursive: true });
  const testPath = path.join(userDir, 'test.json');
  fs.writeFileSync(testPath, 'test');
  fs.unlinkSync(testPath);
  settingsPath = path.join(userDir, 'settings.json');
} catch (e) {
  console.warn('userData not writable, falling back to D:\\MovieAlarm');
  const dDir = 'D:\\MovieAlarm';
  if (!fs.existsSync(dDir)) fs.mkdirSync(dDir, { recursive: true });
  settingsPath = path.join(dDir, 'settings.json');
}
const defaultSettings = {
  time: '07:00',
  armed: false,
  folderLabel: '',
  folderPath: '',
  rampMinutes: 2,
}

export function getSettings() {
  try {
    const data = fs.readFileSync(settingsPath, 'utf-8')
    const parsed = JSON.parse(data)
    return { ...defaultSettings, ...parsed }
  } catch {
    return { ...defaultSettings }
  }
}

export async function saveSettings(settings) {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2))
    console.log('Settings saved to', settingsPath);
  } catch (e) {
    console.error('Failed to write settings', e)
  }
}
