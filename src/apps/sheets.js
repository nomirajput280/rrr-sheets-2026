import { HyperFormula, DetailedCellError } from 'hyperformula';
import * as XLSX from 'xlsx';
import { h, btn, sel as selectBox, group, fileBar, download, pickFile, toast, modal, prompt } from '../core/ui.js';
import { registerRRRFunctions, CUSTOM_FUNCTIONS } from './sheets-functions.js';
import { FN_HELP, prepFormula } from './fn-help.js';
registerRRRFunctions();

const DEF_ROWS = 200, DEF_COLS = 26;
export const colName = (c) => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
const parseRef = (ref) => { const m = /^([A-Z]+)(\d+)$/i.exec(ref.trim()); if (!m) return null; let c = 0; for (const ch of m[1].toUpperCase()) c = c * 26 + ch.charCodeAt(0) - 64; return { r: +m[2] - 1, c: c - 1 }; };
const key = (r, c) => r + ',' + c;
// Shift relative references in a formula (like Excel does when cells move)
export function shiftFormula(f, dr, dc) {
  if (!f || f[0] !== '=' || (!dr && !dc)) return f;
  return f.replace(/("[^"]*")|((?:'[^']+'|[A-Za-z_][\w.]*)!)?(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\w(])/g, (m, str, sh, ac, col, ar, row) => {
    if (str) return str;
    let c = 0; for (const ch of col) c = c * 26 + ch.charCodeAt(0) - 64;
    const nc = ac ? c - 1 : c - 1 + dc, nr = ar ? +row : +row + dr;
    if (nc < 0 || nr < 1) return '#REF!';
    return (sh || '') + ac + colName(nc) + ar + nr;
  });
}

function newSheet(name) { return { name, cells: {}, colW: {}, rows: DEF_ROWS, cols: DEF_COLS, merges: [], cf: [], dv: [], comments: {}, freeze: { r: 0, c: 0 } }; }
function newBook() {
  const s = newSheet('Sheet1');
  const demo = [['Item', 'Qty', 'Price (PKR)', 'Total'], ['Notebook', 10, 150, '=B2*C2'], ['Pen', 25, 40, '=B3*C3'], ['Calculator', 2, 1800, '=B4*C4'], ['Folder', 12, 90, '=B5*C5'], ['', '', 'Grand total', '=SUM(D2:D5)']];
  demo.forEach((row, r) => row.forEach((v, c) => { if (v !== '') s.cells[key(r, c)] = { v: String(v) }; }));
  for (let c = 0; c < 4; c++) s.cells[key(0, c)].s = { b: 1, bg: '#dbe7ff' };
  s.cells[key(5, 2)].s = { b: 1 }; s.cells[key(5, 3)].s = { b: 1, fmt: 'pkr' };
  s.colW[0] = 140; s.colW[2] = 110;
  return { sheets: [s], charts: [], compatibility: 'all' };
}

function toHF(raw) {
  if (raw == null || raw === '') return null;
  if (raw.startsWith('=')) return prepFormula(raw);
  if (raw.startsWith("'")) return raw.slice(1);
  const n = raw.replace(/,/g, '');
  if (/^-?\d+(\.\d+)?(e-?\d+)?$/i.test(n)) return Number(n);
  if (/^-?\d+(\.\d+)?%$/.test(n)) return Number(n.slice(0, -1)) / 100;
  if (/^(true|false)$/i.test(raw)) return raw.toUpperCase() === 'TRUE';
  return raw;
}
function fmtVal(v, f) {
  if (v instanceof DetailedCellError) return v.value;
  if (v == null) return '';
  if (typeof v === 'number') {
    if (f === 'num') return v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (f === 'pkr') return 'Rs ' + v.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    if (f === 'usd') return '$' + v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (f === 'pct') return (v * 100).toFixed(1) + '%';
    if (f === 'int') return Math.round(v).toLocaleString();
    if (f === 'sci') return v.toExponential(2);
    if (f === 'text') return String(v);
    if (f === 'dmy' || f === 'time' || f === 'datetime') { const d = new Date(Math.round((v - 25569) * 86400000)); if (isNaN(d)) return String(v); const iso = d.toISOString(); return f === 'dmy' ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : f === 'time' ? iso.slice(11, 16) : iso.slice(0, 10) + ' ' + iso.slice(11, 16); }
    if (f === 'date') { const d = new Date(Math.round((v - 25569) * 86400000)); return isNaN(d) ? v : d.toISOString().slice(0, 10); }
    return Number.isInteger(v) ? String(v) : String(+v.toPrecision(12));
  }
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return String(v);
}

export async function mount(view, params) {
  let name = 'Untitled';
  let book = newBook();
  let cur = 0; // sheet index
  let hf;
  let sel = { r1: 0, c1: 0, r2: 0, c2: 0 }, act = { r: 0, c: 0 };
  let editing = null; const hidden = new Set(); const charts = new Map();

  function buildHF() {
    if (hf) hf.destroy();
    const sheets = {};
    for (const s of book.sheets) {
      s.merges ||= []; s.cf ||= []; s.dv ||= []; s.comments ||= {}; s.freeze ||= { r: 0, c: 0 }; s.colW ||= {};
      const arr = [];
      for (const [k, cell] of Object.entries(s.cells)) { const [r, c] = k.split(',').map(Number); (arr[r] ||= [])[c] = toHF(cell.v); }
      for (let i = 0; i < arr.length; i++) arr[i] ||= [];
      sheets[s.name] = arr;
    }
    hf = HyperFormula.buildFromSheets(sheets, { licenseKey: 'gpl-v3', useColumnIndex: false });
  }
  const sid = () => hf.getSheetId(book.sheets[cur].name);
  const S = () => book.sheets[cur];
  const getRaw = (r, c) => S().cells[key(r, c)]?.v ?? '';
  const getVal = (r, c) => hf.getCellValue({ sheet: sid(), row: r, col: c });

  function setRaw(r, c, v, skipRender) {
    const s = S(), k = key(r, c);
    if (v === '' || v == null) { if (s.cells[k]) { delete s.cells[k].v; if (!s.cells[k].s) delete s.cells[k]; } }
    else (s.cells[k] ||= {}).v = String(v);
    try { hf.setCellContents({ sheet: sid(), row: r, col: c }, [[toHF(v === '' ? null : String(v))]]); } catch (e) { toast('Formula error: ' + e.message); }
    if (!skipRender) refresh();
  }

  // ---------- DOM ----------
  const cellRef = h('input', { class: 'cellref', title: 'Cell (type e.g. B5 and press Enter)', onkeydown: (e) => { if (e.key === 'Enter') { const p = parseRef(cellRef.value); if (p) { select(p.r, p.c); wrap.focus(); } } } });
  const finput = h('input', { class: 'finput', placeholder: 'Type a value or =formula, e.g. =SUM(A1:A10)', onkeydown: (e) => { if (e.key === 'Enter') { setRaw(act.r, act.c, finput.value); move(1, 0); wrap.focus(); } if (e.key === 'Escape') { finput.value = getRaw(act.r, act.c); wrap.focus(); } } });
  const fbar = h('div', { class: 'formula-bar' }, cellRef, h('span', { class: 'fx' }, 'fx'), finput);
  const table = h('table', { class: 'grid' });
  const chartLayer = h('div', { class: 'chart-layer' });
  const wrap = h('div', { class: 'grid-wrap', tabindex: '0' }, table, chartLayer);
  const tabs = h('div', { class: 'sheet-tabs' });
  const status = h('div', { class: 'statusbar' });

  function renderGrid() {
    const s = S();
    table.innerHTML = '';
    const cg = h('colgroup', {}, h('col', { style: 'width:46px' }));
    for (let c = 0; c < s.cols; c++) cg.append(h('col', { style: `width:${s.colW[c] || 90}px` }));
    const thr = h('tr', {}, h('th', { class: 'corner rh', onclick: () => { sel = { r1: 0, c1: 0, r2: s.rows - 1, c2: s.cols - 1 }; paintSel(); } }, ''));
    for (let c = 0; c < s.cols; c++) {
      const th = h('th', { 'data-c': c, style: 'position:sticky' }, colName(c));
      const rz = h('div', { class: 'colresize' });
      rz.addEventListener('mousedown', (e) => { e.stopPropagation(); const x0 = e.clientX, w0 = s.colW[c] || 90; const mv = (ev) => { s.colW[c] = Math.max(30, w0 + ev.clientX - x0); cg.children[c + 1].style.width = s.colW[c] + 'px'; let tw = 46; for (let k = 0; k < s.cols; k++) tw += s.colW[k] || 90; table.style.width = tw + 'px'; }; const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); }; addEventListener('mousemove', mv); addEventListener('mouseup', up); });
      th.append(rz);
      th.addEventListener('mousedown', () => { sel = { r1: 0, c1: c, r2: s.rows - 1, c2: c }; act = { r: 0, c }; paintSel(); syncBar(); });
      thr.append(th);
    }
    const tbody = h('tbody');
    for (let r = 0; r < s.rows; r++) {
      const tr = h('tr', { 'data-r': r }, h('th', { class: 'rh', onmousedown: () => { sel = { r1: r, c1: 0, r2: r, c2: s.cols - 1 }; act = { r, c: 0 }; paintSel(); syncBar(); } }, String(r + 1)));
      if (hidden.has(r)) tr.style.display = 'none';
      for (let c = 0; c < s.cols; c++) tr.append(h('td', { 'data-r': r, 'data-c': c }));
      tbody.append(tr);
    }
    table.append(cg, h('thead', {}, thr), tbody);
    let tw = 46; for (let c = 0; c < s.cols; c++) tw += s.colW[c] || 90; table.style.width = tw + 'px';
    applyMerges(); refresh(); paintSel(); renderTabs(); renderCharts(); requestAnimationFrame(() => { applyFreeze(); positionFill(); });
  }
  const td = (r, c) => table.tBodies[0]?.rows[r]?.cells[c + 1];

  function refresh() {
    const s = S(); const cfMap = cfStyles();
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
      const cellEl = td(r, c); if (!cellEl || cellEl === editing?.td) continue;
      const k = key(r, c); const cell = s.cells[k]; const frz = cellEl.classList.contains('frz') ? `top:${cellEl.style.top};left:${cellEl.style.left};` : '';
      cellEl.classList.toggle('hascmt', !!s.comments[k]); if (s.comments[k]) cellEl.title = s.comments[k]; else cellEl.removeAttribute('title');
      if (!cell) { if (cellEl.textContent || cellEl.getAttribute('style')) { cellEl.textContent = ''; cellEl.style.cssText = frz; cellEl.classList.remove('num', 'err'); } continue; }
      const v = cell.v != null ? getVal(r, c) : null;
      const st = cell.s || {};
      const cfx = cfMap.get(k);
      cellEl.textContent = (cfx?.icon ? cfx.icon + ' ' : '') + fmtVal(v, st.fmt);
      cellEl.classList.toggle('num', typeof v === 'number' && !st.al);
      cellEl.classList.toggle('err', v instanceof DetailedCellError);
      cellEl.style.cssText = (st.b ? 'font-weight:700;' : '') + (st.i ? 'font-style:italic;' : '') + (st.u ? 'text-decoration:underline;' : '') + (st.color ? `color:${st.color};` : '') + (st.bg ? `background:${st.bg};` : '') + (st.al ? `text-align:${st.al};` : '') + (st.fs ? `font-size:${st.fs}px;` : '') + (st.st ? 'text-decoration:line-through;' : '') + (st.u && st.st ? 'text-decoration:underline line-through;' : '') + (st.wr ? 'white-space:normal;word-break:break-word;' : '') + (st.va ? `vertical-align:${st.va};` : '') + ({ all: 'border:1px solid #444;', bottom: 'border-bottom:1px solid #444;', thick: 'border-bottom:2.5px solid #222;', double: 'border-bottom:3px double #222;' }[st.bd] || '') + (cfx?.css || '') + frz;
    }
    updateStatus(); updateCharts(); positionFill();
  }
  function paintSel() {
    table.querySelectorAll('td.sel,td.active').forEach((e) => e.classList.remove('sel', 'active'));
    table.querySelectorAll('th.colsel,th.rowsel').forEach((e) => e.classList.remove('colsel', 'rowsel'));
    const { r1, r2, c1, c2 } = norm();
    const cells = (r2 - r1 + 1) * (c2 - c1 + 1);
    if (cells < 20000) for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) td(r, c)?.classList.add('sel');
    td(act.r, act.c)?.classList.add('active');
    for (let c = c1; c <= c2; c++) table.tHead.rows[0].cells[c + 1]?.classList.add('colsel');
    for (let r = r1; r <= Math.min(r2, r1 + 500); r++) table.tBodies[0].rows[r]?.cells[0].classList.add('rowsel');
    updateStatus(); positionFill();
  }
  const norm = () => ({ r1: Math.min(sel.r1, sel.r2), r2: Math.max(sel.r1, sel.r2), c1: Math.min(sel.c1, sel.c2), c2: Math.max(sel.c1, sel.c2) });
  const rangeStr = () => { const { r1, r2, c1, c2 } = norm(); return `${colName(c1)}${r1 + 1}:${colName(c2)}${r2 + 1}`; };
  function syncBar() { cellRef.value = colName(act.c) + (act.r + 1); finput.value = getRaw(act.r, act.c); }
  function select(r, c, extend) {
    const s = S(); r = Math.max(0, Math.min(s.rows - 1, r)); c = Math.max(0, Math.min(s.cols - 1, c));
    if (extend) { sel.r2 = r; sel.c2 = c; } else { const m = mergeAt(r, c); if (m) { sel = { r1: m.r1, c1: m.c1, r2: m.r2, c2: m.c2 }; act = { r: m.r1, c: m.c1 }; } else { sel = { r1: r, c1: c, r2: r, c2: c }; act = { r, c }; } }
    paintSel(); syncBar();
    const el = td(extend ? r : act.r, extend ? c : act.c);
    if (el) { const wr = wrap.getBoundingClientRect(), er = el.getBoundingClientRect(); if (er.bottom > wr.bottom) wrap.scrollTop += er.bottom - wr.bottom + 4; if (er.top < wr.top + 26) wrap.scrollTop -= wr.top + 26 - er.top; if (er.right > wr.right) wrap.scrollLeft += er.right - wr.right + 4; if (er.left < wr.left + 46) wrap.scrollLeft -= wr.left + 46 - er.left; }
  }
  const move = (dr, dc) => { const m = mergeAt(act.r, act.c); if (m) { if (dr > 0) return select(m.r2 + 1, act.c); if (dc > 0) return select(act.r, m.c2 + 1); } let r = act.r + dr; while (dr && hidden.has(r) && r > 0 && r < S().rows - 1) r += dr; select(r, act.c + dc); };
  function updateStatus() {
    const { r1, r2, c1, c2 } = norm(); let sum = 0, cnt = 0, num = 0;
    if ((r2 - r1 + 1) * (c2 - c1 + 1) <= 50000) for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { if (!S().cells[key(r, c)]?.v) continue; const v = getVal(r, c); cnt++; if (typeof v === 'number') { sum += v; num++; } }
    status.innerHTML = '';
    status.append(h('span', {}, S().name), h('span', {}, rangeStr()), h('span', {}, `Count: ${cnt}`), num ? h('span', {}, `Sum: ${+sum.toPrecision(12)}`) : '', num ? h('span', {}, `Average: ${+(sum / num).toPrecision(10)}`) : '', hidden.size ? h('span', {}, `Filtered: ${hidden.size} rows hidden`) : '');
  }

  // editing
  function startEdit(initial) {
    if (editing) return;
    const el = td(act.r, act.c); if (!el) return;
    const inp = h('input', { class: 'cedit', value: initial ?? getRaw(act.r, act.c) });
    const d = dvAt(act.r, act.c); const dl = d?.type === 'list' ? h('datalist', { id: 'rrr-dv-list' }, ...d.list.split(',').map((x) => h('option', { value: x.trim() }))) : null; if (dl) inp.setAttribute('list', 'rrr-dv-list');
    el.textContent = ''; if (dl) el.append(dl); el.append(inp); editing = { td: el, inp, r: act.r, c: act.c };
    inp.focus(); if (initial != null) inp.setSelectionRange(inp.value.length, inp.value.length);
    inp.addEventListener('input', () => { finput.value = inp.value; acUpdate(inp); });
    inp.addEventListener('keydown', (e) => {
      if (acKey(e, inp)) { e.stopPropagation(); return; }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); const v = inp.value; const g = norm(); editing = null; inp.remove(); ac.style.display = 'none'; hf.batch(() => { for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) setRaw(r, c, shiftFormula(v, r - act.r, c - act.c), true); }); refresh(); wrap.focus({ preventScroll: true }); }
      else if (e.key === 'Enter' && e.altKey) { e.preventDefault(); const p = inp.selectionStart; inp.value = inp.value.slice(0, p) + '\n' + inp.value.slice(p); }
      else if (e.key === 'Enter') { e.preventDefault(); commit(); move(e.shiftKey ? -1 : 1, 0); }
      else if (e.key === 'Tab') { e.preventDefault(); commit(); move(0, e.shiftKey ? -1 : 1); }
      else if (e.key === 'Escape') { cancel(); }
      e.stopPropagation();
    });
    inp.addEventListener('blur', () => editing && editing.inp === inp && commit());
  }
  function commit() { if (!editing) return; const { r, c, inp, td: el } = editing; const v = inp.value; editing = null; inp.remove(); el.querySelector('datalist')?.remove(); ac.style.display = 'none'; fnHint.textContent = '';
    if (!validate(r, c, v)) { const d = dvAt(r, c); toast('⚠ ' + (d.msg || 'Value not allowed by data validation' + (d.type === 'list' ? ': ' + d.list : '')), 3500); refresh(); wrap.focus({ preventScroll: true }); return; }
    setRaw(r, c, v); wrap.focus({ preventScroll: true }); }
  function cancel() { if (!editing) return; const ed = editing; editing = null; ed.inp.remove(); ed.td.querySelector('datalist')?.remove(); ac.style.display = 'none'; fnHint.textContent = ''; refresh(); wrap.focus({ preventScroll: true }); }

  // mouse
  let dragging = false;
  table.addEventListener('mousedown', (e) => {
    const t = e.target.closest('td'); if (!t || e.target.tagName === 'INPUT') return;
    if (editing) commit();
    select(+t.dataset.r, +t.dataset.c, e.shiftKey); dragging = true; wrap.focus({ preventScroll: true }); e.preventDefault();
  });
  table.addEventListener('mouseover', (e) => { if (!dragging) return; const t = e.target.closest('td'); if (t) { sel.r2 = +t.dataset.r; sel.c2 = +t.dataset.c; paintSel(); } });
  const mu = () => (dragging = false); addEventListener('mouseup', mu);
  table.addEventListener('dblclick', (e) => { if (e.target.closest('td')) startEdit(); });

  // keyboard
  wrap.addEventListener('keydown', async (e) => {
    if (editing) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault(); const d = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      if (ctrl) { const save = act; if (e.shiftKey) { act = { r: sel.r2, c: sel.c2 }; } const p = edge(...d); act = save; if (e.shiftKey) select(p.r, p.c, true); else select(p.r, p.c); }
      else if (e.shiftKey) select(sel.r2 + d[0], sel.c2 + d[1], true); else move(...d);
    }
    else if (k === 'Home') { e.preventDefault(); ctrl ? select(0, 0) : select(act.r, 0); }
    else if (k === 'End' && ctrl) { e.preventDefault(); let mr = 0, mc = 0; for (const kk of Object.keys(S().cells)) { const [r, c] = kk.split(',').map(Number); if (S().cells[kk].v != null) { mr = Math.max(mr, r); mc = Math.max(mc, c); } } select(mr, mc); }
    else if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); if (e.altKey || ctrl) { const n = (cur + (k === 'PageDown' ? 1 : -1) + book.sheets.length) % book.sheets.length; cur = n; hidden.clear(); renderGrid(); select(0, 0); } else move(k === 'PageDown' ? 20 : -20, 0); }
    else if (k === ' ' && e.shiftKey && !ctrl) { e.preventDefault(); sel = { r1: act.r, c1: 0, r2: act.r, c2: S().cols - 1 }; paintSel(); }
    else if (k === ' ' && ctrl && !e.shiftKey) { e.preventDefault(); sel = { r1: 0, c1: act.c, r2: S().rows - 1, c2: act.c }; paintSel(); }
    else if (ctrl && (k === ';' ) && !e.shiftKey) { e.preventDefault(); setRaw(act.r, act.c, today()); syncBar(); }
    else if (ctrl && (k === ':' || (k === ';' && e.shiftKey))) { e.preventDefault(); setRaw(act.r, act.c, nowTime()); syncBar(); }
    else if (e.altKey && k === '=') { e.preventDefault(); autoSum(); }
    else if (ctrl && k.toLowerCase() === 'd') { e.preventDefault(); fillCopy('down'); }
    else if (ctrl && k.toLowerCase() === 'r') { e.preventDefault(); fillCopy('right'); }
    else if (ctrl && k === '1') { e.preventDefault(); formatDialog(); }
    else if (ctrl && k.toLowerCase() === 'f') { e.preventDefault(); openFind(false); }
    else if (ctrl && k.toLowerCase() === 'h') { e.preventDefault(); openFind(true); }
    else if (ctrl && k.toLowerCase() === 'k') { e.preventDefault(); insertLink(); }
    else if (ctrl && e.shiftKey && k.toLowerCase() === 'l') { e.preventDefault(); filter(); }
    else if (ctrl && k === '5') { e.preventDefault(); toggleStyle('st'); }
    else if (ctrl && e.shiftKey && (k === '$' || k === '4')) { e.preventDefault(); setStyle('fmt', 'pkr'); }
    else if (ctrl && e.shiftKey && (k === '%' || k === '5')) { e.preventDefault(); setStyle('fmt', 'pct'); }
    else if (ctrl && e.shiftKey && (k === '!' || k === '1')) { e.preventDefault(); setStyle('fmt', 'num'); }
    else if (ctrl && (k === '+' || k === '=') ) { e.preventDefault(); insertRow(); }
    else if (ctrl && k === '-') { e.preventDefault(); deleteRow(); }
    else if (e.shiftKey && k === 'F2') { e.preventDefault(); editComment(); }
    else if (e.shiftKey && k === 'F11') { e.preventDefault(); addSheet(); }
    else if (k === 'F11' || (e.altKey && k === 'F1')) { e.preventDefault(); addChart(); } else if (k === 'Enter') { e.preventDefault(); move(e.shiftKey ? -1 : 1, 0); }
    else if (k === 'Tab') { e.preventDefault(); move(0, e.shiftKey ? -1 : 1); }
    else if (k === 'F2') { e.preventDefault(); startEdit(); }
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); clearRange(); }
    else if (ctrl && k.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (ctrl && k.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if (ctrl && k.toLowerCase() === 'b') { e.preventDefault(); toggleStyle('b'); }
    else if (ctrl && k.toLowerCase() === 'i') { e.preventDefault(); toggleStyle('i'); }
    else if (ctrl && k.toLowerCase() === 'u') { e.preventDefault(); toggleStyle('u'); }
    else if (ctrl && k.toLowerCase() === 'a') { e.preventDefault(); sel = { r1: 0, c1: 0, r2: S().rows - 1, c2: S().cols - 1 }; paintSel(); }
    else if (!ctrl && !e.altKey && k.length === 1) { startEdit(k); e.preventDefault(); }
  });
  wrap.addEventListener('copy', (e) => { if (editing) return; e.preventDefault(); e.clipboardData.setData('text/plain', rangeTSV(false)); });
  wrap.addEventListener('cut', (e) => { if (editing) return; e.preventDefault(); e.clipboardData.setData('text/plain', rangeTSV(false)); clearRange(); });
  wrap.addEventListener('paste', (e) => { if (editing) return; e.preventDefault(); pasteTSV(e.clipboardData.getData('text/plain')); });

  function rangeTSV(raw) { const { r1, r2, c1, c2 } = norm(); const out = []; for (let r = r1; r <= r2; r++) { const row = []; for (let c = c1; c <= c2; c++) row.push(raw ? getRaw(r, c) : fmtVal(getVal(r, c))); out.push(row.join('\t')); } return out.join('\n'); }
  function pasteTSV(text) {
    const rows = text.replace(/\r/g, '').replace(/\n$/, '').split('\n').map((l) => l.split('\t'));
    ensureSize(act.r + rows.length, act.c + Math.max(...rows.map((r) => r.length)));
    hf.batch(() => rows.forEach((row, i) => row.forEach((v, j) => setRaw(act.r + i, act.c + j, v, true))));
    refresh();
  }
  function clearRange() { const { r1, r2, c1, c2 } = norm(); hf.batch(() => { for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (S().cells[key(r, c)]?.v != null) setRaw(r, c, '', true); }); refresh(); syncBar(); }
  function ensureSize(rows, cols) { const s = S(); let ch = false; if (rows > s.rows) { s.rows = rows + 20; ch = true; } if (cols > s.cols) { s.cols = cols; ch = true; } if (ch) renderGrid(); }
  function undo() { if (hf.isThereSomethingToUndo()) { hf.undo(); syncFromHF(); } }
  function redo() { if (hf.isThereSomethingToRedo()) { hf.redo(); syncFromHF(); } }
  function syncFromHF() { // after undo/redo copy formulas/values back into model
    for (const [i, s] of book.sheets.entries()) {
      const id = hf.getSheetId(s.name); const dims = hf.getSheetDimensions(id);
      const old = s.cells; const next = {};
      for (const [k, c] of Object.entries(old)) if (c.s) next[k] = { s: c.s };
      for (let r = 0; r < dims.height; r++) for (let c = 0; c < dims.width; c++) { const f = hf.getCellFormula({ sheet: id, row: r, col: c }); const v = f ?? hf.getCellSerialized({ sheet: id, row: r, col: c }); if (v != null && v !== '') (next[key(r, c)] ||= {}).v = String(v); }
      s.cells = next;
    }
    refresh(); syncBar();
  }

  // formatting
  function forRange(fn) { const { r1, r2, c1, c2 } = norm(); for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const k = key(r, c); const cell = (S().cells[k] ||= {}); cell.s ||= {}; fn(cell.s, r, c); if (!Object.keys(cell.s).length) delete cell.s; if (!cell.s && cell.v == null) delete S().cells[k]; } refresh(); }
  function toggleStyle(p) { const on = !S().cells[key(act.r, act.c)]?.s?.[p]; forRange((s) => (on ? (s[p] = 1) : delete s[p])); }
  const setStyle = (p, v) => forRange((s) => (v ? (s[p] = v) : delete s[p]));

  // sort / filter
  function dataRegion() {
    const { r1, r2, c1, c2 } = norm();
    if (r1 !== r2 || c1 !== c2) return { r1, r2, c1, c2 };
    const used = new Set(); let maxC = 0; for (const k of Object.keys(S().cells)) { const [r, c] = k.split(',').map(Number); if (S().cells[k].v != null) { used.add(r); maxC = Math.max(maxC, c); } }
    let a = act.r, b = act.r; while (a > 0 && used.has(a - 1)) a--; while (used.has(b + 1)) b++;
    return { r1: a, r2: b, c1: 0, c2: maxC };
  }
  async function sort(desc) {
    const reg = dataRegion(); const hasHeader = confirm('Does the range have a header row? (OK = yes)');
    const start = reg.r1 + (hasHeader ? 1 : 0); const col = act.c;
    const rows = []; for (let r = start; r <= reg.r2; r++) { const vals = [], cellsS = []; for (let c = reg.c1; c <= reg.c2; c++) { vals.push(getRaw(r, c)); cellsS.push(S().cells[key(r, c)]?.s); } rows.push({ key: getVal(r, col), vals, cellsS, from: r }); }
    rows.sort((a, b) => { const x = a.key, y = b.key; if (x == null || x === '') return 1; if (y == null || y === '') return -1; const res = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }); return desc ? -res : res; });
    hf.batch(() => rows.forEach((row, i) => row.vals.forEach((v, j) => { setRaw(start + i, reg.c1 + j, shiftFormula(v, start + i - row.from, 0), true); const k = key(start + i, reg.c1 + j); if (row.cellsS[j]) (S().cells[k] ||= {}).s = row.cellsS[j]; else if (S().cells[k]) delete S().cells[k].s; })));
    refresh(); toast(`Sorted by column ${colName(col)} ${desc ? 'Z→A' : 'A→Z'}`);
  }
  async function filter() {
    const reg = dataRegion(); const col = act.c;
    const q = await prompt(`Filter column ${colName(col)}: show rows containing (or use >100, <50, =text)`, ''); if (q == null) return;
    hidden.clear();
    for (let r = reg.r1 + 1; r <= reg.r2; r++) {
      const v = getVal(r, col); const sv = fmtVal(v).toLowerCase(); let keep;
      const m = /^([<>]=?|=)\s*(.+)$/.exec(q.trim());
      if (m && m[1] !== '=' && !isNaN(+m[2])) { const n = +m[2]; keep = typeof v === 'number' && ({ '>': v > n, '<': v < n, '>=': v >= n, '<=': v <= n })[m[1]]; }
      else if (m && m[1] === '=') keep = sv === m[2].toLowerCase();
      else keep = sv.includes(q.toLowerCase());
      if (!keep) hidden.add(r);
    }
    [...table.tBodies[0].rows].forEach((tr, r) => (tr.style.display = hidden.has(r) ? 'none' : ''));
    updateStatus(); toast(`${hidden.size} rows hidden`);
  }
  function clearFilter() { hidden.clear(); [...table.tBodies[0].rows].forEach((tr) => (tr.style.display = '')); updateStatus(); }

  // structure
  function insertRow() { const r = act.r; try { hf.addRows(sid(), [r, 1]); } catch (e) { return toast(e.message); } shiftModel(r, 1, 'r'); S().rows++; renderGrid(); }
  function deleteRow() { const { r1, r2 } = norm(); const n = r2 - r1 + 1; hf.removeRows(sid(), [r1, n]); shiftModel(r1, -n, 'r'); renderGrid(); }
  function insertCol() { const c = act.c; hf.addColumns(sid(), [c, 1]); shiftModel(c, 1, 'c'); S().cols++; renderGrid(); }
  function deleteCol() { const { c1, c2 } = norm(); const n = c2 - c1 + 1; hf.removeColumns(sid(), [c1, n]); shiftModel(c1, -n, 'c'); renderGrid(); }
  function shiftModel(at, n, axis) { // keep styles aligned, re-read formulas from HF (it adjusts references)
    const s = S(), id = sid(), next = {};
    for (const [k, cell] of Object.entries(s.cells)) {
      let [r, c] = k.split(',').map(Number);
      const p = axis === 'r' ? r : c;
      if (n < 0 && p >= at && p < at - n) continue;
      if (p >= at) axis === 'r' ? (r += n) : (c += n);
      if (cell.s) next[key(r, c)] = { s: cell.s };
    }
    const dims = hf.getSheetDimensions(id);
    for (let r = 0; r < dims.height; r++) for (let c = 0; c < dims.width; c++) { const v = hf.getCellFormula({ sheet: id, row: r, col: c }) ?? hf.getCellSerialized({ sheet: id, row: r, col: c }); if (v != null && v !== '') (next[key(r, c)] ||= {}).v = String(v); }
    s.cells = next;
  }

  // sheets tabs
  function renderTabs() {
    tabs.innerHTML = '';
    book.sheets.forEach((s, i) => tabs.append(h('button', { class: i === cur ? 'on' : '', onclick: () => { cur = i; hidden.clear(); renderGrid(); select(0, 0); }, ondblclick: async () => { const n = await prompt('Rename sheet', s.name); if (n && n !== s.name && !book.sheets.some((x) => x.name === n)) { hf.renameSheet(hf.getSheetId(s.name), n); book.charts.forEach((ch) => ch.sheet === s.name && (ch.sheet = n)); s.name = n; renderTabs(); } } }, s.name)));
    tabs.append(h('button', { title: 'Add sheet', onclick: () => { let n = book.sheets.length + 1; while (book.sheets.some((x) => x.name === 'Sheet' + n)) n++; const s = newSheet('Sheet' + n); book.sheets.push(s); hf.addSheet(s.name); cur = book.sheets.length - 1; renderGrid(); } }, '+'));
    if (book.sheets.length > 1) tabs.append(h('button', { title: 'Delete current sheet', onclick: () => { if (!confirm(`Delete sheet "${S().name}"?`)) return; hf.removeSheet(sid()); book.charts = book.charts.filter((c) => c.sheet !== S().name); book.sheets.splice(cur, 1); cur = 0; renderGrid(); } }, '🗑'));
  }

  // charts
  let Chart;
  async function addChart() {
    const type = h('select', {}, ...['bar', 'line', 'pie', 'doughnut', 'radar', 'polarArea', 'scatter'].map((t) => h('option', { value: t }, t)));
    const rng = h('input', { value: rangeStr() }); const title = h('input', { value: 'Chart' });
    const ok = await modal('Insert chart', h('div', {}, h('div', { class: 'field' }, 'Data range (first column = labels, first row = series names)', rng), h('div', { class: 'field' }, 'Type', type), h('div', { class: 'field' }, 'Title', title)), [{ label: 'Insert', primary: true }]);
    if (!ok) return;
    book.charts.push({ id: Math.random().toString(36).slice(2), sheet: S().name, range: rng.value.toUpperCase(), type: type.value, title: title.value, x: 380 + wrap.scrollLeft, y: 40 + wrap.scrollTop, w: 420, h: 280 });
    renderCharts();
  }
  function chartData(ch) {
    const [a, b] = ch.range.split(':').map(parseRef); if (!a || !b) return null;
    const id = hf.getSheetId(ch.sheet); if (id == null) return null;
    const v = (r, c) => { const x = hf.getCellValue({ sheet: id, row: r, col: c }); return x instanceof DetailedCellError ? null : x; };
    const labels = []; const ds = [];
    for (let c = a.c + 1; c <= b.c; c++) ds.push({ label: String(v(a.r, c) ?? colName(c)), data: [] });
    for (let r = a.r + 1; r <= b.r; r++) { labels.push(String(v(r, a.c) ?? '')); ds.forEach((d, i) => d.data.push(Number(v(r, a.c + 1 + i)) || 0)); }
    if (!ds.length) { ds.push({ label: 'Values', data: [] }); }
    return { labels, datasets: ds };
  }
  const PALETTE = ['#2b5fb8', '#0ea5a4', '#f59e0b', '#ef4444', '#8b5cf6', '#22c55e', '#ec4899', '#64748b'];
  async function renderCharts() {
    charts.forEach((c) => c.chart.destroy()); charts.clear(); chartLayer.innerHTML = '';
    const list = book.charts.filter((c) => c.sheet === S().name); if (!list.length) return;
    Chart ||= (await import('chart.js/auto')).default;
    for (const ch of list) {
      const canvas = h('canvas');
      const box = h('div', { class: 'chartbox', style: { left: ch.x + 'px', top: ch.y + 'px', width: ch.w + 'px', height: ch.h + 'px', resize: 'both', overflow: 'hidden' } },
        h('div', { class: 'chdrag' }, '⠿ ' + ch.title + ' (' + ch.range + ')'), h('button', { class: 'chclose', title: 'Delete chart', onclick: () => { book.charts = book.charts.filter((x) => x !== ch); renderCharts(); } }, '✕'), canvas);
      box.querySelector('.chdrag').addEventListener('mousedown', (e) => { const x0 = e.clientX - ch.x, y0 = e.clientY - ch.y; const mv = (ev) => { ch.x = ev.clientX - x0; ch.y = ev.clientY - y0; box.style.left = ch.x + 'px'; box.style.top = ch.y + 'px'; }; const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); }; addEventListener('mousemove', mv); addEventListener('mouseup', up); });
      new ResizeObserver(() => { ch.w = box.offsetWidth; ch.h = box.offsetHeight; }).observe(box);
      chartLayer.append(box);
      const data = chartData(ch) || { labels: [], datasets: [] };
      const multi = ['pie', 'doughnut', 'polarArea'].includes(ch.type);
      data.datasets.forEach((d, i) => { d.backgroundColor = multi ? PALETTE : PALETTE[i % 8] + (ch.type === 'line' ? '33' : 'cc'); d.borderColor = multi ? '#fff' : PALETTE[i % 8]; });
      if (ch.type === 'scatter') data.datasets.forEach((d) => (d.data = d.data.map((y, i) => ({ x: Number(data.labels[i]) || i, y }))));
      const chart = new Chart(canvas, { type: ch.type, data, options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { title: { display: !!ch.title, text: ch.title } } } });
      charts.set(ch.id, { chart, ch });
    }
  }
  function updateCharts() { charts.forEach(({ chart, ch }) => { const d = chartData(ch); if (!d) return; chart.data.labels = d.labels; d.datasets.forEach((nd, i) => { if (chart.data.datasets[i]) chart.data.datasets[i].data = ch.type === 'scatter' ? nd.data.map((y, j) => ({ x: Number(d.labels[j]) || j, y })) : nd.data; }); chart.update('none'); }); }

  // import / export
  async function importFile() {
    const f = await pickFile('.xlsx,.xls,.ods,.csv,.tsv,.txt'); if (!f) return;
    try {
      const wb = XLSX.read(f.data, { type: 'array', cellFormula: true, cellStyles: false, raw: /\.(csv|tsv|txt)$/i.test(f.name) ? false : undefined });
      const sheets = wb.SheetNames.map((n) => {
        const ws = wb.Sheets[n]; const s = newSheet(n.slice(0, 31));
        const range = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']) : { e: { r: 0, c: 0 } };
        for (const [addr, cell] of Object.entries(ws)) {
          if (addr[0] === '!') continue; const { r, c } = XLSX.utils.decode_cell(addr);
          const v = cell.f ? '=' + cell.f : cell.t === 'd' ? cell.w || String(cell.v) : cell.v != null ? String(cell.v) : '';
          if (v !== '') s.cells[key(r, c)] = { v };
          if (cell.t === 'n' && cell.z && /%/.test(cell.z)) (s.cells[key(r, c)] ||= {}).s = { fmt: 'pct' };
        }
        (ws['!cols'] || []).forEach((col, i) => col?.wpx && (s.colW[i] = col.wpx));
        (ws['!merges'] || []).forEach((m) => s.merges.push({ r1: m.s.r, c1: m.s.c, r2: m.e.r, c2: m.e.c }));
        for (const [addr, cell] of Object.entries(ws)) if (addr[0] !== '!' && cell.c?.length) { const { r, c } = XLSX.utils.decode_cell(addr); s.comments[key(r, c)] = cell.c.map((x) => x.t).join('\n'); }
        s.rows = Math.max(DEF_ROWS, range.e.r + 30); s.cols = Math.max(DEF_COLS, range.e.c + 2);
        return s;
      });
      book = { sheets, charts: [] }; cur = 0; buildHF(); renderGrid(); select(0, 0);
      name = f.name.replace(/\.\w+$/, ''); fb.nameInput.value = name; toast(`Imported ${sheets.length} sheet(s)`);
    } catch (e) { console.error(e); toast('Import failed: ' + e.message); }
  }
  function toWorkbook() {
    const wb = XLSX.utils.book_new();
    for (const s of book.sheets) {
      const ws = {}; let maxR = 0, maxC = 0; const id = hf.getSheetId(s.name);
      for (const [k, cell] of Object.entries(s.cells)) {
        if (cell.v == null) continue; const [r, c] = k.split(',').map(Number); maxR = Math.max(maxR, r); maxC = Math.max(maxC, c);
        const val = hf.getCellValue({ sheet: id, row: r, col: c }); const addr = XLSX.utils.encode_cell({ r, c });
        const out = {};
        if (cell.v.startsWith('=')) out.f = cell.v.slice(1);
        if (val instanceof DetailedCellError) { out.t = 'e'; out.v = 0x0F; out.w = val.value; }
        else if (typeof val === 'number') { out.t = 'n'; out.v = val; const z = { int: '#,##0', num: '#,##0.00', pkr: '"Rs "#,##0', usd: '"$"#,##0.00', pct: '0.0%', date: 'yyyy-mm-dd', dmy: 'dd/mm/yyyy', time: 'hh:mm', datetime: 'yyyy-mm-dd hh:mm', sci: '0.00E+00' }[cell.s?.fmt]; if (z) out.z = z; }
        else if (typeof val === 'boolean') { out.t = 'b'; out.v = val; }
        else { out.t = 's'; out.v = val == null ? '' : String(val); }
        ws[addr] = out;
      }
      ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
      if (s.merges?.length) ws['!merges'] = s.merges.map((m) => ({ s: { r: m.r1, c: m.c1 }, e: { r: m.r2, c: m.c2 } }));
      for (const [k, txt] of Object.entries(s.comments || {})) { const [r, c] = k.split(',').map(Number); const a = XLSX.utils.encode_cell({ r, c }); ws[a] ||= { t: 's', v: '' }; ws[a].c = [{ a: 'RRR Excel', t: txt }]; maxR = Math.max(maxR, r); maxC = Math.max(maxC, c); }
      ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
      ws['!cols'] = Array.from({ length: maxC + 1 }, (_, i) => ({ wpx: s.colW[i] || 90 }));
      XLSX.utils.book_append_sheet(wb, ws, s.name);
    }
    return wb;
  }
  const exportXlsx = () => download((name || 'workbook') + '.xlsx', new Blob([XLSX.write(toWorkbook(), { type: 'array', bookType: 'xlsx', compression: true })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const exportOds = () => download((name || 'workbook') + '.ods', new Blob([XLSX.write(toWorkbook(), { type: 'array', bookType: 'ods' })], { type: 'application/vnd.oasis.opendocument.spreadsheet' }));
  const exportCsv = () => { const wb = toWorkbook(); download(`${name || 'sheet'}-${S().name}.csv`, '\ufeff' + XLSX.utils.sheet_to_csv(wb.Sheets[S().name]), 'text/csv'); };

  async function insertFn() {
    const fns = ['SUM', 'AVERAGE', 'COUNT', 'COUNTA', 'MAX', 'MIN', 'IF', 'SUMIF', 'COUNTIF', 'VLOOKUP', 'XLOOKUP', 'INDEX', 'MATCH', 'ROUND', 'CONCATENATE', 'TEXT', 'TODAY', 'NOW', 'LEN', 'UPPER', 'LOWER', 'TRIM', 'PMT', 'IFERROR', 'AND', 'OR'];
    const s = h('select', { size: 10, style: 'width:100%' }, ...fns.map((f) => h('option', { value: f }, f)));
    const all = HyperFormula.getRegisteredFunctionNames('enGB');
    const ok = await modal(`Insert function (${all.length} available)`, h('div', {}, s, h('p', { class: 'muted' }, 'Tip: type any function directly, e.g. =VLOOKUP(A2,Sheet2!A:B,2,FALSE)')), [{ label: 'Insert', primary: true, value: () => s.value }]);
    if (ok) { const { r1, r2, c1, c2 } = norm(); const arg = r1 === r2 && c1 === c2 ? '' : rangeStr(); startEdit(`=${ok}(${arg}`); }
  }
  function autoSum() {
    const { r1, c1 } = norm(); let r = r1 - 1; while (r >= 0 && typeof getVal(r, c1) === 'number') r--;
    if (r === r1 - 1) return startEdit('=SUM(');
    setRaw(r1, c1, `=SUM(${colName(c1)}${r + 2}:${colName(c1)}${r1})`); syncBar();
  }

  // ===================== v2 advanced features =====================
  const normSheet = (s) => { s.merges ||= []; s.cf ||= []; s.dv ||= []; s.comments ||= {}; s.freeze ||= { r: 0, c: 0 }; s.colW ||= {}; return s; };
  const parseRange = (str) => { const [a, b] = String(str).toUpperCase().replace(/\$/g, '').split(':'); const p = parseRef(a), q = parseRef(b || a); if (!p || !q) return null; return { r1: Math.min(p.r, q.r), r2: Math.max(p.r, q.r), c1: Math.min(p.c, q.c), c2: Math.max(p.c, q.c) }; };
  const inR = (g, r, c) => r >= g.r1 && r <= g.r2 && c >= g.c1 && c <= g.c2;
  const mergeAt = (r, c) => S().merges.find((m) => inR(m, r, c));

  // ---- merges
  function applyMerges() {
    const s = S();
    table.querySelectorAll('td[rowspan],td[colspan]').forEach((t) => { t.removeAttribute('rowspan'); t.removeAttribute('colspan'); });
    table.querySelectorAll('td.covered').forEach((t) => t.classList.remove('covered'));
    for (const m of s.merges) for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) { const t = td(r, c); if (!t) continue; if (r === m.r1 && c === m.c1) { t.rowSpan = m.r2 - m.r1 + 1; t.colSpan = m.c2 - m.c1 + 1; } else t.classList.add('covered'); }
  }
  function mergeCells(center = true) {
    const g = norm(); if (g.r1 === g.r2 && g.c1 === g.c2) return toast('Select more than one cell');
    const s = S(); s.merges = s.merges.filter((m) => !(m.r1 <= g.r2 && m.r2 >= g.r1 && m.c1 <= g.c2 && m.c2 >= g.c1));
    s.merges.push({ ...g }); if (center) { const c0 = (s.cells[key(g.r1, g.c1)] ||= {}); (c0.s ||= {}).al = 'center'; }
    applyMerges(); refresh(); select(g.r1, g.c1);
  }
  function unmerge() { const g = norm(); const s = S(); s.merges = s.merges.filter((m) => !(m.r1 <= g.r2 && m.r2 >= g.r1 && m.c1 <= g.c2 && m.c2 >= g.c1)); applyMerges(); refresh(); }

  // ---- freeze panes
  function applyFreeze() {
    const s = S(); const { r: fr, c: fc } = s.freeze;
    table.querySelectorAll('.frz').forEach((t) => { t.classList.remove('frz', 'frz-r', 'frz-c'); t.style.top = ''; t.style.left = ''; });
    if (!fr && !fc) return;
    const headH = table.tHead.rows[0].offsetHeight; const rows = table.tBodies[0].rows;
    const tops = []; let y = headH; for (let r = 0; r < fr; r++) { tops[r] = y; y += rows[r]?.offsetHeight || 25; }
    const lefts = []; let x = 46; for (let c = 0; c < fc; c++) { lefts[c] = x; x += s.colW[c] || 90; }
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
      const isR = r < fr, isC = c < fc; if (!isR && !isC) continue; const t = td(r, c); if (!t) continue;
      t.classList.add('frz'); if (isR) { t.classList.add('frz-r'); t.style.top = tops[r] + 'px'; } if (isC) { t.classList.add('frz-c'); t.style.left = lefts[c] + 'px'; }
    }
    for (let r = 0; r < fr; r++) { const th = rows[r]?.cells[0]; if (th) { th.classList.add('frz'); th.style.top = tops[r] + 'px'; } }
    for (let c = 0; c < fc; c++) { const th = table.tHead.rows[0].cells[c + 1]; if (th) { th.classList.add('frz'); th.style.left = lefts[c] + 'px'; } }
  }
  function freeze(mode) { const s = S(); s.freeze = mode === 'none' ? { r: 0, c: 0 } : mode === 'row' ? { r: 1, c: 0 } : mode === 'col' ? { r: 0, c: 1 } : { r: act.r, c: act.c }; applyFreeze(); toast(mode === 'none' ? 'Panes unfrozen' : `Frozen ${s.freeze.r} row(s), ${s.freeze.c} column(s)`); }

  // ---- conditional formatting
  const hex2rgb = (h2) => [1, 3, 5].map((i) => parseInt(h2.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + hex2rgb(a).map((x, i) => Math.round(x + (hex2rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');
  function cfStyles() {
    const s = S(); const out = new Map(); if (!s.cf.length) return out;
    for (const rule of s.cf) {
      const g = parseRange(rule.range); if (!g) continue;
      const cells = []; for (let r = g.r1; r <= Math.min(g.r2, s.rows - 1); r++) for (let c = g.c1; c <= Math.min(g.c2, s.cols - 1); c++) if (s.cells[key(r, c)]?.v != null) cells.push([r, c, getVal(r, c)]);
      const ns = cells.map((x) => x[2]).filter((v) => typeof v === 'number'); const mn = Math.min(...ns), mx = Math.max(...ns);
      const counts = new Map(); if (rule.type === 'dup' || rule.type === 'unique') cells.forEach(([, , v]) => counts.set(String(v), (counts.get(String(v)) || 0) + 1));
      const sortedDesc = [...ns].sort((a, b) => b - a); const avg = ns.reduce((a, b) => a + b, 0) / (ns.length || 1);
      for (const [r, c, v] of cells) {
        let css = null; const n = typeof v === 'number' ? v : NaN; const a = +rule.v1, b = +rule.v2;
        const hit = { gt: n > a, lt: n < a, ge: n >= a, le: n <= a, between: n >= Math.min(a, b) && n <= Math.max(a, b), eq: String(v).toLowerCase() === String(rule.v1).toLowerCase(), ne: String(v).toLowerCase() !== String(rule.v1).toLowerCase(), contains: String(v).toLowerCase().includes(String(rule.v1).toLowerCase()), dup: counts.get(String(v)) > 1, unique: counts.get(String(v)) === 1, top: !isNaN(n) && n >= (sortedDesc[Math.max(0, (+rule.v1 || 10) - 1)] ?? Infinity), bottom: !isNaN(n) && n <= ([...sortedDesc].reverse()[Math.max(0, (+rule.v1 || 10) - 1)] ?? -Infinity), above: n > avg, below: n < avg, blank: v === '' || v == null, error: v instanceof DetailedCellError }[rule.type];
        if (rule.type === 'scale' && !isNaN(n) && mx > mn) css = `background:${mix(rule.c1 || '#f8696b', rule.c2 || '#63be7b', (n - mn) / (mx - mn))};`;
        else if (rule.type === 'scale3' && !isNaN(n) && mx > mn) { const t = (n - mn) / (mx - mn); css = `background:${t < 0.5 ? mix('#f8696b', '#ffeb84', t * 2) : mix('#ffeb84', '#63be7b', (t - 0.5) * 2)};`; }
        else if (rule.type === 'bar' && !isNaN(n) && mx > 0) { const p = Math.max(0, Math.min(100, (n / mx) * 100)); css = `background:linear-gradient(90deg,${rule.c1 || '#638ec6'}88 ${p}%,transparent ${p}%);`; }
        else if (rule.type === 'icons' && !isNaN(n) && mx > mn) { const t = (n - mn) / (mx - mn); out.set(key(r, c), { css: '', icon: t > 0.66 ? '🟢' : t > 0.33 ? '🟡' : '🔴' }); continue; }
        else if (hit) css = `background:${rule.bg || '#ffc7ce'};color:${rule.color || '#9c0006'};${rule.b ? 'font-weight:700;' : ''}`;
        if (css) out.set(key(r, c), { css: (out.get(key(r, c))?.css || '') + css });
      }
    }
    return out;
  }
  async function cfDialog() {
    const s = S();
    const type = h('select', {}, ...[['gt', 'Greater than'], ['lt', 'Less than'], ['ge', 'Greater or equal'], ['le', 'Less or equal'], ['between', 'Between'], ['eq', 'Equal to'], ['ne', 'Not equal to'], ['contains', 'Text contains'], ['dup', 'Duplicate values'], ['unique', 'Unique values'], ['top', 'Top N'], ['bottom', 'Bottom N'], ['above', 'Above average'], ['below', 'Below average'], ['blank', 'Blank cells'], ['error', 'Errors'], ['scale', 'Color scale (red→green)'], ['scale3', '3-color scale'], ['bar', 'Data bars'], ['icons', 'Icon set (●)']].map(([v, l]) => h('option', { value: v }, l)));
    const rng = h('input', { value: rangeStr() }), v1 = h('input', { placeholder: 'value', style: 'width:90px' }), v2 = h('input', { placeholder: 'and', style: 'width:90px' });
    const preset = h('select', {}, ...[['#ffc7ce|#9c0006', 'Light red fill, dark red text'], ['#c6efce|#006100', 'Green fill, dark green text'], ['#ffeb9c|#9c5700', 'Yellow fill, dark yellow text'], ['#bdd7ee|#1f4e78', 'Blue fill'], ['#ffffff|#c00000', 'Red text only']].map(([v, l]) => h('option', { value: v }, l)));
    const list = h('div', {}); const renderList = () => { list.innerHTML = ''; s.cf.forEach((r, i) => list.append(h('div', { class: 'row' }, h('span', { class: 'pill' }, `${r.range}: ${r.type} ${r.v1 ?? ''} ${r.v2 ?? ''}`), h('button', { class: 'tb danger', onclick: () => { s.cf.splice(i, 1); renderList(); refresh(); } }, '🗑')))); if (!s.cf.length) list.append(h('small', { class: 'muted' }, 'No rules on this sheet yet.')); };
    renderList();
    const ok = await modal('Conditional formatting', h('div', {}, h('label', { class: 'field' }, 'Apply to range', rng), h('div', { class: 'row' }, type, v1, v2), h('label', { class: 'field' }, 'Format', preset), h('h4', {}, 'Rules on this sheet'), list), [{ label: 'Add rule', primary: true }]);
    if (!ok) return; const [bg, color] = preset.value.split('|');
    s.cf.push({ range: rng.value.toUpperCase(), type: type.value, v1: v1.value, v2: v2.value, bg, color }); refresh(); toast('Rule added');
  }

  // ---- data validation
  const dvAt = (r, c) => S().dv.find((d) => { const g = parseRange(d.range); return g && inR(g, r, c); });
  function validate(r, c, v) {
    const d = dvAt(r, c); if (!d || v === '' || v == null) return true;
    if (d.type === 'list') return d.list.split(',').map((x) => x.trim().toLowerCase()).includes(String(v).trim().toLowerCase());
    const n = Number(String(v).replace(/,/g, ''));
    if (d.type === 'number' || d.type === 'whole') return !isNaN(n) && (d.type !== 'whole' || Number.isInteger(n)) && (d.min === '' || n >= +d.min) && (d.max === '' || n <= +d.max);
    if (d.type === 'textlen') return (d.min === '' || String(v).length >= +d.min) && (d.max === '' || String(v).length <= +d.max);
    if (d.type === 'date') return !isNaN(Date.parse(v));
    return true;
  }
  async function dvDialog() {
    const s = S(); const rng = h('input', { value: rangeStr() }); const type = h('select', {}, ...[['list', 'List (dropdown)'], ['whole', 'Whole number'], ['number', 'Decimal number'], ['textlen', 'Text length'], ['date', 'Date']].map(([v, l]) => h('option', { value: v }, l)));
    const list = h('input', { placeholder: 'Yes, No, Maybe' }), mn = h('input', { placeholder: 'min', style: 'width:80px' }), mx = h('input', { placeholder: 'max', style: 'width:80px' }), msg = h('input', { placeholder: 'Error message (optional)' });
    const ok = await modal('Data validation', h('div', {}, h('label', { class: 'field' }, 'Range', rng), h('label', { class: 'field' }, 'Allow', type), h('label', { class: 'field' }, 'List items (comma separated)', list), h('div', { class: 'row' }, 'Min', mn, 'Max', mx), h('label', { class: 'field' }, 'Message', msg), h('p', { class: 'muted' }, `${s.dv.length} rule(s) on this sheet.`)), [{ label: 'Apply', primary: true }, { label: 'Clear rules in range', value: () => 'clear' }]);
    if (ok === 'clear') { const g = norm(); s.dv = s.dv.filter((d) => { const q = parseRange(d.range); return !(q && q.r1 <= g.r2 && q.r2 >= g.r1 && q.c1 <= g.c2 && q.c2 >= g.c1); }); return toast('Validation cleared'); }
    if (!ok) return; s.dv.push({ range: rng.value.toUpperCase(), type: type.value, list: list.value, min: mn.value, max: mx.value, msg: msg.value }); toast('Validation added');
  }

  // ---- comments
  async function editComment() {
    const k = key(act.r, act.c); const cur0 = S().comments[k] || '';
    const ta = h('textarea', { rows: 4, style: 'width:100%' }, cur0);
    const ok = await modal(`Comment · ${colName(act.c)}${act.r + 1}`, ta, [{ label: 'Save', primary: true, value: () => 'save' }, { label: 'Delete', value: () => 'del' }]);
    if (ok === 'save') { if (ta.value.trim()) S().comments[k] = ta.value.trim(); else delete S().comments[k]; } else if (ok === 'del') delete S().comments[k]; else return;
    refresh();
  }

  // ---- find & replace panel
  let findPanel = null;
  function openFind(replace) {
    if (findPanel) { findPanel.remove(); findPanel = null; }
    const q = h('input', { placeholder: 'Find', style: 'width:160px' }), rp = h('input', { placeholder: 'Replace with', style: 'width:160px' });
    const mc = h('input', { type: 'checkbox' }), whole = h('input', { type: 'checkbox' }), all = h('input', { type: 'checkbox' }); const info = h('small', { class: 'muted' }, '');
    let matches = [], idx = -1;
    const test = (txt) => { const a = mc.checked ? txt : txt.toLowerCase(), b = mc.checked ? q.value : q.value.toLowerCase(); return whole.checked ? a === b : a.includes(b); };
    const scan = () => { matches = []; const sheets = all.checked ? book.sheets.map((_, i) => i) : [cur]; for (const si of sheets) for (const [k, c] of Object.entries(book.sheets[si].cells)) { if (c.v == null) continue; const [r, cc] = k.split(',').map(Number); const shown = si === cur ? fmtVal(getVal(r, cc), c.s?.fmt) : c.v; if (test(c.v) || test(shown)) matches.push([si, r, cc]); } matches.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); info.textContent = `${matches.length} found`; };
    const next = () => { if (!q.value) return; scan(); if (!matches.length) return; idx = (idx + 1) % matches.length; const [si, r, c] = matches[idx]; if (si !== cur) { cur = si; hidden.clear(); renderGrid(); } select(r, c); info.textContent = `${idx + 1} of ${matches.length}`; };
    const rx = () => new RegExp(q.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), mc.checked ? 'g' : 'gi');
    const replaceOne = () => { const v = getRaw(act.r, act.c); if (q.value && test(v)) { setRaw(act.r, act.c, whole.checked ? rp.value : v.replace(rx(), rp.value)); } next(); };
    const replaceAll = () => { if (!q.value) return; scan(); let n = 0; const save = cur; for (const [si, r, c] of matches) { cur = si; const v = getRaw(r, c); const nv = whole.checked ? rp.value : v.replace(rx(), rp.value); if (nv !== v) { setRaw(r, c, nv, true); n++; } } cur = save; refresh(); toast(`${n} replacement(s)`); };
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } if (e.key === 'Escape') close(); e.stopPropagation(); });
    rp.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); });
    const close = () => { findPanel?.remove(); findPanel = null; wrap.focus(); };
    findPanel = h('div', { class: 'findpanel' }, q, btn('Find next', next), replace ? h('span', { class: 'row' }, rp, btn('Replace', replaceOne), btn('Replace all', replaceAll)) : btn('Replace…', () => openFind(true)), h('label', {}, mc, ' Match case'), h('label', {}, whole, ' Entire cell'), h('label', {}, all, ' All sheets'), info, h('button', { class: 'tb', onclick: close, title: 'Close (Esc)' }, '✕'));
    fbar.after(findPanel); q.focus();
  }

  // ---- fill handle & fill series
  const fillH = h('div', { class: 'fillh', title: 'Drag to fill' });
  function positionFill() {
    const g = norm(); const el = td(g.r2, g.c2); if (!el || el.offsetParent == null) { fillH.style.display = 'none'; return; }
    fillH.style.display = ''; fillH.style.left = table.offsetLeft + el.offsetLeft + el.offsetWidth - 4 + 'px'; fillH.style.top = table.offsetTop + el.offsetTop + el.offsetHeight - 4 + 'px';
  }
  const MONTHS = [['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']];
  const cap = (src, w) => (src === src.toUpperCase() ? w.toUpperCase() : src[0] === src[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w);
  function seriesGen(src, srcRows) {
    // src: raw strings of the source cells (in fill direction order)
    const isNum = (x) => x !== '' && !x.startsWith('=') && !isNaN(+x.replace(/,/g, ''));
    if (src.length >= 2 && src.every(isNum)) { const a = src.map((x) => +x.replace(/,/g, '')); const step = (a[a.length - 1] - a[0]) / (a.length - 1); return (i) => String(+(a[a.length - 1] + step * (i + 1)).toPrecision(12)); }
    if (src.length === 1 && !src[0].startsWith('=')) {
      const s0 = src[0]; for (const list of MONTHS) { const ix = list.indexOf(s0.toLowerCase()); if (ix >= 0) return (i) => cap(s0, list[(ix + i + 1) % list.length]); }
      const m = /^(.*?)(\d+)(\D*)$/.exec(s0); if (m && m[1] !== '' && !isNum(s0)) return (i) => m[1] + String(+m[2] + i + 1).padStart(m[2].length, '0') + m[3];
    }
    return (i, off) => { const j = i % src.length; const v = src[j]; return v.startsWith('=') ? shiftFormula(v, off.dr, off.dc) : v; };
  }
  function fillSeries(dir, n) {
    const g = norm(); const s = S(); if (n <= 0) return;
    if (dir === 'down' || dir === 'up') ensureSize(dir === 'down' ? g.r2 + n + 1 : 0, 0);
    if (dir === 'right') ensureSize(0, g.c2 + n + 1);
    hf.batch(() => {
      if (dir === 'down' || dir === 'up') for (let c = g.c1; c <= g.c2; c++) {
        const rows = []; for (let r = g.r1; r <= g.r2; r++) rows.push(r); if (dir === 'up') rows.reverse();
        const src = rows.map((r) => getRaw(r, c)); const gen = seriesGen(src);
        for (let i = 0; i < n; i++) { const tr = dir === 'down' ? g.r2 + 1 + i : g.r1 - 1 - i; if (tr < 0) break; const from = rows[i % rows.length]; setRaw(tr, c, gen(i, { dr: tr - from, dc: 0 }), true); const st = s.cells[key(from, c)]?.s; if (st) (s.cells[key(tr, c)] ||= {}).s = { ...st }; }
      }
      else for (let r = g.r1; r <= g.r2; r++) {
        const cols = []; for (let c = g.c1; c <= g.c2; c++) cols.push(c); if (dir === 'left') cols.reverse();
        const src = cols.map((c) => getRaw(r, c)); const gen = seriesGen(src);
        for (let i = 0; i < n; i++) { const tc = dir === 'right' ? g.c2 + 1 + i : g.c1 - 1 - i; if (tc < 0) break; const from = cols[i % cols.length]; setRaw(r, tc, gen(i, { dr: 0, dc: tc - from }), true); const st = s.cells[key(r, from)]?.s; if (st) (s.cells[key(r, tc)] ||= {}).s = { ...st }; }
      }
    });
    if (dir === 'down') sel = { ...g, r2: g.r2 + n }; if (dir === 'up') sel = { ...g, r1: Math.max(0, g.r1 - n) }; if (dir === 'right') sel = { ...g, c2: g.c2 + n }; if (dir === 'left') sel = { ...g, c1: Math.max(0, g.c1 - n) };
    refresh(); paintSel();
  }
  function fillCopy(dir) { // Ctrl+D / Ctrl+R: copy first row/col of selection into the rest
    const g = norm(); hf.batch(() => {
      if (dir === 'down') { const r0 = g.r1 === g.r2 ? g.r1 - 1 : g.r1; if (r0 < 0) return; for (let c = g.c1; c <= g.c2; c++) for (let r = r0 + 1; r <= g.r2; r++) setRaw(r, c, shiftFormula(getRaw(r0, c), r - r0, 0), true); }
      else { const c0 = g.c1 === g.c2 ? g.c1 - 1 : g.c1; if (c0 < 0) return; for (let r = g.r1; r <= g.r2; r++) for (let c = c0 + 1; c <= g.c2; c++) setRaw(r, c, shiftFormula(getRaw(r, c0), 0, c - c0), true); }
    }); refresh(); syncBar();
  }
  fillH.addEventListener('mousedown', (e) => {
    e.preventDefault(); e.stopPropagation(); const g = norm(); let target = null;
    const over = (ev) => { const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('td[data-r]'); if (!t) return; target = { r: +t.dataset.r, c: +t.dataset.c }; table.querySelectorAll('.fillprev').forEach((x) => x.classList.remove('fillprev')); const dr = target.r > g.r2 ? target.r - g.r2 : target.r < g.r1 ? target.r - g.r1 : 0, dc = target.c > g.c2 ? target.c - g.c2 : target.c < g.c1 ? target.c - g.c1 : 0; const vert = Math.abs(dr) >= Math.abs(dc); const b = vert ? { r1: Math.min(g.r1, target.r), r2: Math.max(g.r2, target.r), c1: g.c1, c2: g.c2 } : { r1: g.r1, r2: g.r2, c1: Math.min(g.c1, target.c), c2: Math.max(g.c2, target.c) }; for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) td(r, c)?.classList.add('fillprev'); };
    const up = () => { removeEventListener('mousemove', over); removeEventListener('mouseup', up); table.querySelectorAll('.fillprev').forEach((x) => x.classList.remove('fillprev')); if (!target) return; const dr = target.r > g.r2 ? target.r - g.r2 : target.r < g.r1 ? target.r - g.r1 : 0, dc = target.c > g.c2 ? target.c - g.c2 : target.c < g.c1 ? target.c - g.c1 : 0; if (Math.abs(dr) >= Math.abs(dc)) { if (dr > 0) fillSeries('down', dr); else if (dr < 0) fillSeries('up', -dr); } else { if (dc > 0) fillSeries('right', dc); else fillSeries('left', -dc); } };
    addEventListener('mousemove', over); addEventListener('mouseup', up);
  });
  wrap.append(fillH);

  // ---- pivot table
  async function pivotDialog() {
    const reg = dataRegion(); const header = []; for (let c = reg.c1; c <= reg.c2; c++) header.push(fmtVal(getVal(reg.r1, c)) || colName(c));
    if (reg.r2 <= reg.r1) return toast('Select a table with a header row');
    const opts = (withNone) => [...(withNone ? [h('option', { value: '' }, '(none)')] : []), ...header.map((x, i) => h('option', { value: i }, x))];
    const rowF = h('select', {}, ...opts(false)), colF = h('select', {}, ...opts(true)), valF = h('select', {}, ...opts(false)); valF.value = String(header.length - 1);
    const agg = h('select', {}, ...['SUM', 'COUNT', 'AVERAGE', 'MAX', 'MIN'].map((x) => h('option', { value: x }, x)));
    const ok = await modal('Create pivot table', h('div', {}, h('p', { class: 'muted' }, `Source: ${colName(reg.c1)}${reg.r1 + 1}:${colName(reg.c2)}${reg.r2 + 1} (first row = headers). Result goes to a new sheet.`), h('label', { class: 'field' }, 'Rows', rowF), h('label', { class: 'field' }, 'Columns (optional)', colF), h('label', { class: 'field' }, 'Values', valF), h('label', { class: 'field' }, 'Summarise by', agg)), [{ label: 'Create', primary: true }]);
    if (!ok) return;
    const ri = +rowF.value, ci = colF.value === '' ? -1 : +colF.value, vi = +valF.value;
    const data = []; for (let r = reg.r1 + 1; r <= reg.r2; r++) { const row = []; for (let c = reg.c1; c <= reg.c2; c++) row.push(getVal(r, c)); data.push(row); }
    const rk = [...new Set(data.map((d) => fmtVal(d[ri])))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const ck = ci < 0 ? ['Total'] : [...new Set(data.map((d) => fmtVal(d[ci])))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const aggF = (vals) => { const n = vals.filter((x) => typeof x === 'number'); return { SUM: n.reduce((a, b) => a + b, 0), COUNT: vals.length, AVERAGE: n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0, MAX: n.length ? Math.max(...n) : 0, MIN: n.length ? Math.min(...n) : 0 }[agg.value]; };
    let pn = 1; while (book.sheets.some((x) => x.name === 'Pivot' + pn)) pn++;
    const ns = normSheet(newSheet('Pivot' + pn)); const put = (r, c, v, st) => { ns.cells[key(r, c)] = { v: String(v), ...(st ? { s: st } : {}) }; };
    put(0, 0, `${agg.value} of ${header[vi]}`, { b: 1 }); put(1, 0, header[ri], { b: 1, bg: '#dbe7ff' });
    ck.forEach((k, j) => put(1, j + 1, k, { b: 1, bg: '#dbe7ff' })); if (ci >= 0) put(1, ck.length + 1, 'Grand total', { b: 1, bg: '#dbe7ff' });
    rk.forEach((rkey, i) => { put(i + 2, 0, rkey); const rowsD = data.filter((d) => fmtVal(d[ri]) === rkey); ck.forEach((k, j) => { const vals = rowsD.filter((d) => ci < 0 || fmtVal(d[ci]) === k).map((d) => d[vi]); put(i + 2, j + 1, +aggF(vals).toPrecision(12)); }); if (ci >= 0) put(i + 2, ck.length + 1, +aggF(rowsD.map((d) => d[vi])).toPrecision(12), { b: 1 }); });
    const tr = rk.length + 2; put(tr, 0, 'Grand total', { b: 1, bg: '#f1f3f8' }); ck.forEach((k, j) => put(tr, j + 1, +aggF(data.filter((d) => ci < 0 || fmtVal(d[ci]) === k).map((d) => d[vi])).toPrecision(12), { b: 1, bg: '#f1f3f8' })); if (ci >= 0) put(tr, ck.length + 1, +aggF(data.map((d) => d[vi])).toPrecision(12), { b: 1, bg: '#f1f3f8' });
    ns.colW[0] = 150; book.sheets.push(ns); hf.addSheet(ns.name); cur = book.sheets.length - 1; hf.setSheetContent(hf.getSheetId(ns.name), (() => { const arr = []; for (const [k, c] of Object.entries(ns.cells)) { const [r, cc] = k.split(',').map(Number); (arr[r] ||= [])[cc] = toHF(c.v); } for (let i = 0; i < arr.length; i++) arr[i] ||= []; return arr; })());
    renderGrid(); select(0, 0); toast('Pivot table created');
  }

  // ---- format cells (Ctrl+1)
  async function formatDialog() {
    const st = S().cells[key(act.r, act.c)]?.s || {};
    const f = h('select', {}, ...[['', 'General'], ['int', 'Number 1,234'], ['num', 'Number 1,234.00'], ['pkr', 'Currency Rs'], ['usd', 'Currency $'], ['pct', 'Percent'], ['date', 'Date (yyyy-mm-dd)'], ['dmy', 'Date (dd/mm/yyyy)'], ['time', 'Time (hh:mm)'], ['datetime', 'Date & time'], ['sci', 'Scientific'], ['text', 'Text']].map(([v, l]) => h('option', { value: v }, l))); f.value = st.fmt || '';
    const cb = (p, l) => { const i = h('input', { type: 'checkbox', checked: !!st[p] }); i.dataset.p = p; return h('label', {}, i, ' ' + l); };
    const al = h('select', {}, ...[['', 'General'], ['left', 'Left'], ['center', 'Center'], ['right', 'Right']].map(([v, l]) => h('option', { value: v }, l))); al.value = st.al || '';
    const va = h('select', {}, ...[['', 'Bottom'], ['middle', 'Middle'], ['top', 'Top']].map(([v, l]) => h('option', { value: v }, l))); va.value = st.va || '';
    const bd = h('select', {}, ...[['', 'No border'], ['all', 'All borders'], ['bottom', 'Bottom border'], ['thick', 'Thick bottom'], ['double', 'Double bottom']].map(([v, l]) => h('option', { value: v }, l))); bd.value = st.bd || '';
    const fs = h('input', { type: 'number', min: 6, max: 72, value: st.fs || 13, style: 'width:70px' }), col = h('input', { type: 'color', value: st.color || '#000000' }), bg = h('input', { type: 'color', value: st.bg || '#ffffff' });
    const box = h('div', {}, h('label', { class: 'field' }, 'Number format', f), h('div', { class: 'row' }, cb('b', 'Bold'), cb('i', 'Italic'), cb('u', 'Underline'), cb('st', 'Strikethrough'), cb('wr', 'Wrap text')), h('div', { class: 'row' }, 'Size', fs, 'Text', col, 'Fill', bg, h('label', {}, h('input', { type: 'checkbox', class: 'nofill', checked: !st.bg }), ' No fill')), h('div', { class: 'row' }, 'Horizontal', al, 'Vertical', va), h('label', { class: 'field' }, 'Border', bd));
    const ok = await modal('Format cells', box, [{ label: 'Apply', primary: true }]); if (!ok) return;
    const nofill = box.querySelector('.nofill').checked; const checks = [...box.querySelectorAll('input[data-p]')];
    forRange((s) => { const set = (p, v) => (v ? (s[p] = v) : delete s[p]); set('fmt', f.value); checks.forEach((i) => set(i.dataset.p, i.checked ? 1 : 0)); set('al', al.value); set('va', va.value); set('bd', bd.value); set('fs', +fs.value !== 13 ? fs.value : ''); set('color', col.value !== '#000000' ? col.value : ''); set('bg', nofill ? '' : bg.value); });
  }

  // ---- formula autocomplete + help + F4
  const ALL_FN = HyperFormula.getRegisteredFunctionNames('enGB').sort();
  const ac = h('div', { class: 'acpop', style: 'display:none' }); document.body.append(ac);
  const fnHint = h('div', { class: 'fnhint' });
  const MODERN_FN = new Set(['IFS','SWITCH','MAXIFS','MINIFS','TEXTJOIN','CONCAT','XLOOKUP','XMATCH','FILTER','SORT','SORTBY','UNIQUE','SEQUENCE','TOCOL','TOROW','TAKE','DROP','CHOOSECOLS','CHOOSEROWS','LET','TEXTBEFORE','TEXTAFTER']);
  const compatibility = selectBox([['all','All functions'],['2016','Excel 2016 mode']], v => { book.compatibility = v; acUpdate(acInput || finput); toast(v === '2016' ? 'Excel 2016 compatibility warnings enabled' : 'All supported formulas enabled'); }, 'Formula compatibility');
  compatibility.value = book.compatibility || 'all';
  const compatibilityReport = () => {
    const used = new Set();
    for (const sh of book.sheets) for (const cell of Object.values(sh.cells || {})) {
      const formula = String(cell?.v || '');
      if (!formula.startsWith('=')) continue;
      for (const fn of MODERN_FN) if (formula.toUpperCase().replace(/\s+/g, '').includes(fn + '(')) used.add(fn);
    }
    const names = [...used].sort();
    modal('Excel 2016 compatibility report', h('div', {}, names.length
      ? h('p', {}, 'These newer functions may not calculate in Excel 2016: ' + names.join(', '))
      : h('p', {}, 'No known newer-than-Excel-2016 functions were detected in this workbook.'),
      h('small', { class: 'muted' }, 'This is a formula-name check, not a guarantee of complete file-format compatibility.')), [{ label: 'Close', primary: true }]);
  };
  let acItems = [], acIdx = 0, acInput = null;
  function acUpdate(inp) {
    acInput = inp; const v = inp.value, pos = inp.selectionStart ?? v.length;
    const before = v.slice(0, pos); const hint = (() => { let depth = 0; for (let i = before.length - 1; i >= 0; i--) { const ch = before[i]; if (ch === ')') depth++; else if (ch === '(') { if (depth === 0) { const m = /([A-Z][A-Z0-9.]*)$/i.exec(before.slice(0, i)); return m && m[1].toUpperCase(); } depth--; } } return null; })();
    fnHint.textContent = ''; if (v.startsWith('=') && hint) { const hp = FN_HELP[hint]; fnHint.append(h('b', {}, hint), '(' + (hp ? hp[0] : '…') + ')', hp ? h('span', { class: 'muted' }, '  ·  ' + hp[1]) : '', book.compatibility === '2016' && MODERN_FN.has(hint) ? h('span', { class: 'compat-warning' }, '  ·  Not supported in Excel 2016') : ''); }
    const m = /(?:^=|[=(,+\-*/^&<> ])([A-Z][A-Z0-9.]*)$/i.exec(before);
    if (!v.startsWith('=') || !m || m[1].length < 1) { ac.style.display = 'none'; acItems = []; return; }
    const pre = m[1].toUpperCase(); acItems = ALL_FN.filter((f) => f.startsWith(pre) && (book.compatibility !== '2016' || !MODERN_FN.has(f))).slice(0, 12);
    if (!acItems.length || (acItems.length === 1 && acItems[0] === pre)) { ac.style.display = 'none'; acItems = []; return; }
    acIdx = 0; renderAc(); const r = inp.getBoundingClientRect(); ac.style.left = r.left + 'px'; ac.style.top = r.bottom + 2 + 'px'; ac.style.display = '';
  }
  function renderAc() { ac.innerHTML = ''; acItems.forEach((f, i) => ac.append(h('div', { class: 'acitem' + (i === acIdx ? ' on' : ''), onmousedown: (e) => { e.preventDefault(); acIdx = i; acPick(); } }, h('b', {}, f), h('small', {}, FN_HELP[f] ? FN_HELP[f][1] : '')))); }
  function acPick() { const inp = acInput; if (!inp || !acItems.length) return false; const pos = inp.selectionStart; const before = inp.value.slice(0, pos).replace(/([A-Z][A-Z0-9.]*)$/i, acItems[acIdx] + '('); inp.value = before + inp.value.slice(pos); inp.setSelectionRange(before.length, before.length); ac.style.display = 'none'; acItems = []; finput.value = inp.value; acUpdate(inp); return true; }
  function acKey(e, inp) {
    if (ac.style.display !== 'none' && acItems.length) {
      if (e.key === 'ArrowDown') { acIdx = (acIdx + 1) % acItems.length; renderAc(); e.preventDefault(); return true; }
      if (e.key === 'ArrowUp') { acIdx = (acIdx - 1 + acItems.length) % acItems.length; renderAc(); e.preventDefault(); return true; }
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); acPick(); return true; }
      if (e.key === 'Escape') { ac.style.display = 'none'; acItems = []; e.preventDefault(); return true; }
    }
    if (e.key === 'F4') { e.preventDefault(); toggleAbs(inp); return true; }
    return false;
  }
  function toggleAbs(inp) {
    const v = inp.value, pos = inp.selectionStart; const re = /\$?[A-Z]{1,3}\$?\d+/gi; let m;
    while ((m = re.exec(v))) { if (pos >= m.index && pos <= m.index + m[0].length) { const t = m[0]; const ac2 = t.startsWith('$'), ar = /\$\d/.test(t); const col = t.replace(/\$/g, '').match(/[A-Z]+/i)[0], row = t.replace(/\$/g, '').match(/\d+/)[0]; const nx = !ac2 && !ar ? `$${col}$${row}` : ac2 && ar ? `${col}$${row}` : !ac2 && ar ? `$${col}${row}` : `${col}${row}`; inp.value = v.slice(0, m.index) + nx + v.slice(m.index + t.length); const np = m.index + nx.length; inp.setSelectionRange(np, np); finput.value = inp.value; return; } }
  }
  finput.addEventListener('input', () => acUpdate(finput)); finput.addEventListener('keyup', (e) => { if (!['ArrowDown', 'ArrowUp'].includes(e.key)) fnHintOnly(finput); }); finput.addEventListener('blur', () => setTimeout(() => (ac.style.display = 'none'), 150));
  finput.addEventListener('keydown', (e) => { if (acKey(e, finput)) e.stopImmediatePropagation(); }, true);
  function fnHintOnly(inp) { const d = ac.style.display; acUpdate(inp); if (d === 'none' && !acItems.length) ac.style.display = 'none'; }

  // ---- jump (Ctrl+Arrow)
  function edge(dr, dc) {
    const s = S(); const has = (r, c) => s.cells[key(r, c)]?.v != null; let r = act.r, c = act.c;
    const inside = (rr, cc) => rr >= 0 && cc >= 0 && rr < s.rows && cc < s.cols;
    if (has(r, c) && inside(r + dr, c + dc) && has(r + dr, c + dc)) { while (inside(r + dr, c + dc) && has(r + dr, c + dc)) { r += dr; c += dc; } }
    else { r += dr; c += dc; while (inside(r, c) && !has(r, c)) { r += dr; c += dc; } if (!inside(r, c)) { r -= dr; c -= dc; } }
    return { r: Math.max(0, Math.min(s.rows - 1, r)), c: Math.max(0, Math.min(s.cols - 1, c)) };
  }
  const today = () => new Date().toISOString().slice(0, 10);
  const nowTime = () => new Date().toTimeString().slice(0, 5);

  async function insertLink() { const url = await prompt('Link address (https://…)', 'https://'); if (!url) return; const label = getRaw(act.r, act.c) || url; setRaw(act.r, act.c, `=HYPERLINK("${url.replace(/"/g, '')}","${String(label).replace(/"/g, '')}")`); }
  function addSheet() { let n = book.sheets.length + 1; while (book.sheets.some((x) => x.name === 'Sheet' + n)) n++; const ns = newSheet('Sheet' + n); book.sheets.push(ns); hf.addSheet(ns.name); cur = book.sheets.length - 1; hidden.clear(); renderGrid(); select(0, 0); }
  // right-click context menu
  const ctxMenu = h('div', { class: 'ctxmenu', style: 'display:none' }); document.body.append(ctxMenu);
  const hideCtx = () => (ctxMenu.style.display = 'none'); addEventListener('mousedown', (e) => { if (!ctxMenu.contains(e.target)) hideCtx(); });
  table.addEventListener('contextmenu', (e) => {
    const t = e.target.closest('td'); if (!t) return; e.preventDefault();
    if (!inR(norm(), +t.dataset.r, +t.dataset.c)) select(+t.dataset.r, +t.dataset.c);
    const item = (l, fn) => h('div', { class: 'ctxitem', onclick: () => { hideCtx(); fn(); } }, l);
    ctxMenu.innerHTML = ''; ctxMenu.append(
      item('✂ Cut   Ctrl+X', () => { navigator.clipboard?.writeText(rangeTSV(false)); clearRange(); }), item('⧉ Copy   Ctrl+C', () => navigator.clipboard?.writeText(rangeTSV(false))), item('📋 Paste   Ctrl+V', async () => { try { pasteTSV(await navigator.clipboard.readText()); } catch { toast('Use Ctrl+V to paste'); } }),
      h('hr'), item('➕ Insert row above', insertRow), item('➖ Delete row', deleteRow), item('➕ Insert column left', insertCol), item('➖ Delete column', deleteCol),
      h('hr'), item('💬 Insert / edit comment   Shift+F2', editComment), item('🔗 Link   Ctrl+K', insertLink), item('⊞ Merge & center', () => mergeCells(true)), item('⊟ Unmerge', unmerge),
      h('hr'), item('🎨 Format cells…   Ctrl+1', formatDialog), item('🧹 Clear contents   Del', clearRange));
    ctxMenu.style.display = ''; ctxMenu.style.left = Math.min(e.clientX, innerWidth - 230) + 'px'; ctxMenu.style.top = Math.min(e.clientY, innerHeight - 380) + 'px';
  });
  wrap.addEventListener('scroll', hideCtx);
  const SHORTCUTS = [['F2', 'Edit active cell'], ['Enter / Shift+Enter', 'Move down / up'], ['Tab / Shift+Tab', 'Move right / left'], ['Ctrl+Arrow', 'Jump to edge of data'], ['Ctrl+Shift+Arrow', 'Select to edge of data'], ['Ctrl+Home / Ctrl+End', 'First / last used cell'], ['Shift+Space', 'Select row'], ['Ctrl+Space', 'Select column'], ['Ctrl+A', 'Select all'], ['Ctrl+Enter', 'Fill selection with entry'], ['Alt+Enter', 'New line in cell'], ['Ctrl+;', 'Insert today\'s date'], ['Ctrl+Shift+;', 'Insert current time'], ['Alt+=', 'AutoSum'], ['Ctrl+D / Ctrl+R', 'Fill down / right'], ['F4', 'Toggle $ absolute reference while editing'], ['Ctrl+1', 'Format cells'], ['Ctrl+B / Ctrl+I / Ctrl+U', 'Bold / Italic / Underline'], ['Ctrl+5', 'Strikethrough'], ['Ctrl+Shift+$ / Ctrl+Shift+% / Ctrl+Shift+!', 'Currency / Percent / Number format'], ['Ctrl+F / Ctrl+H', 'Find / Replace'], ['Ctrl+K', 'Insert link'], ['Ctrl+Shift+L', 'Filter'], ['Ctrl++ / Ctrl+-', 'Insert / delete row'], ['Shift+F2', 'Comment'], ['F11 / Alt+F1', 'Insert chart'], ['Shift+F11', 'New sheet'], ['Ctrl+PageDown / Ctrl+PageUp', 'Next / previous sheet (Alt+PageDown in browser)'], ['Ctrl+C / Ctrl+X / Ctrl+V', 'Copy / Cut / Paste'], ['Delete', 'Clear contents'], ['Tab (in formula)', 'Accept function suggestion']];

  const fb = fileBar('sheets', {
    getName: () => name, setName: (n) => (name = n),
    serialize: () => JSON.parse(JSON.stringify(book)),
    deserialize: (d) => { book = { compatibility: 'all', ...d }; compatibility.value = book.compatibility; cur = 0; hidden.clear(); buildHF(); renderGrid(); select(0, 0); },
    newDoc: () => { book = { sheets: [newSheet('Sheet1')], charts: [], compatibility: 'all' }; compatibility.value = 'all'; cur = 0; hidden.clear(); buildHF(); renderGrid(); select(0, 0); },
    shortcuts: SHORTCUTS,
  });

  const color = h('input', { type: 'color', class: 'tb', value: '#c00000', title: 'Text color', oninput: (e) => setStyle('color', e.target.value) });
  const fill = h('input', { type: 'color', class: 'tb', value: '#fff2cc', title: 'Fill color', oninput: (e) => setStyle('bg', e.target.value) });
  const ribbon = h('div', { class: 'ribbon' },
    group('File', btn('📥 Import', importFile, 'Import .xlsx / .xls / .ods / .csv'), btn('⬇ .xlsx', exportXlsx, 'Export Excel'), btn('⬇ .ods', exportOds), btn('⬇ CSV', exportCsv, 'Export current sheet as CSV'), btn('🖨', () => print(), 'Print')),
    group('Compatibility', compatibility, btn('Report', compatibilityReport, 'Check newer functions that may not work in Excel 2016')),
    group('Edit', btn('↶', undo, 'Undo'), btn('↷', redo, 'Redo'), btn('✂ Clear', clearRange, 'Clear contents')),
    group('Font', btn('B', () => toggleStyle('b'), 'Bold'), btn('I', () => toggleStyle('i'), 'Italic'), btn('U', () => toggleStyle('u'), 'Underline'), selectBox([['', 'Size'], '10', '12', '14', '16', '20', '24'], (v) => setStyle('fs', v)), color, fill, btn('⌫', () => forRange((s) => Object.keys(s).forEach((k) => delete s[k])), 'Clear formatting')),
    group('Align', btn('⟸', () => setStyle('al', 'left'), 'Align left'), btn('≡', () => setStyle('al', 'center'), 'Center'), btn('⟹', () => setStyle('al', 'right'), 'Align right'), btn('↵ Wrap', () => toggleStyle('wr'), 'Wrap text'), btn('⊞ Merge', () => mergeCells(true), 'Merge & center'), btn('⊟', unmerge, 'Unmerge cells'), selectBox([['', 'Borders'], ['all', 'All borders'], ['bottom', 'Bottom'], ['thick', 'Thick bottom'], ['double', 'Double bottom'], ['none', 'No border']], (v) => setStyle('bd', v === 'none' ? '' : v), 'Borders')),
    group('Number', selectBox([['', 'General'], ['int', '1,234'], ['num', '1,234.00'], ['pkr', 'Rs (PKR)'], ['usd', '$ (USD)'], ['pct', 'Percent %'], ['date', 'Date'], ['dmy', 'dd/mm/yyyy'], ['time', 'Time'], ['sci', 'Scientific'], ['text', 'Text']], (v) => setStyle('fmt', v), 'Number format'), btn('🎨 Format…', formatDialog, 'Format cells (Ctrl+1)')),
    group('Styles', btn('🌈 Conditional', cfDialog, 'Conditional formatting'), btn('✓ Validation', dvDialog, 'Data validation (dropdown lists, number limits)')),
    group('Cells', btn('+Row', insertRow, 'Insert row above'), btn('−Row', deleteRow, 'Delete row(s)'), btn('+Col', insertCol, 'Insert column left'), btn('−Col', deleteCol, 'Delete column(s)')),
    group('Formulas', btn('Σ AutoSum', autoSum), btn('ƒx Function', insertFn)),
    group('Data', btn('A→Z', () => sort(false), 'Sort ascending by active column'), btn('Z→A', () => sort(true), 'Sort descending'), btn('⏷ Filter', filter, 'Filter by active column'), btn('Clear filter', clearFilter)),
    group('Insert', btn('📊 Chart', addChart, 'Chart from selected range (F11)'), btn('🧮 Pivot', pivotDialog, 'Pivot table from data'), btn('💬 Comment', editComment, 'Comment (Shift+F2)'), btn('🔗 Link', insertLink, 'Hyperlink (Ctrl+K)')),
    group('View', btn('🔍 Find', () => openFind(false), 'Find (Ctrl+F)'), btn('⇄ Replace', () => openFind(true), 'Replace (Ctrl+H)'), selectBox([['', 'Freeze…'], ['row', 'Freeze top row'], ['col', 'Freeze first column'], ['cell', 'Freeze at active cell'], ['none', 'Unfreeze']], (v) => v && freeze(v), 'Freeze panes')),
  );
  fbar.append(fnHint);
  view.append(fb.bar, ribbon, fbar, h('div', { class: 'workspace', style: 'flex-direction:column' }, wrap), tabs, status);
  buildHF(); renderGrid(); select(0, 0); wrap.focus();
  if (params.get('id')) await fb.openId(params.get('id'));

  // expose minimal API for tests/macros
  window.__rrrSheets = { setRaw: (ref, v) => { const p = parseRef(ref); setRaw(p.r, p.c, v); }, value: (ref) => { const p = parseRef(ref); return fmtVal(getVal(p.r, p.c)); }, select: (ref) => { const p = parseRef(ref); select(p.r, p.c); }, selectRange: (a, b, at) => { const p = parseRef(a), q = parseRef(b), z = at ? parseRef(at) : p; sel = { r1: p.r, c1: p.c, r2: q.r, c2: q.c }; act = { r: z.r, c: z.c }; paintSel(); }, book: () => book, render: () => renderGrid() };
  const autoSaveTimer = setInterval(() => { if (fb.id) fb.save(true).catch(() => {}); }, 20000);
  return () => { clearInterval(autoSaveTimer); if (fb.id) fb.save(true).catch(() => {}); removeEventListener('mouseup', mu); ac.remove(); ctxMenu.remove(); fb.bar._cleanup(); charts.forEach((c) => c.chart.destroy()); hf?.destroy(); delete window.__rrrSheets; };
}
