import { h, toast } from '../core/ui.js';
import { getLicense, activatePro, deactivatePro, validateKey } from '../core/license.js';
import { statsOptIn, setStatsOptIn, siteUrl } from '../core/site.js';

export function mount(view) {
  const render = () => {
    view.innerHTML = '';
    const lic = getLicense();
    const row = (k, v) => h('tr', {}, h('th', { style: 'text-align:left;padding:6px 12px 6px 0;white-space:nowrap' }, k), h('td', {}, v));
    const keyEl = h('code', { style: 'font-size:18px;letter-spacing:1px;user-select:all' }, lic.key);
    const token = h('textarea', { rows: 3, style: 'width:100%;font-family:monospace', placeholder: 'Paste a Pro licence code from RRR Tech Limited' });
    view.append(h('h1', {}, 'Account & product key'),
      h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, (lic.edition === 'Free' ? '✅ ' : '⭐ ') + lic.edition + ' Edition · ' + lic.status),
        h('table', {}, row('Product key', h('span', {}, keyEl, ' ', h('button', { class: 'tb', onclick: () => navigator.clipboard?.writeText(lic.key).then(() => toast('Copied')) }, '📋 Copy'))), row('Key check', validateKey(lic.key) ? 'Valid ✔' : 'Invalid'), row('Activated', new Date(lic.activated).toLocaleString()), row('Installation', lic.platform + ' · ' + String(lic.installId).slice(0, 8)), lic.owner ? row('Licensed to', lic.owner) : '', lic.expires ? row('Expires', lic.expires) : ''),
        h('p', { class: 'muted' }, 'This key was created automatically on this device the first time RRR Sheets 2026 started, and the Free Edition was activated straight away. No internet or account is needed. Keep the key; RRR Tech Limited may use it for future Pro upgrades and support.')),
      h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Privacy'), h('label', { style: 'display:flex;gap:10px;align-items:flex-start' }, h('input', { type: 'checkbox', checked: statsOptIn(), onchange: (e) => { setStatsOptIn(e.target.checked); toast(e.target.checked ? 'Thank you for helping improve RRR Sheets' : 'Usage statistics turned off'); } }), h('span', {}, h('b', {}, 'Share anonymous usage statistics'), h('br'), h('small', { class: 'muted' }, 'Off by default. Once a day sends only a random install ID, edition, platform and app version. Never your product key, files or personal data. ', h('a', { href: siteUrl('/privacy/'), target: '_blank', rel: 'noopener' }, 'Privacy Policy'))))),
      h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Upgrade to Pro (coming later)'), h('p', { class: 'muted' }, 'The Free Edition includes every app and feature. A Pro edition may come later. When it does, you will get a licence code that works offline.'), token,
        h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'primary', onclick: async () => { try { await activatePro(token.value); toast('Pro activated'); render(); } catch (e) { toast(e.message, 4000); } } }, 'Activate licence'), lic.edition !== 'Free' ? h('button', { onclick: () => { deactivatePro(); render(); } }, 'Return to Free') : '')));
  };
  render();
}
