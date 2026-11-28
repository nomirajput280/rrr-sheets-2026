import { h } from '../core/ui.js';
import { t } from '../core/i18n.js';

export function mount(view, { APPS, appIcon }) {
  view.append(
    h('div', { class: 'card', style: 'display:flex;gap:20px;align-items:center;flex-wrap:wrap' }, h('img', { src: './icons/icon-256.png', width: 96, height: 96, style: 'border-radius:22px', alt: '' }),
      h('div', {}, h('h1', { style: 'margin:0' }, 'RRR Sheets 2026'), h('p', { style: 'margin:4px 0' }, 'A free, offline-first office suite by ', h('b', {}, 'RRR Tech Limited'), '.'), h('p', { class: 'muted', style: 'margin:0' }, 'Version 1.0.0 · Made in Pakistan 🇵🇰'))),
    h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Our promise'), h('ul', {},
      h('li', {}, 'Free to use. No account needed.'), h('li', {}, 'Works offline after first load. Your files are stored on your own device, not on our servers.'),
      h('li', {}, 'Opens and saves common formats: .docx, .xlsx, .csv, .pptx, .pdf, .sqlite.'),
      h('li', {}, 'AI Hub links to third-party AI services. If you use a paid plan there, you pay that provider directly; RRR Tech Limited charges nothing.'))),
    h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Apps in the suite'), h('div', { class: 'launcher' }, ...APPS.map((a) => h('a', { class: 'launch', href: '#/' + a.id }, appIcon(a, 40), h('b', {}, t(a.id)), h('small', {}, t(a.id + 'D')))))),
    h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Open-source components'), h('p', { class: 'muted' }, 'RRR Sheets 2026 is built with these open-source libraries, bundled for offline use:'),
      h('ul', {}, ...['HyperFormula (GPL-3.0): spreadsheet formulas', 'SheetJS Community Edition (Apache-2.0): Excel/CSV files', 'Chart.js (MIT): charts', 'docx (MIT) and mammoth (BSD-2): Word files', 'PptxGenJS (MIT): PowerPoint files', 'jsPDF (MIT) and html2canvas (MIT): PDF and images', 'sql.js / SQLite (MIT / public domain): database', 'CodeMirror 6 (MIT): code editor', 'jsdiff (BSD-3): comparisons', 'idb-keyval (Apache-2.0): local storage'].map((x) => h('li', {}, x))),
      h('p', { class: 'muted' }, 'Because HyperFormula is used under GPL-3.0, RRR Sheets 2026 is distributed as free software under GPL-3.0. Microsoft, Word, Excel, PowerPoint, Publisher and Access are trademarks of Microsoft; RRR Sheets is an independent product and is not affiliated with Microsoft. All AI service names belong to their owners.')),
  );
}
