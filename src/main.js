import './styles.css';
import './workspace.css';
import { installWorkspaceChrome } from './core/workspace-chrome.js';
import { h, $, toast, escapeHtml } from './core/ui.js';
import { listFiles, deleteFile } from './core/store.js';
import { t, lang, setLang } from './core/i18n.js';
import { getLicense } from './core/license.js';
import { openFeedback, ping, siteUrl } from './core/site.js';
getLicense(); // generate + auto-activate the Free Edition product key on first launch

const cleaningModule = import.meta.glob('./views/clean.js')['./views/clean.js'];
export const APPS = [
  { id: 'docs', icon: 'D', color: '#2563eb', load: () => import('./apps/docs.js') },
  { id: 'sheets', icon: 'S', color: '#16a34a', load: () => import('./apps/sheets.js') },
  { id: 'slides', icon: 'P', color: '#ea580c', load: () => import('./apps/slides.js') },
  { id: 'publisher', icon: 'Pb', color: '#0d9488', load: () => import('./apps/publisher.js') },
  { id: 'base', icon: 'B', color: '#9333ea', load: () => import('./apps/base.js') },
  { id: 'developer', icon: '</>', color: '#334155', load: () => import('./apps/developer.js') },
  { id: 'compare', icon: '⇄', color: '#ca8a04', load: () => import('./apps/compare.js') },
  { id: 'clean', icon: 'CL', color: '#0e7490', load: async () => {
    // Feature can be omitted from standalone preview builds.
    if (!cleaningModule) return { mount: (view) => view.append(h('p', { class: 'loading' }, 'Data Cleaning is unavailable in this build.')) };
    const { cleanView, mountClean } = await cleaningModule();
    return { mount(view, params) { view.innerHTML = cleanView(); return mountClean(view, params); } };
  } },
  { id: 'converter', icon: 'CV', color: '#334ca3', load: () => import('./apps/ai-office.js').then(({ mountConverter }) => ({ mount: mountConverter })) },
  { id: 'ai', icon: 'AI', color: '#db2777', load: () => import('./apps/aihub.js') },
  { id: 'ai-office', icon: 'AO', color: '#6d28d9', load: () => import('./apps/ai-office.js') },
  { id: 'notes', icon: 'N', color: '#0f766e', load: () => import('./apps/notes.js') },
  { id: 'outlook', icon: 'O', color: '#2563eb', load: () => import('./apps/outlook.js') },
  { id: 'settings', icon: '⚙', color: '#475569', load: () => import('./apps/settings.js') },
];
const PAGES = { download: () => import('./pages/download.js'), about: () => import('./pages/about.js'), account: () => import('./pages/account.js') };

const appIcon = (a, size = 48) => h('span', { 'aria-hidden': 'true', class: 'appicon', style: { background: a.color, width: size + 'px', height: size + 'px', fontSize: size * 0.36 + 'px' } }, a.icon);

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
      document.title = t(app.id) + ' · RRR Office 2026';
      view.append(h('div', { class: 'loading' }, 'Loading…'));
      const mod = await app.load();
      view.innerHTML = '';
      cleanup = (await mod.mount(view, params)) || null;
      installWorkspaceChrome(view, app, APPS, t);
    } else if (PAGES[path]) {
      view.className = 'page'; if (lang === 'ur') view.dir = 'rtl';
      const mod = await PAGES[path]();
      mod.mount(view, { APPS, appIcon });
    } else {
      document.title = 'RRR Office 2026 · RRR Tech Limited';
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
  const search = h('input', { class: 'office-search', type: 'search', placeholder: 'Search apps and recent files…', 'aria-label': 'Search apps and recent files' });
  const hero = h('section', { class: 'office-welcome' },
    h('div', { class: 'office-welcome-copy' },
      h('span', { class: 'office-eyebrow' }, 'RRR OFFICE 2026 · WORKSPACE'),
      h('h1', {}, greet),
      h('p', {}, 'Create documents, spreadsheets and presentations. Your files stay on this device unless you choose to share or sync them.'),
      search),
    h('div', { class: 'office-welcome-mark' }, h('img', { src: './icons/icon-256.png', alt: 'RRR Office', width: 92, height: 92 })));
  const quick = h('section', { class: 'quick-create' },
    h('div', { class: 'office-section-head' }, h('h2', {}, 'Create something new'), h('span', { class: 'muted' }, 'Start with a blank file')),
    h('div', { class: 'create-grid' },
      h('a', { class: 'create-card', href: '#/docs' }, appIcon(APPS[0], 42), h('span', {}, h('b', {}, 'Blank document'), h('small', {}, 'RRR Word'))),
      h('a', { class: 'create-card', href: '#/sheets' }, appIcon(APPS[1], 42), h('span', {}, h('b', {}, 'Blank workbook'), h('small', {}, 'RRR Excel'))),
      h('a', { class: 'create-card', href: '#/slides' }, appIcon(APPS[2], 42), h('span', {}, h('b', {}, 'Blank presentation'), h('small', {}, 'RRR PowerPoint')))));
  const grid = h('section', { class: 'office-apps' },
    h('div', { class: 'office-section-head' }, h('h2', {}, 'Your applications'), h('span', { class: 'muted' }, 'Create, edit and manage files on this device')),
    h('div', { class: 'launcher' }));
  const appGrid = grid.querySelector('.launcher');
  for (const a of APPS) {
    const card = h('a', { class: 'launch', href: '#/' + a.id, 'data-app-search': (t(a.id) + ' ' + t(a.id + 'D') + ' ' + a.id).toLowerCase() },
      appIcon(a, 48), h('b', {}, t(a.id)), h('small', {}, t(a.id + 'D')));
    appGrid.append(card);
  }
  const recentWrap = h('section', { class: 'recent office-recent' },
    h('div', { class: 'recent-head' }, h('h2', {}, 'Recent files'), h('span', { class: 'muted' }, 'Stored locally on this device')));
  const table = h('div', { class: 'recent-list' });
  recentWrap.append(table);
  const files = await listFiles();
  function render(q = '') {
    table.innerHTML = '';
    const f2 = files.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
    if (!f2.length) table.append(h('p', { class: 'muted' }, q ? 'No matching recent files.' : 'Your recent files will appear here.'));
    for (const f of f2.slice(0, 50)) {
      const a = LABEL[f.app]; if (!a) continue;
      table.append(h('div', { class: 'recent-row' },
        appIcon(a, 28), h('a', { href: `#/${f.app}?id=${f.id}` }, f.name), h('small', {}, t(f.app)), h('small', {}, new Date(f.updated).toLocaleString()),
        h('button', { class: 'tb', title: t('delete'), onclick: async () => { if (confirm(t('delete') + ' "' + f.name + '"?')) { await deleteFile(f.id); files.splice(files.indexOf(f), 1); render(q); } } }, '🗑')));
    }
  }
  render();
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    appGrid.querySelectorAll('.launch').forEach((card) => { card.hidden = !!q && !card.dataset.appSearch.includes(q); });
    render(q);
  });
  view.append(hero, quick, grid, recentWrap,
    h('footer', { class: 'foot' }, h('div', {}, 'Powered by ', h('b', {}, 'RRR Tech Limited'), ' · © 2026'),
      h('div', { class: 'foot-links' }, h('a', { href: '#/about' }, t('about')),
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); openFeedback(); } }, 'Send feedback'),
        h('a', { href: siteUrl('/privacy/'), target: '_blank', rel: 'noopener' }, 'Privacy'),
        h('a', { href: siteUrl('/terms/'), target: '_blank', rel: 'noopener' }, 'Terms'),
        h('a', { href: siteUrl('/licenses/'), target: '_blank', rel: 'noopener', class: 'tiny' }, 'Licences'))));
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
  let updateSW;
  const updateBanner = h('div', { class: 'rrr-update-banner', style: 'position:fixed;z-index:9999;left:16px;right:16px;bottom:16px;max-width:720px;margin:auto;padding:14px 16px;border:1px solid var(--border);border-radius:14px;background:var(--panel);color:var(--text);box-shadow:0 12px 40px #0003;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap' },
    h('span', {}, 'A new RRR Office update is ready. Save your work before installing it.'),
    h('div', { class: 'row' },
      h('button', { class: 'primary', onclick: () => updateSW?.(true) }, 'Update now'),
      h('button', { onclick: () => updateBanner.remove() }, 'Later')));
  import('virtual:pwa-register').then(({ registerSW }) => {
    updateSW = registerSW({
      immediate: true,
      onOfflineReady() { toast(t('offlineReady')); },
      onNeedRefresh() { if (!document.body.contains(updateBanner)) document.body.append(updateBanner); },
    });
  }).catch(() => {});
}
