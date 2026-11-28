const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('rrrDesktop', { platform: process.platform, version: '1.0.0' });
