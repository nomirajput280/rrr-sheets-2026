import { h } from '../core/ui.js';
import { t } from '../core/i18n.js';
import { getLicense } from '../core/license.js';
import { VERSION, siteUrl, openFeedback } from '../core/site.js';

export function mount(view, { APPS, appIcon }) {
  const lic = getLicense();
  const why = [['💸', 'Free, forever', 'No subscription, no trial, no adverts.'], ['📴', 'Works offline', 'Keep working without internet.'], ['🔒', 'Private', 'Your files stay on your device.'], ['⌨️', 'Familiar', 'Office-style menus and shortcuts.'], ['📂', 'Compatible', '.docx, .xlsx, .pptx, .csv, PDF, SQLite.'], ['🇵🇰', 'Made in Pakistan', 'Urdu right-to-left and PKR formats built in.']];
  view.append(
    h('div', { class: 'about-hero' }, h('img', { src: './icons/icon-256.png', width: 96, height: 96, alt: '' }),
      h('div', {}, h('h1', {}, 'RRR Sheets 2026'), h('p', { class: 'lead' }, 'The free, private, offline office suite. Everything you need for documents, spreadsheets, presentations and more, in one app.'),
        h('p', { class: 'meta' }, `Version ${VERSION} · Powered by `, h('b', {}, 'RRR Tech Limited'), ' · Made in Pakistan 🇵🇰'),
        h('p', { class: 'meta' }, '🔑 ' + lic.edition + ' Edition · Product key ', h('code', {}, lic.key), ' · ', h('a', { href: '#/account' }, 'Account')))),
    h('div', { class: 'why-grid' }, ...why.map(([i, a, b]) => h('div', { class: 'card why' }, h('div', { class: 'why-ic' }, i), h('b', {}, a), h('small', { class: 'muted' }, b)))),
    h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Eight apps, one suite'), h('div', { class: 'launcher' }, ...APPS.map((a) => h('a', { class: 'launch', href: '#/' + a.id }, appIcon(a, 40), h('b', {}, t(a.id)), h('small', {}, t(a.id + 'D')))))),
    h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Our promise'), h('ul', {},
      h('li', {}, 'Free to use for everyone, with no account.'), h('li', {}, 'Your documents are stored on your own device, never on our servers.'),
      h('li', {}, 'AI Hub links to third-party AI services. If you choose a paid plan there, you pay that provider directly; RRR Tech Limited charges nothing.')),
      h('div', { class: 'row', style: 'gap:10px;flex-wrap:wrap' }, h('button', { class: 'primary', onclick: () => openFeedback() }, '💬 Send feedback'), h('a', { class: 'button', href: siteUrl('/'), target: '_blank', rel: 'noopener' }, '🌐 Website'), h('a', { class: 'button', href: '#/download' }, '⬇ Download for other devices'))),
    h('p', { class: 'muted', style: 'font-size:12px;text-align:center;margin-top:24px' }, '© 2026 RRR Tech Limited. Microsoft Office, Word, Excel and PowerPoint are trademarks of Microsoft; RRR Sheets is independent and not affiliated with Microsoft. ',
      h('a', { href: siteUrl('/privacy/'), target: '_blank', rel: 'noopener' }, 'Privacy'), ' · ', h('a', { href: siteUrl('/terms/'), target: '_blank', rel: 'noopener' }, 'Terms'), ' · ', h('a', { href: siteUrl('/licenses/'), target: '_blank', rel: 'noopener' }, 'Licences')),
  );
}
