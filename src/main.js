import './styles.css';
import { h, $, toast, escapeHtml } from './core/ui.js';
import { listFiles, deleteFile } from './core/store.js';
import { t, lang, setLang } from './core/i18n.js';
import { getLicense } from './core/license.js';
import { openFeedback, ping, siteUrl } from './core/site.js';
getLicense(); // generate + auto-activate the Free Edition product key on first launch

export const APPS = [
  { id: 'docs', icon: 'D', color: '#2563eb', load: () => import('./apps/docs.js') },
  { id: 'sheets', icon: 'S', color: '#16a34a', load: () => import('./apps/sheets.js') },
  { id: 'slides', icon: 'P', color: '#ea580c', load: () => import('./apps/slides.js') },
  { id: 'publisher', icon: 'Pb', color: '#0d9488', load: () => import('./apps/publisher.js') },
  { id: 'base', icon: 'B', color: '#9333ea', load: () => import('./apps/base.js') },
  { id: 'developer', icon: '</>', color: '#334155', load: () => import('./apps/developer.js') },
  { id: 'compare', icon: '⇄', color: '#ca8a04', load: () => import('./apps/compare.js') },
  { id: 'ai', icon: 'AI', color: '#db2777', load: () => import('./apps/aihub.js') },
];
const PAGES = { download: () => import('./pages/download.js'), about: () => import('./pages/about.js'), account: () => import('./pages/account.js') };

const appIcon = (a, size = 48) => h('span', { class: 'appicon', style: { background: a.color, width: size + 'px', height: size + 'px', fontSize: size * 0.36 + 'px' } }, a.icon);

let cleanup = null;
async function route() {
  const view = $('#view');
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const params = new URLSearchParams(qs || '');
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  view.innerHTML = ''; view.className = ''; view.removeAttribute('dir');
  $('#apptitle').textContent = '';
  const app = APPS.find((a) => a.id === path);
  try {
    if (app) {
      view.className = 'appview app-' + app.id;
      $('#apptitle').textContent = t(app.id);
      document.title = t(app.id) + ' · RRR Sheets 2026';
      view.append(h('div', { class: 'loading' }, 'Loading…'));
      const mod = await app.load();
      view.innerHTML = '';
      cleanup = (await mod.mount(view, params)) || null;
    } else if (PAGES[path]) {
      view.className = 'page'; if (lang === 'ur') view.dir = 'rtl';
      const mod = await PAGES[path]();
      mod.mount(view, { APPS, appIcon });
    } else {
      document.title = 'RRR Sheets 2026 · RRR Tech Limited';
      view.className = 'page portal'; if (lang === 'ur') view.dir = 'rtl';
      await portal(view);
    }
  } catch (e) {
    console.error(e);
    view.append(h('div', { class: 'error' }, 'Error: ' + e.message));
  }
  window.scrollTo(0, 0);
}

const LABEL = Object.fromEntries(APPS.map((a) => [a.id, a]));
async function portal(view) {
  const hr = new Date().getHours();
  const greet = lang === 'ur' ? t('welcome') : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const hero = h('section', { class: 'hero' },
    h('div', {}, h('h1', {}, greet), h('p', {}, t('tagline')),
      h('div', { class: 'hero-actions' },
        installBtn(),
        h('a', { class: 'button', href: '#/download' }, '⬇ ' + t('download')))),
    h('img', { src: './icons/icon-256.png', alt: 'RRR', class: 'hero-logo', width: 120, height: 120 }));
  const grid = h('section', { class: 'launcher' });
  for (const a of APPS) grid.append(h('a', { class: 'launch', href: '#/' + a.id }, appIcon(a, 56), h('b', {}, t(a.id)), h('small', {}, t(a.id + 'D'))));
  const recentWrap = h('section', { class: 'recent' }, h('div', { class: 'recent-head' }, h('h2', {}, t('recent')), h('input', { type: 'search', placeholder: t('search'), oninput: (e) => render(e.target.value) })));
  const table = h('div', { class: 'recent-list' });
  recentWrap.append(table);
  const files = await listFiles();
  function render(q = '') {
    table.innerHTML = '';
    const f2 = files.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
    if (!f2.length) table.append(h('p', { class: 'muted' }, t('noFiles')));
    for (const f of f2.slice(0, 50)) {
      const a = LABEL[f.app]; if (!a) continue;
      table.append(h('div', { class: 'recent-row' },
        appIcon(a, 28), h('a', { href: `#/${f.app}?id=${f.id}` }, f.name), h('small', {}, t(f.app)), h('small', {}, new Date(f.updated).toLocaleString()),
        h('button', { class: 'tb', title: t('delete'), onclick: async (e) => { if (confirm(t('delete') + ' "' + f.name + '"?')) { await deleteFile(f.id); files.splice(files.indexOf(f), 1); render(q); } } }, '🗑')));
    }
  }
  render();
  view.append(hero, h('h2', { class: 'sect' }, t('apps')), grid, recentWrap,
    h('footer', { class: 'foot' }, h('div', {}, 'Powered by ', h('b', {}, 'RRR Tech Limited'), ' · © 2026'), h('div', { class: 'foot-links' }, h('a', { href: '#/about' }, t('about')), h('a', { href: '#', onclick: (e) => { e.preventDefault(); openFeedback(); } }, 'Send feedback'), h('a', { href: siteUrl('/privacy/'), target: '_blank', rel: 'noopener' }, 'Privacy'), h('a', { href: siteUrl('/terms/'), target: '_blank', rel: 'noopener' }, 'Terms'), h('a', { href: siteUrl('/licenses/'), target: '_blank', rel: 'noopener', class: 'tiny' }, 'Licences'))));
}

// PWA install prompt
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; document.querySelectorAll('.installbtn').forEach((b) => (b.hidden = false)); });
export function installBtn() {
  const b = h('button', { class: 'primary installbtn', hidden: !deferredPrompt, onclick: async () => {
    if (!deferredPrompt) return toast('Use your browser menu → Install / Add to Home screen');
    deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; b.hidden = true;
  } }, '⤓ ' + t('install'));
  return b;
}

// theme + lang
$('#themeBtn').onclick = () => { const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; localStorage.setItem('rrr.theme', n); };
const langBtn = $('#langBtn');
const applyLangBtn = () => (langBtn.textContent = lang === 'ur' ? 'English' : 'اردو');
langBtn.onclick = () => { setLang(lang === 'ur' ? 'en' : 'ur'); applyLangBtn(); route(); };
setLang(lang); applyLangBtn();

window.addEventListener('hashchange', route);
route();
$('#fbBtn').onclick = () => { const a = location.hash.replace(/^#\/?/, '').split('?')[0]; openFeedback(APPS.some((x) => x.id === a) ? a : 'general'); };
// splash screen
const splash = document.getElementById('splash');
if (splash) { const shown = sessionStorage.getItem('rrr.splash'); setTimeout(() => { splash.classList.add('out'); setTimeout(() => splash.remove(), 500); }, shown ? 150 : 1100); sessionStorage.setItem('rrr.splash', '1'); }
setTimeout(() => ping(), 4000);

// Service worker (only on http(s), not in Electron file://)
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !import.meta.env.DEV && !window.Capacitor?.isNativePlatform?.()) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true, onOfflineReady() { toast(t('offlineReady')); } })).catch(() => {});
}
