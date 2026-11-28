import { HyperFormula, DetailedCellError } from 'hyperformula';
import * as XLSX from 'xlsx';
import { h, btn, sel as selectBox, group, fileBar, download, pickFile, toast, modal, prompt } from '../core/ui.js';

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

function newSheet(name) { return { name, cells: {}, colW: {}, rows: DEF_ROWS, cols: DEF_COLS }; }
function newBook() {
  const s = newSheet('Sheet1');
  const demo = [['Item', 'Qty', 'Price (PKR)', 'Total'], ['Notebook', 10, 150, '=B2*C2'], ['Pen', 25, 40, '=B3*C3'], ['Calculator', 2, 1800, '=B4*C4'], ['Folder', 12, 90, '=B5*C5'], ['', '', 'Grand total', '=SUM(D2:D5)']];
  demo.forEach((row, r) => row.forEach((v, c) => { if (v !== '') s.cells[key(r, c)] = { v: String(v) }; }));
  for (let c = 0; c < 4; c++) s.cells[key(0, c)].s = { b: 1, bg: '#dbe7ff' };
  s.cells[key(5, 2)].s = { b: 1 }; s.cells[key(5, 3)].s = { b: 1, fmt: 'pkr' };
  s.colW[0] = 140; s.colW[2] = 110;
  return { sheets: [s], charts: [] };
}

function toHF(raw) {
  if (raw == null || raw === '') return null;
  if (raw.startsWith('=')) return raw;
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
    refresh(); paintSel(); renderTabs(); renderCharts();
  }
  const td = (r, c) => table.tBodies[0]?.rows[r]?.cells[c + 1];

  function refresh() {
    const s = S();
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
      const cellEl = td(r, c); if (!cellEl || cellEl === editing?.td) continue;
      const cell = s.cells[key(r, c)];
      if (!cell) { if (cellEl.textContent || cellEl.getAttribute('style')) { cellEl.textContent = ''; cellEl.removeAttribute('style'); cellEl.className = cellEl.className.replace(/\b(num|err)\b/g, ''); } continue; }
      const v = cell.v != null ? getVal(r, c) : null;
      const st = cell.s || {};
      cellEl.textContent = fmtVal(v, st.fmt);
      cellEl.classList.toggle('num', typeof v === 'number' && !st.al);
      cellEl.classList.toggle('err', v instanceof DetailedCellError);
      cellEl.style.cssText = (st.b ? 'font-weight:700;' : '') + (st.i ? 'font-style:italic;' : '') + (st.u ? 'text-decoration:underline;' : '') + (st.color ? `color:${st.color};` : '') + (st.bg ? `background:${st.bg};` : '') + (st.al ? `text-align:${st.al};` : '') + (st.fs ? `font-size:${st.fs}px;` : '');
    }
    updateStatus(); updateCharts();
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
    updateStatus();
  }
  const norm = () => ({ r1: Math.min(sel.r1, sel.r2), r2: Math.max(sel.r1, sel.r2), c1: Math.min(sel.c1, sel.c2), c2: Math.max(sel.c1, sel.c2) });
  const rangeStr = () => { const { r1, r2, c1, c2 } = norm(); return `${colName(c1)}${r1 + 1}:${colName(c2)}${r2 + 1}`; };
  function syncBar() { cellRef.value = colName(act.c) + (act.r + 1); finput.value = getRaw(act.r, act.c); }
  function select(r, c, extend) {
    const s = S(); r = Math.max(0, Math.min(s.rows - 1, r)); c = Math.max(0, Math.min(s.cols - 1, c));
    if (extend) { sel.r2 = r; sel.c2 = c; } else { sel = { r1: r, c1: c, r2: r, c2: c }; act = { r, c }; }
    paintSel(); syncBar();
    const el = td(extend ? r : act.r, extend ? c : act.c);
    if (el) { const wr = wrap.getBoundingClientRect(), er = el.getBoundingClientRect(); if (er.bottom > wr.bottom) wrap.scrollTop += er.bottom - wr.bottom + 4; if (er.top < wr.top + 26) wrap.scrollTop -= wr.top + 26 - er.top; if (er.right > wr.right) wrap.scrollLeft += er.right - wr.right + 4; if (er.left < wr.left + 46) wrap.scrollLeft -= wr.left + 46 - er.left; }
  }
  const move = (dr, dc) => { let r = act.r + dr; while (dr && hidden.has(r) && r > 0 && r < S().rows - 1) r += dr; select(r, act.c + dc); };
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
    el.textContent = ''; el.append(inp); editing = { td: el, inp, r: act.r, c: act.c };
    inp.focus(); if (initial != null) inp.setSelectionRange(inp.value.length, inp.value.length);
    inp.addEventListener('input', () => (finput.value = inp.value));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); commit(); move(e.shiftKey ? -1 : 1, 0); }
      else if (e.key === 'Tab') { e.preventDefault(); commit(); move(0, e.shiftKey ? -1 : 1); }
      else if (e.key === 'Escape') { cancel(); }
      e.stopPropagation();
    });
    inp.addEventListener('blur', () => editing && editing.inp === inp && commit());
  }
  function commit() { if (!editing) return; const { r, c, inp } = editing; const v = inp.value; editing = null; inp.remove(); setRaw(r, c, v); wrap.focus({ preventScroll: true }); }
  function cancel() { if (!editing) return; editing.inp.remove(); editing = null; refresh(); wrap.focus({ preventScroll: true }); }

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
      if (e.shiftKey) select(sel.r2 + d[0], sel.c2 + d[1], true); else move(...d);
    } else if (k === 'Enter') { e.preventDefault(); move(e.shiftKey ? -1 : 1, 0); }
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
        else if (typeof val === 'number') { out.t = 'n'; out.v = val; const z = { num: '#,##0.00', pkr: '"Rs "#,##0', usd: '"$"#,##0.00', pct: '0.0%', date: 'yyyy-mm-dd' }[cell.s?.fmt]; if (z) out.z = z; }
        else if (typeof val === 'boolean') { out.t = 'b'; out.v = val; }
        else { out.t = 's'; out.v = val == null ? '' : String(val); }
        ws[addr] = out;
      }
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

  const fb = fileBar('sheets', {
    getName: () => name, setName: (n) => (name = n),
    serialize: () => JSON.parse(JSON.stringify(book)),
    deserialize: (d) => { book = d; cur = 0; hidden.clear(); buildHF(); renderGrid(); select(0, 0); },
    newDoc: () => { book = { sheets: [newSheet('Sheet1')], charts: [] }; cur = 0; hidden.clear(); buildHF(); renderGrid(); select(0, 0); },
  });

  const color = h('input', { type: 'color', class: 'tb', value: '#c00000', title: 'Text color', oninput: (e) => setStyle('color', e.target.value) });
  const fill = h('input', { type: 'color', class: 'tb', value: '#fff2cc', title: 'Fill color', oninput: (e) => setStyle('bg', e.target.value) });
  const ribbon = h('div', { class: 'ribbon' },
    group('File', btn('📥 Import', importFile, 'Import .xlsx / .xls / .ods / .csv'), btn('⬇ .xlsx', exportXlsx, 'Export Excel'), btn('⬇ .ods', exportOds), btn('⬇ CSV', exportCsv, 'Export current sheet as CSV'), btn('🖨', () => print(), 'Print')),
    group('Edit', btn('↶', undo, 'Undo'), btn('↷', redo, 'Redo'), btn('✂ Clear', clearRange, 'Clear contents')),
    group('Font', btn('B', () => toggleStyle('b'), 'Bold'), btn('I', () => toggleStyle('i'), 'Italic'), btn('U', () => toggleStyle('u'), 'Underline'), selectBox([['', 'Size'], '10', '12', '14', '16', '20', '24'], (v) => setStyle('fs', v)), color, fill, btn('⌫', () => forRange((s) => Object.keys(s).forEach((k) => delete s[k])), 'Clear formatting')),
    group('Align', btn('⟸', () => setStyle('al', 'left')), btn('≡', () => setStyle('al', 'center')), btn('⟹', () => setStyle('al', 'right'))),
    group('Number', selectBox([['', 'General'], ['num', '1,234.00'], ['pkr', 'Rs (PKR)'], ['usd', '$ (USD)'], ['pct', 'Percent %'], ['date', 'Date']], (v) => setStyle('fmt', v), 'Number format')),
    group('Cells', btn('+Row', insertRow, 'Insert row above'), btn('−Row', deleteRow, 'Delete row(s)'), btn('+Col', insertCol, 'Insert column left'), btn('−Col', deleteCol, 'Delete column(s)')),
    group('Formulas', btn('Σ AutoSum', autoSum), btn('ƒx Function', insertFn)),
    group('Data', btn('A→Z', () => sort(false), 'Sort ascending by active column'), btn('Z→A', () => sort(true), 'Sort descending'), btn('⏷ Filter', filter, 'Filter by active column'), btn('Clear filter', clearFilter)),
    group('Insert', btn('📊 Chart', addChart, 'Chart from selected range')),
  );
  view.append(fb.bar, ribbon, fbar, h('div', { class: 'workspace', style: 'flex-direction:column' }, wrap), tabs, status);
  buildHF(); renderGrid(); select(0, 0); wrap.focus();
  if (params.get('id')) await fb.openId(params.get('id'));

  // expose minimal API for tests/macros
  window.__rrrSheets = { setRaw: (ref, v) => { const p = parseRef(ref); setRaw(p.r, p.c, v); }, value: (ref) => { const p = parseRef(ref); return fmtVal(getVal(p.r, p.c)); }, select: (ref) => { const p = parseRef(ref); select(p.r, p.c); }, selectRange: (a, b, at) => { const p = parseRef(a), q = parseRef(b), z = at ? parseRef(at) : p; sel = { r1: p.r, c1: p.c, r2: q.r, c2: q.c }; act = { r: z.r, c: z.c }; paintSel(); }, book: () => book };
  return () => { removeEventListener('mouseup', mu); fb.bar._cleanup(); charts.forEach((c) => c.chart.destroy()); hf?.destroy(); delete window.__rrrSheets; };
}
