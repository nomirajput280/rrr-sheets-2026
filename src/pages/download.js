import { h } from '../core/ui.js';
import { installBtn } from '../main.js';

const PLATFORMS = [
  { id: 'windows', icon: '🪟', title: 'Windows 10 / 11', file: 'RRR-Sheets-2026-Setup.exe', how: ['Download the Setup .exe', 'Double-click it. If SmartScreen appears, click "More info" → "Run anyway" (the app is not code-signed yet).', 'Choose the install folder and finish. Start "RRR Sheets 2026" from the Start menu.'] },
  { id: 'linux', icon: '🐧', title: 'Linux (AppImage)', file: 'RRR-Sheets-2026.AppImage', how: ['Download the .AppImage', 'Make it executable: chmod +x RRR-Sheets-2026*.AppImage', 'Double-click or run ./RRR-Sheets-2026*.AppImage'] },
  { id: 'android', icon: '🤖', title: 'Android (APK)', file: 'RRR-Sheets-2026.apk', how: ['Download the APK on your phone', 'Tap it and allow "Install unknown apps" for your browser/WhatsApp', 'Tap Install. Works fully offline.'] },
  { id: 'mac', icon: '🍎', title: 'macOS', file: null, how: ['Native .dmg coming soon.', 'For now use the web app: open it in Safari → File → "Add to Dock", or in Chrome/Edge → Install icon in the address bar.'] },
  { id: 'ios', icon: '📱', title: 'iPhone / iPad', file: null, how: ['Open this site in Safari', 'Tap the Share button → "Add to Home Screen"', 'Open RRR Sheets from the home screen. It works offline.'] },
];

export async function mount(view) {
  let man = {};
  try { man = await (await fetch('./downloads/manifest.json', { cache: 'no-cache' })).json(); } catch {}
  view.append(h('h1', {}, 'Download RRR Sheets 2026'), h('p', { class: 'muted' }, 'Free for everyone. All apps work offline and your files stay on your own device. Version ' + (man.version || '1.0.0') + '.'),
    h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, '⚡ Fastest: install the web app (all devices)'), h('p', {}, 'Chrome, Edge, Brave or Samsung Internet: click the install button below (or the install icon in the address bar). On iPhone use Safari → Share → Add to Home Screen. After the first visit it works without internet.'), installBtn()));
  const grid = h('div', { class: 'dl-grid' });
  for (const p of PLATFORMS) {
    const m = man[p.id];
    const link = m?.url ? h('a', { class: 'button primary', href: m.url, download: '' }, `⬇ Download ${m.size ? '(' + m.size + ')' : ''}`) : p.file ? h('span', { class: 'pill' }, 'Available on request · coming to this page soon') : h('span', { class: 'pill' }, 'Use the web app');
    grid.append(h('div', { class: 'dl-card' }, h('h3', {}, p.icon + ' ' + p.title), link, h('ol', {}, ...p.how.map((s) => h('li', {}, s)))));
  }
  view.append(grid, h('p', { class: 'muted', style: 'margin-top:16px' }, 'Tip: in the desktop and mobile apps, files you save stay in the app. Use Export (.docx, .xlsx, .pptx, PDF) to share them with others.'));
}
