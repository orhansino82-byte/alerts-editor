const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0b0b0d',
    title: 'محرر الأليرتات — مزيل الخلفية',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // روابط خارجية (إن وجدت) تفتح بالمتصفح، لا داخل البرنامج
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// حفظ ملف مصدّر بحوار حفظ ويندوز
ipcMain.handle('alert-editor:save-file', async (event, { defaultName, data }) => {
  const ext = path.extname(defaultName || '').replace('.', '') || 'webm';
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'حفظ الملف المصدّر',
    defaultPath: defaultName || 'alert-editor-export.webm',
    filters: [
      { name: ext.toUpperCase(), extensions: [ext] },
      { name: 'كل الملفات', extensions: ['*'] }
    ]
  });
  if (result.canceled || !result.filePath) return { saved: false, canceled: true };
  await fs.promises.writeFile(result.filePath, Buffer.from(data));
  return { saved: true, filePath: result.filePath };
});

// اختيار ملف فيديو/صورة من الجهاز
ipcMain.handle('alert-editor:open-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'اختر فيديو أو صورة',
    properties: ['openFile'],
    filters: [
      { name: 'فيديو وصور', extensions: ['mp4', 'webm', 'mov', 'mkv', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] },
      { name: 'كل الملفات', extensions: ['*'] }
    ]
  });
  if (result.canceled || !result.filePaths.length) return { canceled: true };
  const filePath = result.filePaths[0];
  const data = await fs.promises.readFile(filePath);
  return { canceled: false, name: path.basename(filePath), data: data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) };
});

// اختيار مجلد لحفظ نتائج معالجة الدفعات
ipcMain.handle('alert-editor:pick-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'اختر مجلد حفظ نتائج الدفعة',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths.length) return { canceled: true };
  return { canceled: false, folder: result.filePaths[0] };
});

// حفظ ملف داخل مجلد الدفعة (اسم الملف فقط، بدون مسارات)
ipcMain.handle('alert-editor:save-to-folder', async (event, { folder, name, data }) => {
  if (!folder || typeof folder !== 'string') return { saved: false };
  const safeName = path.basename(String(name || 'alert-editor-export.webm'));
  const filePath = path.join(folder, safeName);
  await fs.promises.writeFile(filePath, Buffer.from(data));
  return { saved: true, filePath };
});
