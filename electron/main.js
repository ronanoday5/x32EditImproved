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
      webSecurity: false,
      v8CacheOptions: 'bypassHeatCheck',
      backgroundThrottling: false
    },
    icon: path.join(app.getAppPath(), 'assets', 'icon.icns')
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
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': ["default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'"]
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

// IPC handlers for file dialogs (scene save/load)
ipcMain.handle('dialog-save-scene', async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Scene File',
    defaultPath: 'my_scene.x32scene',
    filters: [{ name: 'X32 Scene Files', extensions: ['x32scene', 'json'] }]
  });
  return result;
});

ipcMain.handle('dialog-open-scene', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Load Scene File',
    filters: [{ name: 'X32 Scene Files', extensions: ['x32scene', 'json'] }],
    properties: ['openFile']
  });
  return result;
});
