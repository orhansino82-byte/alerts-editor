const { contextBridge, ipcRenderer } = require('electron');

// جسر آمن محدود: حفظ وفتح ملفات فقط، بدون أي وصول آخر للنظام
const api = {
  isElectron: true,
  saveFile: (defaultName, arrayBuffer) =>
    ipcRenderer.invoke('alert-editor:save-file', { defaultName, data: arrayBuffer }),
  openFile: () => ipcRenderer.invoke('alert-editor:open-file'),
  pickFolder: () => ipcRenderer.invoke('alert-editor:pick-folder'),
  saveToFolder: (folder, name, arrayBuffer) =>
    ipcRenderer.invoke('alert-editor:save-to-folder', { folder, name, data: arrayBuffer })
};
contextBridge.exposeInMainWorld('alertEditor', api);
contextBridge.exposeInMainWorld('alert-editor', api);
