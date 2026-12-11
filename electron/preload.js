const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('fossil', { quit: () => ipcRenderer.send('quit'), desktop: true });
