import { app, BrowserWindow, ipcMain, protocol, Tray, Menu, dialog, nativeImage } from 'electron'
// GPU acceleration is disabled automatically on Windows to avoid disk cache permission errors.
// app.disableHardwareAcceleration() is no longer called.
// Debug: where settings will be written
console.log('electron userData path:', app.getPath('userData'))
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
// Register media scheme before any Electron APIs are used
protocol.registerSchemesAsPrivileged([
  { scheme: 'media', privileges: { standard: true, secure: true } },
])

import { getSettings, saveSettings } from './settingsStore.js'
import { startScheduler } from './alarmScheduler.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// Protocol registration already handled above

let mainWindow
let tray

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // Disable web‑security so local file:// URLs can be loaded from the
      // http://localhost:5178 Vite server.  This is acceptable for a
      // development build.  In production the app should use a custom
      // protocol or bundle the media.
      webSecurity: false,
      allowRunningInsecureContent: true,
    },
    show: false, // start hidden; show via tray
  })
  // Log any console messages from the renderer to the main process console
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log('renderer console:', message)
  })
  const devServer = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5174';
  mainWindow.loadURL(devServer);
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('renderer finished loading');
  });
  mainWindow.on('close', (e) => {
    e.preventDefault()
    mainWindow.hide()
  })
}

function setupIPC() {
  ipcMain.handle('get-settings', async () => getSettings())
  ipcMain.handle('save-settings', async (_event, settings) => {
    await saveSettings(settings)
    return true
  })
  ipcMain.handle('pick-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
    })
    if (result.canceled || result.filePaths.length === 0) return null
    const folderPath = result.filePaths[0]
    const folderLabel = path.basename(folderPath)
    const settings = getSettings()
    settings.folderLabel = folderLabel
    settings.folderPath = folderPath
    await saveSettings(settings)
    return { folderLabel, folderPath }
  })
}

// Removed media protocol support – using file:// paths instead.

function setupTray() {
  // Use a small red PNG from assets for the tray icon
  const iconPath = path.join(__dirname, 'assets', 'tray.png')
  const icon = nativeImage.createFromPath(iconPath)
  tray = new Tray(icon)
  // Log tray creation to a file so we can verify it via logs
  const logPath = path.join(__dirname, 'tray.log')
  fs.writeFileSync(logPath, 'created', 'utf8')
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show', click: () => mainWindow.show() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ])
  tray.setContextMenu(contextMenu)
  tray.on('click', () => mainWindow.show())
}

app.whenReady().then(() => {
  // Windows specific app ID – required for tray icon stability
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.example.moviealarm')
  }
  // (GPU acceleration already disabled earlier)

  createWindow()
  setupIPC()
  // setupProtocol() was removed – using file:// paths
  setupTray()
  startScheduler(mainWindow)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
