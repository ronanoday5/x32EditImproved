const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const handler = () => {
    try {
      callback();
    } catch (err) {
      console.error(`electronAPI handler error (${channel}):`, err);
    }
  };
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

// Expose safe IPC bridge to renderer (web) process
contextBridge.exposeInMainWorld('electronAPI', {
  // Scene file management — main process reads/writes file contents
  saveSceneText: (payload) => ipcRenderer.invoke('dialog-save-scene', payload),
  openSceneText: () => ipcRenderer.invoke('dialog-open-scene'),
  // Back-compat aliases
  saveScene: (payload) => ipcRenderer.invoke('dialog-save-scene', payload),
  openScene: () => ipcRenderer.invoke('dialog-open-scene'),

  // Menu-triggered actions (one-way from main to renderer)
  onMenuSaveScene: (callback) => subscribe('menu-save-scene', callback),
  onMenuLoadScene: (callback) => subscribe('menu-load-scene', callback),
  onClearSolos: (callback) => subscribe('clear-solos', callback),
  onOpenConnect: (callback) => subscribe('open-connect', callback),
  onRecallSnapshot: (callback) => subscribe('recall-snapshot', callback)
});
