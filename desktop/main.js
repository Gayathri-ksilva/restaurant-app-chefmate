const { app, BrowserWindow, Menu, ipcMain, dialog, globalShortcut } = require('electron');
const path = require('path');
const fs   = require('fs');

function createWindow() {

  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
      webSecurity: true
    },
    icon: path.join(__dirname, 'assets/icon.png') 
  });


  Menu.setApplicationMenu(null);

  mainWindow.loadFile('index.html');

  globalShortcut.register('CmdOrCtrl+N', () => {
    mainWindow.webContents.send('menu-new-order');
  });

  globalShortcut.register('CmdOrCtrl+P', () => {
    mainWindow.webContents.send('menu-print');
  });

}

// ── Excel save handler ────────────────────────────────────────
ipcMain.handle('save-excel', async (event, { buffer, filename }) => {
  const win = BrowserWindow.getFocusedWindow();
  const { filePath, canceled } = await dialog.showSaveDialog(win, {
    title:       'Save Excel Report',
    defaultPath: filename,
    filters:     [{ name: 'Excel Files', extensions: ['xlsx'] }],
  });
  if (canceled || !filePath) return { success: false };
  try {
    fs.writeFileSync(filePath, Buffer.from(buffer));
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});
