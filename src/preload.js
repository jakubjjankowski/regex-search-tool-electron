// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: () => ipcRenderer.invoke('open-file'),
  saveFile: (content) => ipcRenderer.invoke('save-file', content),
  copyToClipboard: (text) => {
    // Use the clipboard API via the renderer process
    return navigator.clipboard.writeText(text);
  },
  // Listen for application menu actions
  onMenuAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('menu-action', listener);
    // Return unsubscribe function
    return () => ipcRenderer.removeListener('menu-action', listener);
  }
});
