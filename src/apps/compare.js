import { diffLines, diffWordsWithSpace } from 'diff';
import * as XLSX from 'xlsx';
import { h, btn, group, download, pickFile, toast, escapeHtml } from '../core/ui.js';

const REPORT_CSS = `body{font-family:system-ui,Arial;margin:20px;color:#111}table{border-collapse:collapse;font-size:13px}td,th{border:1px solid #ccc;padding:3px 7px}th{background:#f1f3f8}.add,.c-add{background:#dcfce7}.del,.c-del{background:#fee2e2}.c-chg{background:#fef9c3}.c-chg small{display:block;color:#a16207;text-decoration:line-through}.l{white-space:pre-wrap;font-family:Consolas,monospace;font-size:12px;display:grid;grid-template-columns:44px 44px 1fr}.ln{color:#888}`;

export async function mount(view) {
  let mode = 'text';
  const out = h('div', {});
  // ---- text
  const A = h('textarea', { placeholder: 'Original text (or load a file)', spellcheck: 'false' }, 'RRR Office 2026\nWord, Excel, PowerPoint\nMade in Pakistan\nVersion 1.0');
  const B = h('textarea', { placeholder: 'Changed text (or load a file)', spellcheck: 'false' }, 'RRR Office 2026\nWord, Excel, PowerPoint, Publisher\nMade in Pakistan\nVersion 1.1');
  const ignWS = h('input', { type: 'checkbox' }), ignCase = h('input', { type: 'checkbox' });
  const loadInto = async (ta) => { const f = await pickFile('.txt,.csv,.json,.md,.html,.css,.js,.xml,.log,.sql,.py,*', 'text'); if (f) { ta.value = f.data; ta.dataset.name = f.name; } };
  let lastReport = '';
  function compareText() {
    let a = A.value, b = B.value;
    const parts = diffLines(a, b, { ignoreWhitespace: ignWS.checked, ignoreCase: ignCase.checked });
    let la = 1, lb = 1, add = 0, del = 0; const rows = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; const lines = p.value.replace(/\n$/, '').split('\n');
      const next = parts[i + 1];
      if (p.removed && next?.added && lines.length === 1 && next.value.replace(/\n$/, '').split('\n').length === 1) {
        // inline word diff for single-line change
        const wd = diffWordsWithSpace(lines[0], next.value.replace(/\n$/, ''));
        rows.push(`<div class="l del"><span class="ln">${la++}</span><span class="ln"></span><span>- ${wd.filter((w) => !w.added).map((w) => (w.removed ? `<b style="background:#fca5a5">${escapeHtml(w.value)}</b>` : escapeHtml(w.value))).join('')}</span></div>`);
        rows.push(`<div class="l add"><span class="ln"></span><span class="ln">${lb++}</span><span>+ ${wd.filter((w) => !w.removed).map((w) => (w.added ? `<b style="background:#86efac">${escapeHtml(w.value)}</b>` : escapeHtml(w.value))).join('')}</span></div>`);
        add++; del++; i++; continue;
      }
      for (const l of lines) {
        if (p.added) { rows.push(`<div class="l add"><span class="ln"></span><span class="ln">${lb++}</span><span>+ ${escapeHtml(l)}</span></div>`); add++; }
        else if (p.removed) { rows.push(`<div class="l del"><span class="ln">${la++}</span><span class="ln"></span><span>- ${escapeHtml(l)}</span></div>`); del++; }
        else rows.push(`<div class="l"><span class="ln">${la++}</span><span class="ln">${lb++}</span><span>  ${escapeHtml(l)}</span></div>`);
      }
    }
    const summary = `<div class="summary"><span class="pill">+${add} added</span><span class="pill">−${del} removed</span><span class="pill">${add + del ? 'Files differ' : 'Identical ✔'}</span></div>`;
    out.innerHTML = summary + `<div class="diff">${rows.join('')}</div>`;
    lastReport = `<h1>Text comparison report</h1><p>${escapeHtml(A.dataset.name || 'Original')} vs ${escapeHtml(B.dataset.name || 'Changed')} · ${new Date().toLocaleString()}</p>${summary}<div>${rows.join('')}</div>`;
  }
  const textUI = h('div', {}, h('div', { class: 'cmp-inputs' }, h('div', {}, h('div', { class: 'row' }, h('b', {}, 'A · Original'), btn('📂 Load file', () => loadInto(A))), A), h('div', {}, h('div', { class: 'row' }, h('b', {}, 'B · Changed'), btn('📂 Load file', () => loadInto(B))), B)),
    h('div', { class: 'row', style: 'margin:8px 0' }, h('button', { class: 'primary', onclick: compareText }, '⇄ Compare'), h('label', {}, ignWS, ' Ignore whitespace'), h('label', {}, ignCase, ' Ignore case')));

  // ---- sheets
  const S = { a: null, b: null };
  const info = { a: h('span', { class: 'muted' }, 'No file'), b: h('span', { class: 'muted' }, 'No file') };
  const keyCol = h('input', { type: 'number', min: 0, value: 0, style: 'width:70px', title: '0 = compare by row position' });
  const hasHeader = h('input', { type: 'checkbox', checked: true });
  async function loadSheet(side) {
    const f = await pickFile('.csv,.xlsx,.xls,.ods,.tsv'); if (!f) return;
    const wb = XLSX.read(f.data, { type: 'array' }); const ws = wb.Sheets[wb.SheetNames[0]];
    S[side] = { name: f.name, rows: XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }) };
    info[side].textContent = `${f.name} · ${S[side].rows.length} rows (sheet "${wb.SheetNames[0]}")`;
  }
  function loadDemo() {
    S.a = { name: 'stock-jan.csv', rows: [['Code', 'Item', 'Qty', 'Price'], ['P1', 'Pen', '100', '40'], ['P2', 'Notebook', '50', '150'], ['P3', 'Ruler', '30', '60'], ['P4', 'Eraser', '80', '20']] };
    S.b = { name: 'stock-feb.csv', rows: [['Code', 'Item', 'Qty', 'Price'], ['P1', 'Pen', '90', '40'], ['P2', 'Notebook', '50', '160'], ['P4', 'Eraser', '80', '20'], ['P5', 'Marker', '25', '120']] };
    info.a.textContent = 'stock-jan.csv (demo)'; info.b.textContent = 'stock-feb.csv (demo)'; keyCol.value = 1; compareSheets();
  }
  let diffRows = [];
  function compareSheets() {
    if (!S.a || !S.b) return toast('Load both files first');
    const hdr = hasHeader.checked; const k = +keyCol.value - 1;
    const A1 = S.a.rows.slice(hdr ? 1 : 0), B1 = S.b.rows.slice(hdr ? 1 : 0);
    const header = hdr ? (S.b.rows[0].length >= S.a.rows[0].length ? S.b.rows[0] : S.a.rows[0]) : null;
    const ncol = Math.max(...[...S.a.rows, ...S.b.rows].map((r) => r.length), 1);
    diffRows = []; // {status, a, b}
    if (k >= 0) {
      const mapB = new Map(B1.map((r) => [String(r[k]), r])); const seen = new Set();
      for (const r of A1) { const kk = String(r[k]); if (mapB.has(kk)) { diffRows.push({ a: r, b: mapB.get(kk) }); seen.add(kk); } else diffRows.push({ status: 'del', a: r }); }
      for (const r of B1) if (!seen.has(String(r[k]))) diffRows.push({ status: 'add', b: r });
    } else { const n = Math.max(A1.length, B1.length); for (let i = 0; i < n; i++) diffRows.push(!A1[i] ? { status: 'add', b: B1[i] } : !B1[i] ? { status: 'del', a: A1[i] } : { a: A1[i], b: B1[i] }); }
    let changed = 0, cellsChanged = 0;
    for (const d of diffRows) if (!d.status) { d.cells = []; for (let c = 0; c < ncol; c++) { const x = String(d.a[c] ?? ''), y = String(d.b[c] ?? ''); if (x !== y) d.cells.push(c); } d.status = d.cells.length ? 'chg' : 'same'; if (d.cells.length) { changed++; cellsChanged += d.cells.length; } }
    const cnt = (s) => diffRows.filter((d) => d.status === s).length;
    const onlyDiff = h('input', { type: 'checkbox' });
    const summary = `<div class="summary"><span class="pill">${cnt('same')} same rows</span><span class="pill" style="background:#fef9c3;color:#713f12">${changed} changed rows (${cellsChanged} cells)</span><span class="pill" style="background:#dcfce7;color:#14532d">${cnt('add')} added</span><span class="pill" style="background:#fee2e2;color:#7f1d1d">${cnt('del')} removed</span></div>`;
    const tableHtml = (only) => `<table class="data"><thead><tr><th>Status</th>${(header || Array.from({ length: ncol }, (_, i) => 'Col ' + (i + 1))).map((x) => `<th>${escapeHtml(x)}</th>`).join('')}</tr></thead><tbody>${diffRows.filter((d) => !only || d.status !== 'same').map((d) => {
      const lbl = { same: '', chg: '✎ changed', add: '+ added', del: '− removed' }[d.status];
      const row = d.b || d.a; const tds = [];
      for (let c = 0; c < ncol; c++) {
        if (d.status === 'chg' && d.cells.includes(c)) tds.push(`<td class="c-chg">${escapeHtml(d.b[c] ?? '')}<small>${escapeHtml(d.a[c] ?? '')}</small></td>`);
        else tds.push(`<td class="${d.status === 'add' ? 'c-add' : d.status === 'del' ? 'c-del' : ''}">${escapeHtml(row[c] ?? '')}</td>`);
      }
      return `<tr><td>${lbl}</td>${tds.join('')}</tr>`;
    }).join('')}</tbody></table>`;
    const tWrap = h('div', { style: 'overflow:auto;max-height:60vh', html: tableHtml(false) });
    onlyDiff.onchange = () => (tWrap.innerHTML = tableHtml(onlyDiff.checked));
    out.innerHTML = summary; out.append(h('label', {}, onlyDiff, ' Show only differences'), tWrap);
    lastReport = `<h1>Sheet comparison report</h1><p>${escapeHtml(S.a.name)} vs ${escapeHtml(S.b.name)} · ${k >= 0 ? 'matched by column ' + (k + 1) : 'matched by row position'} · ${new Date().toLocaleString()}</p>${summary}${tableHtml(true)}`;
  }
  const exportXlsx = () => {
    if (!diffRows.length) return toast('Run a sheet comparison first');
    const aoa = [['Status', 'Changed columns', ...Array.from({ length: Math.max(...diffRows.map((d) => (d.b || d.a).length)) }, (_, i) => 'Col ' + (i + 1))]];
    diffRows.forEach((d) => aoa.push([d.status, (d.cells || []).map((c) => c + 1).join(' '), ...(d.status === 'chg' ? d.b.map((v, c) => (d.cells.includes(c) ? `${d.a[c] ?? ''} → ${v}` : v)) : d.b || d.a)]));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'Diff'); download('comparison.xlsx', new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })]));
  };
  const sheetUI = h('div', { style: 'display:none' },
    h('div', { class: 'cmp-inputs' }, h('div', { class: 'card' }, h('b', {}, 'A · Original sheet'), h('div', { class: 'row' }, btn('📂 Load CSV/XLSX', () => loadSheet('a')), info.a)), h('div', { class: 'card' }, h('b', {}, 'B · Changed sheet'), h('div', { class: 'row' }, btn('📂 Load CSV/XLSX', () => loadSheet('b')), info.b))),
    h('div', { class: 'row', style: 'margin:8px 0' }, h('button', { class: 'primary', onclick: compareSheets }, '⇄ Compare sheets'), h('label', {}, 'Key column # ', keyCol), h('small', { class: 'muted' }, '(0 = by row position; e.g. 1 = match rows by first column ID)'), h('label', {}, hasHeader, ' First row is header'), btn('Try demo', loadDemo)));
  const ribbon = h('div', { class: 'ribbon' },
    group('Mode', btn('📝 Text files', () => { mode = 'text'; textUI.style.display = ''; sheetUI.style.display = 'none'; out.innerHTML = ''; }), btn('▦ CSV / Excel sheets', () => { mode = 'sheet'; textUI.style.display = 'none'; sheetUI.style.display = ''; out.innerHTML = ''; })),
    group('Report', btn('⬇ HTML report', () => (lastReport ? download('comparison-report.html', `<!doctype html><meta charset="utf-8"><title>RRR Data Compare report</title><style>${REPORT_CSS}</style><body>${lastReport}<p style="color:#888">Generated by RRR Data Compare · RRR Tech Limited</p></body>`, 'text/html') : toast('Run a comparison first'))), btn('⬇ Diff .xlsx', exportXlsx), btn('🖨 Print', () => print())));
  view.append(ribbon, h('div', { style: 'flex:1;overflow:auto;padding:14px 18px' }, textUI, sheetUI, out));
  compareText();
}
