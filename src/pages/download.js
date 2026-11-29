import { h } from '../core/ui.js';
import { installBtn } from '../main.js';
import { SITE, VERSION } from '../core/site.js';

const PLATFORMS = [
  { id: 'windows', icon: '🪟', title: 'Windows 10 / 11', how: ['Download the installer.', 'If SmartScreen appears, click "More info" → "Run anyway" (not code-signed yet).', 'Start "RRR Sheets 2026" from the Start menu.'] },
  { id: 'android', icon: '🤖', title: 'Android', how: ['Download the APK on your phone.', 'Allow "Install unknown apps" if asked.', 'Tap Install. Works fully offline.'] },
  { id: 'linux', icon: '🐧', title: 'Linux (AppImage)', how: ['Download the AppImage.', 'chmod +x RRR-Sheets-2026*.AppImage', 'Run it.'] },
  { id: 'mac', icon: '🍎', title: 'macOS', web: true, how: ['Open the web app in Safari → File → Add to Dock, or Chrome/Edge → Install.', 'A native .dmg is coming.'] },
  { id: 'ios', icon: '📱', title: 'iPhone / iPad', web: true, how: ['Open the web app in Safari.', 'Share → Add to Home Screen.'] },
];

export async function mount(view) {
  let man = {};
  try { man = (await (await fetch(SITE + '/api/content', { cache: 'no-cache' })).json()).manifest || {}; } catch {}
  view.append(h('h1', {}, 'Download RRR Sheets 2026'), h('p', { class: 'muted' }, `Free for everyone. Latest version ${man.version || VERSION}. All apps work offline and your files stay on your own device.`),
    h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, '⚡ Install the web app (all devices)'), h('p', {}, 'Chrome, Edge, Brave or Samsung Internet: click Install below or the install icon in the address bar. On iPhone use Safari → Share → Add to Home Screen.'), installBtn()));
  const grid = h('div', { class: 'dl-grid' });
  for (const p of PLATFORMS) {
    const m = man[p.id] || {};
    const link = p.web ? h('a', { class: 'button', href: SITE + '/app.html', target: '_blank', rel: 'noopener' }, 'Open web app →') : h('a', { class: 'button primary', href: `${SITE}/api/download?platform=${p.id}&src=app`, target: '_blank', rel: 'noopener' }, `⬇ Download ${m.size ? '(' + m.size + ')' : ''}`);
    grid.append(h('div', { class: 'dl-card' }, h('h3', {}, p.icon + ' ' + p.title), m.label ? h('small', { class: 'muted' }, m.label) : '', link, h('ol', {}, ...p.how.map((s) => h('li', {}, s)))));
  }
  view.append(grid, h('p', { class: 'muted', style: 'margin-top:16px' }, 'Tip: files you save stay in the app on this device. Use Export (.docx, .xlsx, .pptx, PDF) to share them.'));
}
