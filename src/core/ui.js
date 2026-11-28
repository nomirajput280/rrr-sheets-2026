import { saveFile, loadFile, listFiles, deleteFile } from './store.js';
import { t } from './i18n.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function toast(msg, ms = 2200) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), ms);
}

export function download(name, data, type = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (window.Capacitor?.isNativePlatform?.()) return nativeSave(name, blob);
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function pickFile(accept, asType = 'arrayBuffer') {
  return new Promise((res) => {
    const inp = h('input', { type: 'file', accept, style: 'display:none' });
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return res(null);
      const data = asType === 'text' ? await f.text() : asType === 'dataURL' ? await readDataURL(f) : await f.arrayBuffer();
      res({ file: f, name: f.name, data });
    };
    document.body.append(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
  });
}
export function readDataURL(f) { return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }); }

export function modal(title, body, actions = []) {
  let closer;
  const pr = new Promise((resolve) => {
    const close = (v) => { bg.remove(); resolve(v); };
    const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) close(null); } },
      h('div', { class: 'modal', role: 'dialog' },
        h('h3', {}, title), body,
        h('div', { class: 'modal-actions' },
          ...actions.map((a) => h('button', { class: a.primary ? 'primary' : '', onclick: () => close(a.value ? a.value() : a.label) }, a.label)),
          h('button', { onclick: () => close(null) }, t('cancel')))));
    closer = close;
    document.body.append(bg);
    const f = bg.querySelector('input,select,textarea'); if (f) f.focus();
  });
  pr.close = (v) => closer(v);
  return pr;
}
export async function prompt(title, def = '') {
  const inp = h('input', { type: 'text', value: def, style: 'width:100%' });
  const m = modal(title, inp, [{ label: 'OK', primary: true, value: () => inp.value }]);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') m.close(inp.value); });
  return m;
}

// Toolbar helpers
export function btn(label, onclick, title, cls = '') { return h('button', { class: 'tb ' + cls, title: title || label, onclick, type: 'button' }, label); }
export function sel(options, onchange, title) {
  const s = h('select', { class: 'tb', title, onchange: (e) => onchange(e.target.value) });
  for (const o of options) { const [v, l] = Array.isArray(o) ? o : [o, o]; s.append(h('option', { value: v }, l)); }
  return s;
}
export function sep() { return h('span', { class: 'tb-sep' }); }
export function group(label, ...items) { return h('div', { class: 'tb-group' }, h('div', { class: 'tb-items' }, ...items), h('div', { class: 'tb-label' }, label)); }

// Generic "File" menu wiring for an app: new/open/save in local library
export function fileBar(app, ctx) {
  // ctx: { getName, setName, serialize, deserialize, newDoc }
  const nameInput = h('input', { class: 'docname', value: ctx.getName(), onchange: (e) => ctx.setName(e.target.value), 'aria-label': 'File name' });
  const status = h('span', { class: 'savestatus' }, '');
  let currentId = null;
  const save = async (silent) => {
    const f = await saveFile({ id: currentId, app, name: nameInput.value || 'Untitled', data: await ctx.serialize() });
    currentId = f.id; history.replaceState(null, '', `#/${app}?id=${f.id}`);
    status.textContent = t('saved') + ' ' + new Date().toLocaleTimeString();
    if (!silent) toast(t('saved'));
  };
  const open = async () => {
    const files = await listFiles(app);
    const list = h('div', { class: 'openlist' }, files.length ? '' : t('noFiles'));
    let m;
    for (const f of files) list.append(h('div', { class: 'openrow' },
      h('button', { class: 'linklike', onclick: () => m.close(f.id) }, f.name), h('small', {}, new Date(f.updated).toLocaleString()),
      h('button', { class: 'tb danger', title: t('delete'), onclick: async (e) => { if (confirm(t('delete') + '?')) { await deleteFile(f.id); e.target.closest('.openrow').remove(); } } }, '🗑')));
    m = modal(t('open'), list, []);
    const id = await m;
    if (id) await openId(id);
  };
  const openId = async (id) => {
    const f = await loadFile(id); if (!f) return toast('File not found');
    currentId = f.id; nameInput.value = f.name; ctx.setName(f.name);
    await ctx.deserialize(f.data);
    history.replaceState(null, '', `#/${app}?id=${f.id}`);
    status.textContent = '';
  };
  const newDoc = () => { currentId = null; nameInput.value = 'Untitled'; ctx.setName('Untitled'); ctx.newDoc(); history.replaceState(null, '', `#/${app}`); };
  const bar = h('div', { class: 'filebar' },
    btn('📄 ' + t('new'), newDoc, t('new')),
    btn('📂 ' + t('open'), open, t('open')),
    btn('💾 ' + t('save'), () => save(), t('save') + ' (Ctrl+S)'),
    nameInput, status);
  const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
  document.addEventListener('keydown', onKey);
  bar._cleanup = () => document.removeEventListener('keydown', onKey);
  return { bar, save, open, openId, newDoc, nameInput, get id() { return currentId; } };
}

export function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Android / iOS (Capacitor): save to app Documents and open the share sheet
async function nativeSave(name, blob) {
  try {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const b64 = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
    let res;
    try { res = await Filesystem.writeFile({ path: 'RRR Sheets/' + name, data: b64, directory: Directory.Documents, recursive: true }); toast('Saved: Documents/RRR Sheets/' + name, 3500); }
    catch { res = await Filesystem.writeFile({ path: name, data: b64, directory: Directory.Cache, recursive: true }); }
    await Share.share({ title: name, url: res.uri, dialogTitle: 'Share or open ' + name }).catch(() => {});
  } catch (e) { console.error(e); toast('Could not save file: ' + e.message, 4000); }
}
