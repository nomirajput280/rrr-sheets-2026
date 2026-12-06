const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const pkg = require('./package.json');
const base = __dirname;
const load = (name) => fs.readFileSync(path.join(base, name), 'utf8');

function start(launchId, lock = true) {
  const app = new EventEmitter();
  const windows = [];
  const protocol = {
    registerSchemesAsPrivileged() {},
    handle() { protocol.installed = true; },
  };
  let ready;
  const appReady = new Promise((resolve) => { ready = resolve; });
  Object.assign(app, {
    isPackaged: true,
    setAppUserModelId(id) { app.modelId = id; },
    requestSingleInstanceLock: () => lock,
    whenReady: () => appReady,
    quit() { app.didQuit = true; },
  });
  class Window extends EventEmitter {
    constructor(options) {
      super();
      this.options = options;
      this.webContents = Object.assign(new EventEmitter(), {
        getURL: () => this.url,
        setWindowOpenHandler() {},
      });
      windows.push(this);
    }
    static getAllWindows() { return windows; }
    setAppDetails(details) { this.details = details; }
    setTitle(title) { this.title = title; }
    loadURL(url) {
      assert.equal(protocol.installed, true, 'offline protocol must exist before a window loads');
      this.url = url;
    }
  }
  const electron = {
    app, BrowserWindow: Window, protocol,
    Menu: { buildFromTemplate: (template) => template, setApplicationMenu(menu) { app.menu = menu; } },
    ipcMain: new EventEmitter(),
  };
  vm.runInNewContext(load('main.cjs'), {
    __dirname: base,
    require: (name) => name === 'electron' ? electron : require(name),
    process: { platform: 'win32', execPath: 'C:\\Program Files\\RRR Office 2026.exe', argv: ['rrr.exe', '--app=' + launchId] },
  }, { filename: 'main.cjs' });
  return { app, ready, appReady, windows };
}

test('every Windows shortcut launches its intended offline workspace and owns a distinct taskbar identity', async () => {
  const installer = load('installer.nsh');
  assert.ok(installer.includes('"--app=' + '$' + '{ID}"'));
  assert.ok(installer.includes('"' + '$' + '{APP_ID}.' + '$' + '{ID}"'));
  const entries = [...installer.matchAll(/!insertmacro RrrModule ([\w-]+) "([^"]+)"/g)];
  const expected = ['docs', 'sheets', 'spreadsheet', 'slides', 'publisher', 'base', 'developer', 'compare', 'clean', 'converter', 'ai', 'ai-office', 'notes', 'outlook', 'settings'];
  assert.deepEqual(entries.map((entry) => entry[1]), expected);
  const { app, ready, appReady, windows } = start('docs');
  app.emit('second-instance', null, ['rrr.exe', '--app=sheets']);
  ready();
  await appReady;
  for (const id of expected.slice(2)) app.emit('second-instance', null, ['rrr.exe', '--app=' + id]);
  assert.equal(app.menu.find((item) => item.label === 'Apps').submenu.length, entries.length);
  assert.equal(app.modelId, pkg.build.appId);
  assert.equal(windows.length, entries.length);
  for (const [index, [, id, label]] of entries.entries()) {
    const window = windows[index];
    assert.equal(window.options.title, label);
    assert.equal(window.url, 'app://rrr/app.html#/' + (id === 'spreadsheet' ? 'sheets' : id));
    assert.equal(window.details.appId, pkg.build.appId + '.' + id);
    assert.equal(window.details.relaunchDisplayName, label);
    assert.equal(window.details.relaunchCommand, '"C:\\Program Files\\RRR Office 2026.exe" --app=' + id);
    assert.ok(installer.includes('Delete "$SMPROGRAMS\\RRR Tech Limited\\' + label + '.lnk"'));
  }
  const spreadsheet = windows[2];
  spreadsheet.emit('page-title-updated', { preventDefault() {} }, 'RRR Excel · RRR Office 2026');
  assert.equal(spreadsheet.title, 'RRR Spreadsheet · RRR Office 2026');
});

test('unknown routes fall back to Office Home and a secondary process does not start another profile', async () => {
  const primary = start('constructor');
  primary.ready();
  await primary.appReady;
  assert.equal(primary.windows[0].url, 'app://rrr/app.html');
  const second = start('docs', false);
  second.ready();
  await second.appReady;
  assert.equal(second.app.didQuit, true);
  assert.equal(second.windows.length, 0);
});
