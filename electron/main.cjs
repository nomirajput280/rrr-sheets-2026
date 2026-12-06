// RRR Office 2026 desktop shell (Electron). Serves the offline web app from app:// .
const { app, BrowserWindow, protocol, net, shell, Menu, ipcMain } = require('electron');
const fs = require('fs');
const crypto = require('crypto');
// Product key: created on the first launch after install and kept in the user's app-data folder.
const ALPH = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function checksum(body) { let a = 0, b = 0; for (const ch of body) { const v = ALPH.indexOf(ch); a = (a + v + 1) % 1021; b = (b + a) % 1021; } const n = (a * 31 + b) % 1024; return ALPH[n >> 5] + ALPH[n & 31]; }
function productKey() {
  const f = path.join(app.getPath('userData'), 'license.json');
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (/^RRR26-/.test(j.key)) return j.key; } catch {}
  const body = [...crypto.randomBytes(18)].map((x) => ALPH[x % 32]).join('');
  const key = 'RRR26-' + (body + checksum(body)).match(/.{5}/g).join('-');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ key, edition: 'Free', activated: new Date().toISOString() }, null, 2));
  return key;
}
ipcMain.on('rrr-product-key', (e) => { e.returnValue = productKey(); });
const path = require('path');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const ROOT = path.join(__dirname, 'app');

const APP_ROUTES = { docs: 'RRR Word', sheets: 'RRR Excel', slides: 'RRR PowerPoint', publisher: 'RRR Publisher', base: 'RRR Access', developer: 'RRR Developer', compare: 'RRR Data Compare', ai: 'RRR AI Hub', 'ai-office': 'RRR AI Office', notes: 'RRR OneNote', outlook: 'RRR Outlook', settings: 'Workspace & Backup' };
function requestedApp() {
  const arg = process.argv.find((x) => x.startsWith('--app='));
  const id = arg ? arg.slice(6) : '';
  return Object.prototype.hasOwnProperty.call(APP_ROUTES, id) ? id : '';
}
function createWindow(appId = '') {
  const appName = APP_ROUTES[appId] || 'RRR Office 2026';
  const win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 900, minHeight: 600, title: appName,
    icon: path.join(__dirname, 'build', 'icon.png'), backgroundColor: '#f4f6fb', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, spellcheck: true },
  });
  win.loadURL('app://rrr/app.html' + (appId ? '#/' + appId : ''));
  // external links (AI Hub etc.) open in the system browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?:|mailto:)/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; } return { action: 'allow' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); if (/^(https?:|mailto:)/i.test(url)) shell.openExternal(url); } });
}

const menu = Menu.buildFromTemplate([
  { label: 'File', submenu: [{ label: 'Office Home', accelerator: 'CmdOrCtrl+H', click: () => createWindow('') }, { type: 'separator' }, { role: 'quit' }] },
  { label: 'Apps', submenu: Object.entries(APP_ROUTES).map(([id, name]) => ({ label: name, click: () => createWindow(id) })) },
  { role: 'editMenu' },
  { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { type: 'separator' }, { role: 'toggleDevTools' }] },
  { label: 'Help', submenu: [{ label: 'About RRR Office 2026', click: (_, w) => w && w.loadURL('app://rrr/app.html#/about') }, { label: 'Website', click: () => shell.openExternal('https://rrr-sheets-2026.pages.dev') }] },
]);

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname); if (p === '/' || !p) p = '/app.html';
    const file = path.resolve(ROOT, '.' + p);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(menu);
  createWindow(requestedApp());
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(requestedApp()); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
