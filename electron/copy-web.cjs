const fs = require('node:fs');
const path = require('node:path');

const source = path.resolve(__dirname, '..', 'dist');
const target = path.join(__dirname, 'app');

if (!fs.existsSync(path.join(source, 'app.html'))) {
  throw new Error('Web build not found. Run the root npm build before packaging Electron.');
}
fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(source, target, { recursive: true });
for (const entry of ['downloads', 'shots', '_worker.js', 'og-image.png']) {
  fs.rmSync(path.join(target, entry), { recursive: true, force: true });
}
console.log('Copied offline web app into Electron package.');
