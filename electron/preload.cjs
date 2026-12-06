const { contextBridge, ipcRenderer } = require('electron');
let productKey = null; try { productKey = ipcRenderer.sendSync('rrr-product-key'); } catch (e) {}
contextBridge.exposeInMainWorld('rrrDesktop', { platform: process.platform, version: '2.1.0', productKey });
