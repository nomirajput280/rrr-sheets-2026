import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { h, btn, sel, group, fileBar, download, toast, modal } from '../core/ui.js';
import { listFiles, loadFile, saveFile } from '../core/store.js';

const DEFAULT = {
  html: `<div class="card">\n  <h1>Hello from RRR Developer</h1>\n  <p>Edit HTML, CSS and JavaScript. The preview updates live.</p>\n  <button id="btn">Click me</button>\n  <p id="out"></p>\n</div>`,
  css: `body { font-family: system-ui, sans-serif; background: #eef2ff; display: grid; place-items: center; min-height: 90vh; }\n.card { background: white; padding: 24px 32px; border-radius: 16px; box-shadow: 0 6px 24px #0002; }\nh1 { color: #2b5fb8; }\nbutton { background: #0ea5a4; color: white; border: 0; padding: 10px 18px; border-radius: 8px; cursor: pointer; }`,
  js: `let n = 0;\ndocument.getElementById('btn').onclick = () => {\n  n++;\n  document.getElementById('out').textContent = 'Clicked ' + n + ' time(s)';\n  console.log('click', n);\n};`,
};
const MACRO = `// Sheets macro: runs on the first sheet of the chosen workbook.
// data = 2D array of cell values (strings or =formulas). Use get/set with A1 refs.
// Example: add a 10% tax column E next to the Total column D.
set('E1', 'Tax 10%');
for (let r = 2; r <= rows(); r++) {
  if (get('D' + r)) set('E' + r, '=D' + r + '*0.1');
}
log('Done. Rows processed: ' + (rows() - 1));`;

export async function mount(view, params) {
  let name = 'Untitled project'; let mode = 'web';
  const files = { ...DEFAULT }; let active = 'html';
  const dark = document.documentElement.dataset.theme === 'dark';
  const mk = (doc, lang, parent) => new EditorView({ state: EditorState.create({ doc, extensions: [basicSetup, lang, ...(dark ? [oneDark] : []), EditorView.updateListener.of((u) => u.docChanged && schedule())] }), parent });
  const holders = { html: h('div', { class: 'dev-editor' }), css: h('div', { class: 'dev-editor', style: 'display:none' }), js: h('div', { class: 'dev-editor', style: 'display:none' }) };
  const eds = { html: mk(files.html, html(), holders.html), css: mk(files.css, css(), holders.css), js: mk(files.js, javascript(), holders.js) };
  const get = (k) => eds[k].state.doc.toString();
  const setDoc = (k, v) => eds[k].dispatch({ changes: { from: 0, to: eds[k].state.doc.length, insert: v } });
  const tabsEl = h('div', { class: 'tabs', style: 'margin:0;padding:0 8px;background:var(--panel)' });
  const renderTabs = () => { tabsEl.innerHTML = ''; ['html', 'css', 'js'].forEach((k) => tabsEl.append(h('button', { class: active === k ? 'on' : '', onclick: () => { active = k; Object.entries(holders).forEach(([kk, el]) => (el.style.display = kk === k ? '' : 'none')); renderTabs(); } }, k.toUpperCase()))); };
  renderTabs();
  const frame = h('iframe', { class: 'dev-preview', sandbox: 'allow-scripts allow-modals allow-forms', title: 'Preview' });
  const consoleEl = h('div', { class: 'dev-console' });
  const build = (withConsole) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'; img-src data: blob:; style-src 'unsafe-inline' data:; font-src data:; object-src 'none'; base-uri 'none'; form-action 'none'"><style>${get('css')}</style>${withConsole ? `<script>(()=>{const s=(t,a)=>parent.postMessage({__rrr:1,t,m:[...a].map(x=>{try{return typeof x==='object'?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(' ')},'*');['log','warn','error','info'].forEach(k=>{const o=console[k];console[k]=(...a)=>{s(k,a);o.apply(console,a)}});addEventListener('error',e=>s('error',[e.message+' (line '+e.lineno+')']));})()<\/script>` : ''}</head><body>${get('html')}<script>${get('js').replace(/<\/script/gi, '<\\/script')}<\/script></body></html>`;
  let timer; const schedule = () => { clearTimeout(timer); timer = setTimeout(run, 500); };
  const run = () => { consoleEl.textContent = ''; frame.srcdoc = build(true); };
  const onMsg = (e) => { if (e.data?.__rrr && e.source === frame.contentWindow) { consoleEl.append(h('div', { style: { color: e.data.t === 'error' ? '#f87171' : e.data.t === 'warn' ? '#fbbf24' : '' } }, `> ${e.data.m}`)); consoleEl.scrollTop = 1e9; } };
  addEventListener('message', onMsg);

  // macro mode
  const macroEd = h('div', { class: 'dev-editor' });
  const mEd = new EditorView({ state: EditorState.create({ doc: MACRO, extensions: [basicSetup, javascript(), ...(dark ? [oneDark] : [])] }), parent: macroEd });
  const wbSel = h('select', {}); const macroOut = h('div', { class: 'dev-console', style: 'height:auto;min-height:160px' });
  async function refreshWb() { wbSel.innerHTML = ''; const fs = await listFiles('sheets'); if (!fs.length) wbSel.append(h('option', { value: '' }, '(No saved workbooks: save one in RRR Excel first)')); fs.forEach((f) => wbSel.append(h('option', { value: f.id }, f.name))); }
  async function runMacro(saveMode) {
    if (!wbSel.value) return toast('Save a workbook in RRR Excel first');
    const f = await loadFile(wbSel.value); const sh = f.data.sheets[0]; const data = [];
    for (const [k, c] of Object.entries(sh.cells)) { if (c.v == null) continue; const [r, cc] = k.split(',').map(Number); (data[r] ||= [])[cc] = c.v; }
    for (let i = 0; i < data.length; i++) data[i] ||= [];
    const macroCode = mEd.state.doc.toString().replace(/<\/script/gi, '<\\/script');
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.style.cssText = 'position:fixed;left:-10000px;top:-10000px;width:1px;height:1px;border:0';
    const source = '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \\'none\\'; script-src \\'unsafe-inline\\'; connect-src \\'none\\'; img-src data:; style-src \\'unsafe-inline\\'; object-src \\'none\\'; base-uri \\'none\\'; form-action \\'none\\'"><script>' +
      'function execute(data){const logs=[];const toRC=(ref)=>{const m=/^([A-Z]+)([0-9]+)$/i.exec(ref);if(!m)throw new Error("Invalid cell reference: "+ref);let c=0;for(const ch of m[1].toUpperCase())c=c*26+ch.charCodeAt(0)-64;return [+m[2]-1,c-1];};' +
      'const get=(ref)=>{const [r,c]=toRC(ref);return (data[r]||[])[c]??"";};const set=(ref,v)=>{const [r,c]=toRC(ref);(data[r]||=[])[c]=v==null?"":String(v);};' +
      'const rows=()=>data.length;const cols=()=>Math.max(0,...data.map(r=>(r||[]).length));const log=(...a)=>logs.push(a.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" "));' +
      'try{(function(data,get,set,rows,cols,log,console){' + macroCode + '})(data,get,set,rows,cols,log,{log});parent.postMessage({__rrrMacro:1,ok:true,data,logs},"*");}' +
      'catch(err){parent.postMessage({__rrrMacro:1,ok:false,error:String(err),logs},"*");}}' +
      'addEventListener("message",e=>{if(e.data&&e.data.__rrrMacroRun===1)execute(e.data.data);});' + '<' + '/script>';
    frame.srcdoc = source;
    document.body.append(frame);
    const res = await new Promise((resolve) => {
      let settled = false;
      const finish = (value) => { if (settled) return; settled = true; clearTimeout(timeout); removeEventListener('message', onResult); frame.remove(); resolve(value); };
      const onResult = (event) => { if (event.source === frame.contentWindow && event.data?.__rrrMacro === 1) finish(event.data); };
      addEventListener('message', onResult);
      const timeout = setTimeout(() => finish({ ok: false, error: 'Timed out after 5 seconds', logs: [] }), 5000);
      frame.addEventListener('load', () => frame.contentWindow.postMessage({ __rrrMacroRun: 1, data }, '*'), { once: true });
    });
    macroOut.textContent = (res.logs || []).map((l) => '> ' + l).join('\\n') + (res.ok ? '' : '\\n✖ ' + res.error);
    if (!res.ok) return;
    const cells = {}; for (const [k, c] of Object.entries(sh.cells)) if (c.s) cells[k] = { s: c.s };
    res.data.forEach((row, r) => (row || []).forEach((v, c) => { if (v !== '' && v != null) (cells[r + ',' + c] ||= {}).v = String(v); }));
    sh.cells = cells; sh.rows = Math.max(sh.rows, res.data.length + 20); sh.cols = Math.max(sh.cols, ...res.data.map((r) => (r || []).length));
    if (saveMode === 'copy') { delete f.id; f.name += ' (macro)'; }
    const saved = await saveFile(f); macroOut.textContent += '\\n✔ Saved to "' + saved.name + '". ';
    macroOut.append(h('a', { href: '#/sheets?id=' + saved.id }, 'Open in RRR Excel →'));
    refreshWb();
  }
  const macroView = h('div', { class: 'dev-split', style: 'display:none' }, h('div', { class: 'dev-editors' }, macroEd),
    h('div', { style: 'padding:12px;overflow:auto' }, h('h3', { style: 'margin-top:0' }, 'Sheets macro runner'), h('p', { class: 'muted' }, 'Runs your JavaScript in an isolated sandboxed frame with a restrictive CSP (no network, no access to the main app) on the first sheet of a saved workbook. API: get(ref), set(ref, value), rows(), cols(), log(), data[][]'),
      h('label', { class: 'field' }, 'Workbook', wbSel), h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => runMacro('copy') }, '▶ Run & save as copy'), btn('▶ Run & overwrite', () => confirm('Overwrite the workbook?') && runMacro('over'))), h('h4', {}, 'Output'), macroOut));
  const webView = h('div', { class: 'dev-split' }, h('div', { class: 'dev-editors' }, tabsEl, holders.html, holders.css, holders.js), h('div', { style: 'display:flex;flex-direction:column;min-height:0' }, h('div', { style: 'flex:1;min-height:0' }, frame), consoleEl));

  const fb = fileBar('developer', {
    getName: () => name, setName: (n) => (name = n),
    serialize: () => ({ html: get('html'), css: get('css'), js: get('js'), macro: mEd.state.doc.toString() }),
    deserialize: (d) => { setDoc('html', d.html || ''); setDoc('css', d.css || ''); setDoc('js', d.js || ''); if (d.macro) mEd.dispatch({ changes: { from: 0, to: mEd.state.doc.length, insert: d.macro } }); run(); },
    newDoc: () => { setDoc('html', ''); setDoc('css', ''); setDoc('js', ''); run(); },
  });
  const TEMPL = { 'Hello card': DEFAULT, 'Blank page': { html: '<h1>New page</h1>', css: 'body{font-family:sans-serif}', js: '' }, 'Calculator': { html: '<input id="a" type="number" value="5"> + <input id="b" type="number" value="7"> = <b id="r"></b>', css: 'body{font:20px sans-serif;padding:30px} input{width:80px;font-size:20px}', js: "const f=()=>r.textContent=(+a.value)+(+b.value);a.oninput=b.oninput=f;f();" } };
  const ribbon = h('div', { class: 'ribbon' },
    group('Mode', btn('🌐 Web (HTML/CSS/JS)', () => { mode = 'web'; webView.style.display = ''; macroView.style.display = 'none'; }), btn('⚙ Sheets macros', () => { mode = 'macro'; webView.style.display = 'none'; macroView.style.display = ''; refreshWb(); })),
    group('Run', btn('▶ Run', run), btn('↗ Open in new tab', () => { const u = URL.createObjectURL(new Blob([build(false)], { type: 'text/html' })); open(u, '_blank'); })),
    group('Project', sel([['', 'Template…'], ...Object.keys(TEMPL)], (v) => { if (!v) return; const t = TEMPL[v]; setDoc('html', t.html); setDoc('css', t.css); setDoc('js', t.js); run(); }), btn('⬇ index.html', () => download((name || 'index') + '.html', build(false), 'text/html'))),
  );
  view.append(fb.bar, ribbon, webView, macroView);
  run();
  if (params.get('id')) await fb.openId(params.get('id'));
  if (params.get('mode') === 'macro') ribbon.querySelectorAll('button')[1].click();
  return () => { removeEventListener('message', onMsg); fb.bar._cleanup(); Object.values(eds).forEach((e) => e.destroy()); mEd.destroy(); };
}
