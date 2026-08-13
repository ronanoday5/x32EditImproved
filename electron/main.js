const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const isDev = process.argv.includes('--dev');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1200,
    minHeight: 720,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 18 },
    backgroundColor: '#10121a',
    show: false,
    paintWhenInitiallyHidden: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true,
      v8CacheOptions: 'bypassHeatCheck',
      backgroundThrottling: false
    },
    icon: path.join(app.getAppPath(), 'assets', 'icon.icns')
  });

  // Harden navigation / popups / permissions
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) e.preventDefault();
  });

  // Load the main HTML file cleanly using app.getAppPath()
  mainWindow.loadFile(path.join(app.getAppPath(), 'index.html'));

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[RENDERER CONSOLE] level=${level}: ${message} (${sourceId}:${line})`);
  });

  let shown = false;
  const showNow = () => {
    if (shown || !mainWindow) return;
    shown = true;
    mainWindow.show();
    if (isDev) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  };

  // Show as soon as ready, with a 100ms safety fallback so window never stalls
  mainWindow.once('ready-to-show', showNow);
  mainWindow.webContents.once('dom-ready', () => setTimeout(showNow, 50));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// macOS native menu
function buildMenu() {
  const template = [
    {
      label: 'X32 Edit Improved',
      submenu: [
        { label: 'About X32 Edit Improved', role: 'about' },
        { type: 'separator' },
        { label: 'Hide X32 Edit Improved', role: 'hide' },
        { label: 'Hide Others', role: 'hideOthers' },
        { type: 'separator' },
        { label: 'Quit', accelerator: 'Cmd+Q', role: 'quit' }
      ]
    },
    {
      label: 'File',
      submenu: [
        { label: 'Save Scene', accelerator: 'Cmd+S', click: () => mainWindow?.webContents.send('menu-save-scene') },
        { label: 'Load Scene...', accelerator: 'Cmd+O', click: () => mainWindow?.webContents.send('menu-load-scene') },
        { type: 'separator' },
        { label: 'Close Window', role: 'close' }
      ]
    },
    {
      label: 'Mixer',
      submenu: [
        { label: 'Clear All Solos', accelerator: 'Cmd+Shift+S', click: () => mainWindow?.webContents.send('clear-solos') },
        { label: 'Recall Snapshot', accelerator: 'Cmd+R', click: () => mainWindow?.webContents.send('recall-snapshot') },
        { type: 'separator' },
        { label: 'Connect to Mixer...', accelerator: 'Cmd+K', click: () => mainWindow?.webContents.send('open-connect') }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Toggle Full Screen', role: 'togglefullscreen', accelerator: 'Ctrl+Cmd+F' },
        { type: 'separator' },
        { label: 'Reset Zoom', role: 'resetZoom' },
        { label: 'Zoom In', role: 'zoomIn' },
        { label: 'Zoom Out', role: 'zoomOut' }
      ]
    },
    {
      label: 'Window',
      role: 'windowMenu'
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
  const { session } = require('electron');
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
          "img-src 'self' data:; font-src 'self'; connect-src 'self' ws: wss:; " +
          "object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
        ]
      }
    });
  });

  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC handlers for scene file save/load (main process owns filesystem I/O)
const fs = require('fs');

ipcMain.handle('dialog-save-scene', async (_event, payload = {}) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Scene File',
    defaultPath: payload.defaultPath || 'my_scene.scn',
    filters: [
      { name: 'X32 Scene (.scn)', extensions: ['scn'] },
      { name: 'X32 Scene (legacy)', extensions: ['x32scene'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  if (result.canceled || !result.filePath) {
    return { ok: false, canceled: true };
  }
  try {
    let filePath = result.filePath;
    if (!/\.(scn|x32scene)$/i.test(filePath)) {
      filePath = `${filePath}.scn`;
    }
    const content = typeof payload.content === 'string' ? payload.content : '';
    await fs.promises.writeFile(filePath, content, 'utf8');
    return { ok: true, path: filePath };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('dialog-open-scene', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Load Scene File',
    filters: [
      { name: 'X32 Scene Files', extensions: ['scn', 'x32scene', 'json'] }
    ],
    properties: ['openFile']
  });
  if (result.canceled || !result.filePaths?.[0]) {
    return { ok: false, canceled: true };
  }
  try {
    const filePath = result.filePaths[0];
    const text = await fs.promises.readFile(filePath, 'utf8');
    return { ok: true, path: filePath, name: path.basename(filePath), text };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});
