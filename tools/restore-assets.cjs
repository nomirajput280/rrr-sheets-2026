// Restores binary files (icons, images, gradle wrapper) that are stored base64-encoded in tools/assets/.
// Needed because the repository was published through a text-only API. Safe to run repeatedly.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'assets');
const idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
const blobs = {};
for (let i = 0; i < idx.chunks; i++) Object.assign(blobs, JSON.parse(fs.readFileSync(path.join(dir, `blobs-${i}.json`), 'utf8')));
const root = path.join(__dirname, '..');
let n = 0;
for (const [p, h] of Object.entries(idx.paths)) {
  const out = path.join(root, p);
  if (fs.existsSync(out)) continue;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(blobs[h], 'base64'));
  n++;
}
console.log(`restored ${n} binary files`);
