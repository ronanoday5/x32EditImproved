const { contextBridge, ipcRenderer } = require('electron');

// Expose safe IPC bridge to renderer (web) process
contextBridge.exposeInMainWorld('electronAPI', {
  // Scene file management
  saveScene: () => ipcRenderer.invoke('dialog-save-scene'),
  openScene: () => ipcRenderer.invoke('dialog-open-scene'),

  // Menu-triggered actions (one-way from main to renderer)
  onMenuSaveScene: (callback) => ipcRenderer.on('menu-save-scene', callback),
  onMenuLoadScene: (callback) => ipcRenderer.on('menu-load-scene', callback),
  onClearSolos: (callback) => ipcRenderer.on('clear-solos', callback),
  onOpenConnect: (callback) => ipcRenderer.on('open-connect', callback)
});
