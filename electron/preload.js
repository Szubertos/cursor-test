const { contextBridge, ipcRenderer } = require('electron');

// Log exposed API for debugging
console.log('preload: exposing alarm API');
contextBridge.exposeInMainWorld('alarm', {
  getSettings: async () => {
    try {
      return await ipcRenderer.invoke('get-settings');
    } catch (e) {
      console.error('preload getSettings error', e);
      throw e;
    }
  },
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  onAlarm: (callback) => {
    const handler = (event, ...args) => callback(...args);
    ipcRenderer.on('alarm', handler);
    return () => ipcRenderer.removeListener('alarm', handler);
  },
  stopPlayback: () => {},
});
