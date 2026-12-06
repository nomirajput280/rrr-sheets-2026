const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const referencePath = path.join(root, 'dist', 'reference', 'index.html');
const appPath = path.join(root, 'dist', 'assets');
const html = fs.readFileSync(referencePath, 'utf8');
const dataMatch = html.match(/var D=(\{[\s\S]*?\});/);
assert.ok(dataMatch, 'Reference catalogue data must be embedded in the generated page');
const data = JSON.parse(dataMatch[1]);

assert.equal(data.shortcuts.length, 83, 'Expected all 83 shortcut entries');
assert.equal(data.formulas.length, 127, 'Expected all 127 formula help entries');
assert.ok(html.includes('data-copy'), 'Copy actions must be available');
assert.ok(html.includes('rrr-office-shortcuts.csv'), 'Shortcut CSV export must be wired');
assert.ok(html.includes('rrr-office-formulas.csv'), 'Formula CSV export must be wired');
assert.ok(html.includes('rrr-office-formulas.json'), 'Formula JSON export must be wired');
assert.ok(fs.existsSync(path.join(root, 'dist', 'sw.js')), 'PWA service worker must be generated');
assert.ok(fs.existsSync(path.join(root, 'dist', 'app.html')), 'Web app entry must be generated');
assert.ok(fs.existsSync(path.join(root, 'dist', '_worker.js')), 'Cloudflare worker bundle must be generated');

const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
assert.ok(main.includes('office-welcome'), 'Office workspace dashboard must be present');
assert.ok(main.includes('Blank document') && main.includes('Blank workbook') && main.includes('Blank presentation'), 'Quick-create actions must be present');
console.log('PASS RRR Office reference catalogue, exports, dashboard and offline build artifacts');
