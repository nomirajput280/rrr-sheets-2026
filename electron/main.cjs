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

// Keep launch IDs stable: installer shortcuts and pinned tasks refer to them.
const APP_MODEL_ID = require('./package.json').build.appId;
const APP_ROUTES = {
  'docs': { name: 'RRR Word', route: 'docs' },
  'sheets': { name: 'RRR Excel', route: 'sheets' },
  'spreadsheet': { name: 'RRR Spreadsheet', route: 'sheets' },
  'slides': { name: 'RRR PowerPoint', route: 'slides' },
  'publisher': { name: 'RRR Publisher', route: 'publisher' },
  'base': { name: 'RRR Access', route: 'base' },
  'developer': { name: 'RRR Developer', route: 'developer' },
  'compare': { name: 'RRR Data Compare', route: 'compare' },
  'clean': { name: 'RRR Data Cleaning', route: 'clean' },
  'converter': { name: 'RRR File Converter', route: 'converter' },
  'ai': { name: 'RRR AI Hub', route: 'ai' },
  'ai-office': { name: 'RRR AI Office', route: 'ai-office' },
  'notes': { name: 'RRR OneNote', route: 'notes' },
  'outlook': { name: 'RRR Outlook', route: 'outlook' },
  'settings': { name: 'Workspace & Backup', route: 'settings' },
};
function requestedApp(argv = process.argv) {
  const arg = argv.find((value) => value.startsWith('--app='));
  const id = arg?.slice(6) ?? '';
  return Object.hasOwn(APP_ROUTES, id) ? id : '';
}
function createWindow(appId = '') {
  const launch = APP_ROUTES[appId];
  const appName = launch?.name || 'RRR Office 2026';
  const win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 900, minHeight: 600, title: appName,
    icon: path.join(ROOT, 'icons', 'icon-256.png'), backgroundColor: '#f4f6fb', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, spellcheck: true },
  });
  if (process.platform === 'win32' && app.isPackaged && launch) {
    win.setAppDetails({
      appId: APP_MODEL_ID + '.' + appId,
      relaunchCommand: '"' + process.execPath + '" --app=' + appId,
      relaunchDisplayName: appName,
    });
  }
  if (appId === 'spreadsheet') {
    // Spreadsheet is a separate shortcut and window for the same workbook engine.
    win.on('page-title-updated', (event, title) => {
      if (/#\/sheets(?:\?|$)/.test(win.webContents.getURL())) {
        event.preventDefault();
        win.setTitle(title.replace(/^.*?(?= · |$)/, appName));
      }
    });
  }
  win.loadURL('app://rrr/app.html' + (launch ? '#/' + launch.route : ''));
  // external links (AI Hub etc.) open in the system browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?:|mailto:)/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; } return { action: 'allow' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); if (/^(https?:|mailto:)/i.test(url)) shell.openExternal(url); } });
}

function buildMenu() {
  return Menu.buildFromTemplate([
    { label: 'File', submenu: [{ label: 'Office Home', accelerator: 'CmdOrCtrl+H', click: () => createWindow('') }, { type: 'separator' }, { role: 'quit' }] },
    { label: 'Apps', submenu: Object.entries(APP_ROUTES).map(([id, { name }]) => ({ label: name, click: () => createWindow(id) })) },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { type: 'separator' }, { role: 'toggleDevTools' }] },
    { label: 'Help', submenu: [{ label: 'About RRR Office 2026', click: (_, w) => w && w.loadURL('app://rrr/app.html#/about') }, { label: 'Website', click: () => shell.openExternal('https://rrr-sheets-2026.pages.dev') }] },
  ]);
}

if (process.platform === 'win32') app.setAppUserModelId(APP_MODEL_ID);

// Multiple launchers share the same offline profile. A second launch asks
// the running shell for an independent window instead of racing that profile.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  const pendingLaunches = [];
  let shellReady = false;
  app.on('second-instance', (_event, argv) => {
    const id = requestedApp(argv);
    if (shellReady) createWindow(id);
    else pendingLaunches.push(id);
  });
  app.whenReady().then(() => {
    protocol.handle('app', (req) => {
      const u = new URL(req.url);
      let p = decodeURIComponent(u.pathname); if (p === '/' || !p) p = '/app.html';
      const file = path.resolve(ROOT, '.' + p);
      if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return new Response('Forbidden', { status: 403 });
      return net.fetch(pathToFileURL(file).toString());
    });
    Menu.setApplicationMenu(buildMenu());
    shellReady = true;
    createWindow(requestedApp());
    for (const id of pendingLaunches.splice(0)) createWindow(id);
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(requestedApp()); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
