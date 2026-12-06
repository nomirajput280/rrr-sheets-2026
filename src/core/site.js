// Connection to the RRR Sheets website: feedback, download links, opt-in anonymous usage ping
import { h, modal, toast } from './ui.js';
import { version as VERSION } from '../../package.json';
import { getLicense } from './license.js';
export { version as VERSION } from '../../package.json';
export const PUBLIC_SITE = 'https://rrr-sheets-2026.pages.dev';
const native = () => !!(window.Capacitor?.isNativePlatform?.() || window.rrrDesktop);
export const SITE = !native() && /^https?:$/.test(location.protocol) ? location.origin : PUBLIC_SITE;
export const siteUrl = (p) => SITE + p;
export const platform = () => window.rrrDesktop ? 'desktop-' + (navigator.userAgent.includes('Windows') ? 'windows' : navigator.userAgent.includes('Mac') ? 'mac' : 'linux') : window.Capacitor?.isNativePlatform?.() ? 'android-app' : matchMedia('(display-mode: standalone)').matches ? 'pwa' : 'web';

export async function openFeedback(app = 'general') {
  let rating = 0;
  const stars = h('div', { class: 'stars-in', role: 'radiogroup', 'aria-label': 'Rating' });
  const paint = () => [...stars.children].forEach((s, i) => s.classList.toggle('on', i < rating));
  for (let i = 1; i <= 5; i++) stars.append(h('button', { type: 'button', class: 'star', title: i + ' star' + (i > 1 ? 's' : ''), onclick: () => { rating = i; paint(); } }, '★'));
  const appSel = h('select', {}, ...[['general', 'General'], ['docs', 'Docs'], ['sheets', 'Sheets'], ['slides', 'Slides'], ['publisher', 'Publisher'], ['base', 'Base'], ['developer', 'Developer'], ['compare', 'Data Compare'], ['ai', 'AI Hub']].map(([v, l]) => h('option', { value: v, selected: v === app }, l)));
  const msg = h('textarea', { rows: 5, style: 'width:100%', placeholder: 'What do you like? What should we improve? (English or Urdu)' });
  const email = h('input', { type: 'email', style: 'width:100%', placeholder: 'Email (optional, for a reply)' });
  const body = h('div', { style: 'min-width:min(460px,86vw);display:grid;gap:10px' }, h('div', {}, h('label', { class: 'muted' }, 'Your rating'), stars), h('label', { class: 'field' }, 'About', appSel), msg, email, h('small', { class: 'muted' }, 'Sent to RRR Tech Limited with the app version and platform. No files or personal data. ', h('a', { href: siteUrl('/privacy/'), target: '_blank', rel: 'noopener' }, 'Privacy')));
  const ok = await modal('💬 Send feedback', body, [{ label: 'Send', primary: true, value: () => 'send' }]);
  if (ok !== 'send') return;
  if (msg.value.trim().length < 3) { toast('Please write a message'); return openFeedback(appSel.value); }
  try {
    const r = await fetch(siteUrl('/api/feedback'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rating, message: msg.value.trim(), email: email.value.trim(), app: appSel.value, platform: platform(), version: VERSION }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
    toast('✅ Thank you! Your feedback was sent.', 3000);
  } catch (e) { toast(navigator.onLine ? 'Could not send: ' + e.message : 'You are offline. Please try again when connected.', 4000); }
}

// Opt-in anonymous usage ping (off by default)
export const statsOptIn = () => localStorage.getItem('rrr.stats') === '1';
export function setStatsOptIn(v) { localStorage.setItem('rrr.stats', v ? '1' : '0'); if (v) ping(true); }
export async function ping(force) {
  if (!statsOptIn() || !navigator.onLine) return;
  const last = +localStorage.getItem('rrr.stats.last') || 0; if (!force && Date.now() - last < 864e5) return;
  const lic = getLicense();
  const id = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rrr-install|' + lic.installId)).then((b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/[+/=]/g, '').slice(0, 32)).catch(() => null);
  if (!id) return;
  fetch(siteUrl('/api/ping'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, edition: lic.edition, platform: platform(), version: VERSION }) }).then((r) => r.ok && localStorage.setItem('rrr.stats.last', String(Date.now()))).catch(() => {});
}
