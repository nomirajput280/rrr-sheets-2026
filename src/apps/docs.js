import { h, btn, sel, group, fileBar, download, pickFile, toast, modal, prompt, readDataURL } from '../core/ui.js';

const FONTS = ['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Verdana', 'Tahoma', 'Courier New', 'Trebuchet MS', 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq'];
const SIZES = [['1', '8'], ['2', '10'], ['3', '12'], ['4', '14'], ['5', '18'], ['6', '24'], ['7', '36']];
const WELCOME = `<h1>Welcome to RRR Word</h1><p>Start typing your document here. Use the toolbar above for <b>bold</b>, <i>italic</i>, <u>underline</u>, headings, lists, tables and images.</p><p>Save with <b>Ctrl+S</b> (stored on this device), export to <b>.docx</b> for Microsoft Word / LibreOffice, or <b>Print / PDF</b>.</p>`;

export async function mount(view, params) {
  let name = 'Untitled';
  let layout = { size: 'a4', landscape: false, header: '', footer: '', pageNumbers: false };
  let track = false;
  const paper = h('div', { class: 'paper a4', contenteditable: 'true', spellcheck: 'true', html: WELCOME, 'aria-label': 'Document' });
  const hdr = h('div', { class: 'hf hd', contenteditable: 'true', 'data-ph': 'Header: double-click to add', title: 'Header' });
  const ftr = h('div', { class: 'hf ft', contenteditable: 'true', 'data-ph': 'Footer', title: 'Footer' });
  const pnum = h('div', { class: 'hf pn', contenteditable: 'false' });
  const sheet = h('div', { class: 'docsheet' }, hdr, paper, ftr, pnum);
  hdr.addEventListener('input', () => (layout.header = hdr.innerText.trim())); ftr.addEventListener('input', () => (layout.footer = ftr.innerText.trim()));
  const applyLayout = () => { paper.className = 'paper ' + layout.size + (layout.landscape ? ' landscape' : ''); sheet.className = 'docsheet ' + layout.size + (layout.landscape ? ' landscape' : ''); hdr.innerText = layout.header || ''; ftr.innerText = layout.footer || ''; updatePages(); setPrintCss(); };
  const pageHeightPx = () => { const mm = layout.size === 'letter' ? (layout.landscape ? 215.9 : 279.4) : (layout.landscape ? 210 : 297); return mm * 96 / 25.4; };
  const updatePages = () => { const n = layout.size === 'web' ? 1 : Math.max(1, Math.ceil(paper.scrollHeight / pageHeightPx())); pnum.textContent = layout.pageNumbers ? `Page 1 of ${n}` : ''; sheet.dataset.pages = n; return n; };
  const printCss = h('style'); document.head.append(printCss);
  const setPrintCss = () => { const t = (s) => JSON.stringify(s || ''); printCss.textContent = `@page{${layout.header ? `@top-center{content:${t(layout.header)};font:9pt Calibri,Arial;color:#666}` : ''}${layout.footer || layout.pageNumbers ? `@bottom-center{content:${t(layout.footer)}${layout.footer && layout.pageNumbers ? ' "   ·   "' : ''}${layout.pageNumbers ? ' "Page " counter(page) " of " counter(pages)' : ''};font:9pt Calibri,Arial;color:#666}` : ''}}`; };
  let lastRange = null;
  const onSelChange = () => { const s = getSelection(); if (s.rangeCount && paper.contains(s.anchorNode)) lastRange = s.getRangeAt(0).cloneRange(); };
  document.addEventListener('selectionchange', onSelChange);
  const exec = (cmd, val = null) => {
    const s = getSelection();
    if (document.activeElement !== paper || !s.rangeCount || !paper.contains(s.anchorNode)) { paper.focus(); if (lastRange) { s.removeAllRanges(); s.addRange(lastRange); } }
    document.execCommand(cmd, false, val); updateState();
  };
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}

  const fb = fileBar('docs', {
    getName: () => name, setName: (n) => (name = n),
    serialize: () => ({ html: paper.innerHTML, layout }),
    deserialize: (d) => { paper.innerHTML = d.html || ''; layout = { header: '', footer: '', pageNumbers: false, ...(d.layout || layout) }; applyLayout(); countWords(); renderComments(); },
    get shortcuts() { return SHORTCUTS; }, print: () => print(),
    newDoc: () => { paper.innerHTML = '<p><br></p>'; layout = { size: 'a4', landscape: false, header: '', footer: '', pageNumbers: false }; applyLayout(); countWords(); renderComments(); },
  });

  const stateBtns = {};
  const sb = (cmd, label, title, style) => { const b = btn(label, () => exec(cmd), title); if (style) b.style.cssText = style; stateBtns[cmd] = b; return b; };
  const fontSel = sel(FONTS, (v) => exec('fontName', v), 'Font');
  const sizeSel = sel(SIZES, (v) => exec('fontSize', v), 'Font size'); sizeSel.value = '3';
  const blockSel = sel([['p', 'Normal'], ['h1', 'Heading 1'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['blockquote', 'Quote'], ['pre', 'Code']], (v) => exec('formatBlock', '<' + v + '>'), 'Style');
  const color = h('input', { type: 'color', class: 'tb', value: '#c00000', title: 'Text color', oninput: (e) => exec('foreColor', e.target.value) });
  const hl = h('input', { type: 'color', class: 'tb', value: '#ffff00', title: 'Highlight', oninput: (e) => exec('hiliteColor', e.target.value) });

  const insertTable = async () => {
    const r = h('input', { type: 'number', value: 3, min: 1, max: 50, style: 'width:70px' }), c = h('input', { type: 'number', value: 3, min: 1, max: 20, style: 'width:70px' });
    const hdr = h('input', { type: 'checkbox', checked: true });
    const ok = await modal('Insert table', h('div', { class: 'row' }, 'Rows', r, 'Columns', c, h('label', {}, hdr, ' Header row')), [{ label: 'Insert', primary: true }]);
    if (!ok) return;
    let html = '<table>';
    for (let i = 0; i < +r.value; i++) { html += '<tr>'; for (let j = 0; j < +c.value; j++) html += i === 0 && hdr.checked ? '<td style="background-color:#dbe7ff"><b>Header</b></td>' : '<td><br></td>'; html += '</tr>'; }
    exec('insertHTML', html + '</table><p><br></p>');
  };
  const tableOp = (op) => {
    const s = getSelection(); const td = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest('td,th');
    if (!td || !paper.contains(td)) return toast('Place the cursor inside a table cell');
    const tr = td.parentElement, tbl = tr.closest('table'), idx = td.cellIndex;
    if (op === 'row') { const n = tr.cloneNode(true); [...n.cells].forEach((c) => (c.innerHTML = '<br>')); tr.after(n); }
    if (op === 'col') [...tbl.rows].forEach((row) => { const c = row.insertCell(Math.min(idx + 1, row.cells.length)); c.innerHTML = '<br>'; });
    if (op === 'delrow') { tr.remove(); if (!tbl.rows.length) tbl.remove(); }
    if (op === 'delcol') { [...tbl.rows].forEach((row) => row.cells[idx] && row.deleteCell(idx)); if (!tbl.rows[0]?.cells.length) tbl.remove(); }
  };
  const insertImage = async () => {
    const f = await pickFile('image/*', 'dataURL'); if (!f) return;
    exec('insertHTML', `<img src="${f.data}" alt="${f.name.replace(/"/g, '')}" style="max-width:100%">`);
  };
  const insertLink = async () => { const u = await prompt('Link URL', 'https://'); if (u) exec('createLink', u); };
  const findReplace = async (replaceMode = true) => {
    const f = h('input', { placeholder: 'Find' }), r = h('input', { placeholder: 'Replace with' });
    const sel0 = getSelection().toString(); if (sel0 && sel0.length < 80) f.value = sel0;
    const ok = await modal(replaceMode ? 'Find & replace' : 'Find', h('div', { class: 'row' }, f, replaceMode ? r : ''), [...(replaceMode ? [{ label: 'Replace all', primary: true, value: () => 'rep' }] : []), { label: 'Find next', primary: !replaceMode, value: () => 'find' }]);
    if (!ok || !f.value) return;
    if (ok === 'find') { paper.focus(); const found = window.find ? window.find(f.value, false, false, true) : false; if (!found) toast('Not found'); return; }
    let n = 0; const walker = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT);
    const re = new RegExp(f.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    while (walker.nextNode()) { const t = walker.currentNode; const v = t.textContent.replace(re, () => (n++, r.value)); if (v !== t.textContent) t.textContent = v; }
    toast(`${n} replaced`); countWords();
  };
  const importDocx = async () => {
    const f = await pickFile('.docx,.html,.htm,.txt'); if (!f) return;
    try {
      if (/\.docx$/i.test(f.name)) {
        const mammoth = (await import('mammoth/mammoth.browser.js')).default || (await import('mammoth/mammoth.browser.js'));
        const res = await mammoth.convertToHtml({ arrayBuffer: f.data }, { convertImage: mammoth.images.imgElement((img) => img.read('base64').then((b) => ({ src: `data:${img.contentType};base64,${b}` }))) });
        paper.innerHTML = res.value || '<p><br></p>';
      } else {
        const txt = new TextDecoder().decode(f.data);
        paper.innerHTML = /\.txt$/i.test(f.name) ? txt.split('\n').map((l) => `<p>${l.replace(/</g, '&lt;') || '<br>'}</p>`).join('') : (new DOMParser().parseFromString(txt, 'text/html').body.innerHTML);
      }
      name = f.name.replace(/\.\w+$/, ''); fb.nameInput.value = name; countWords(); toast('Imported ' + f.name);
    } catch (e) { console.error(e); toast('Import failed: ' + e.message); }
  };
  const exportDocx = async () => {
    toast('Creating .docx…');
    const { htmlToDocx } = await import('./docx-export.js');
    const clean = paper.cloneNode(true); clean.querySelectorAll('del.tc').forEach((d) => d.remove()); clean.querySelectorAll('ins.tc,span.cmt').forEach((e) => e.replaceWith(...e.childNodes));
    const blob = await htmlToDocx(clean, { pageSize: layout.size === 'web' ? 'a4' : layout.size, landscape: layout.landscape, title: name, header: layout.header, footer: layout.footer, pageNumbers: layout.pageNumbers });
    download((name || 'document') + '.docx', blob);
  };
  const exportPdf = async () => {
    toast('Creating PDF…');
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
    const canvas = await html2canvas(paper, { scale: 2, backgroundColor: '#ffffff', logging: false });
    const pdf = new jsPDF({ orientation: layout.landscape ? 'l' : 'p', unit: 'pt', format: layout.size });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
    const pageHpx = canvas.width * ph / pw;
    const total = Math.ceil((canvas.height - 4) / pageHpx);
    for (let y = 0, i = 0; canvas.height - y > 4; y += pageHpx, i++) {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = Math.min(pageHpx, canvas.height - y);
      c.getContext('2d').drawImage(canvas, 0, -y);
      if (i) pdf.addPage();
      pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, c.height * pw / c.width);
      pdf.setFontSize(9); pdf.setTextColor(110);
      if (layout.header) pdf.text(layout.header, pw / 2, 24, { align: 'center' });
      const ft = [layout.footer, layout.pageNumbers ? `Page ${i + 1} of ${total}` : ''].filter(Boolean).join('   ·   ');
      if (ft) pdf.text(ft, pw / 2, ph - 18, { align: 'center' });
    }
    download((name || 'document') + '.pdf', pdf.output('blob'));
  };


  // ---------- v2: styles gallery, TOC, header/footer, comments, track changes, word count ----------
  const STYLES = [['p', 'Normal', ''], ['h1', 'Heading 1', 'font-size:17px;font-weight:700;color:#1f3b73'], ['h2', 'Heading 2', 'font-size:15px;font-weight:700;color:#2b5fb8'], ['h3', 'Heading 3', 'font-size:13.5px;font-weight:700;color:#2b5fb8'], ['title', 'Title', 'font-size:19px;font-weight:300'], ['subtitle', 'Subtitle', 'font-size:13px;color:#667085;font-style:italic'], ['blockquote', 'Quote', 'font-style:italic;border-left:3px solid #2b5fb8;padding-left:6px'], ['pre', 'Code', 'font-family:monospace;font-size:12px']];
  const applyStyle = (tag) => {
    if (tag === 'title' || tag === 'subtitle') { exec('formatBlock', tag === 'title' ? '<h1>' : '<p>'); const b = getSelection().anchorNode; const el = (b?.nodeType === 1 ? b : b?.parentElement)?.closest('h1,p'); if (el && paper.contains(el)) { el.className = 'st-' + tag; } return; }
    exec('formatBlock', '<' + tag + '>'); const b = getSelection().anchorNode; const el = (b?.nodeType === 1 ? b : b?.parentElement)?.closest('h1,h2,h3,p,blockquote,pre'); if (el) el.removeAttribute('class');
  };
  const gallery = h('div', { class: 'stylegal' }, ...STYLES.map(([tag, label, css]) => h('button', { class: 'stylecard', type: 'button', title: label, onmousedown: (e) => e.preventDefault(), onclick: () => applyStyle(tag) }, h('span', { style: css }, label))));
  const slug = (s, i) => 'h-' + i + '-' + s.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').slice(0, 40);
  const insertToc = () => {
    const hs = [...paper.querySelectorAll('h1,h2,h3')].filter((x) => !x.closest('.toc'));
    if (!hs.length) return toast('Add some headings first (Heading 1, 2, 3)');
    hs.forEach((x, i) => (x.id = slug(x.textContent, i)));
    const toc = `<div class="toc" contenteditable="false"><div class="toc-t">Contents</div>${hs.map((x) => `<a class="toc-${x.tagName.toLowerCase()}" href="#${x.id}">${x.textContent.replace(/</g, '&lt;')}</a>`).join('')}</div>`;
    const old = paper.querySelector('.toc'); if (old) { old.outerHTML = toc; toast('Table of contents updated'); } else exec('insertHTML', toc + '<p><br></p>');
  };
  paper.addEventListener('click', (e) => { const a = e.target.closest('.toc a'); if (a) { e.preventDefault(); paper.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' }); } });
  const headerFooter = async () => {
    const hi = h('input', { value: layout.header, style: 'width:100%', placeholder: 'e.g. RRR Tech Limited · Confidential' }), fi = h('input', { value: layout.footer, style: 'width:100%', placeholder: 'e.g. www.example.com' });
    const pn = h('input', { type: 'checkbox', checked: layout.pageNumbers });
    const ok = await modal('Header, footer & page numbers', h('div', { style: 'display:grid;gap:8px;min-width:min(440px,86vw)' }, h('label', { class: 'field' }, 'Header', hi), h('label', { class: 'field' }, 'Footer', fi), h('label', {}, pn, ' Show page numbers (Page 1 of N)'), h('small', { class: 'muted' }, 'Shown on every page in Print, PDF and .docx.')), [{ label: 'Apply', primary: true }]);
    if (!ok) return; layout.header = hi.value; layout.footer = fi.value; layout.pageNumbers = pn.checked; applyLayout();
  };
  // comments
  const cpanel = h('aside', { class: 'cpanel', hidden: true });
  function renderComments() {
    const list = [...paper.querySelectorAll('span.cmt')]; cpanel.innerHTML = ''; cpanel.hidden = !list.length;
    cpanel.append(h('div', { class: 'cp-h' }, `💬 Comments (${list.length})`));
    list.forEach((sp) => cpanel.append(h('div', { class: 'cp-i', onmouseenter: () => sp.classList.add('hot'), onmouseleave: () => sp.classList.remove('hot'), onclick: () => sp.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, h('q', {}, sp.textContent.slice(0, 60)), h('p', {}, sp.dataset.c), h('small', { class: 'muted' }, (sp.dataset.a || 'You') + ' · ' + (sp.dataset.t || '')), h('button', { class: 'tb', onclick: (e) => { e.stopPropagation(); sp.replaceWith(...sp.childNodes); renderComments(); } }, '✓ Resolve'))));
  }
  const addComment = async () => {
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed || !paper.contains(s.anchorNode)) return toast('Select some text to comment on');
    const range = s.getRangeAt(0).cloneRange(); const txt = await prompt('Comment', ''); if (!txt) return;
    const sp = document.createElement('span'); sp.className = 'cmt'; sp.dataset.c = txt; sp.dataset.a = 'You'; sp.dataset.t = new Date().toLocaleString(); sp.title = txt;
    try { range.surroundContents(sp); } catch { sp.append(range.extractContents()); range.insertNode(sp); }
    renderComments();
  };
  // track changes
  const trackBtn = btn('✎ Track changes', () => { track = !track; trackBtn.classList.toggle('on', track); toast(track ? 'Track changes ON: insertions and deletions are marked' : 'Track changes OFF'); }, 'Track changes (Ctrl+Shift+E)');
  const mark = (tag) => { const el = document.createElement(tag); el.className = 'tc'; el.dataset.t = new Date().toLocaleString(); el.title = (tag === 'ins' ? 'Inserted' : 'Deleted') + ' · ' + el.dataset.t; return el; };
  paper.addEventListener('beforeinput', (e) => {
    if (!track) return; const s = getSelection(); if (!s.rangeCount) return; const r = s.getRangeAt(0);
    if (e.inputType === 'insertText' || e.inputType === 'insertReplacementText') {
      e.preventDefault(); const data = e.data ?? e.dataTransfer?.getData('text/plain') ?? '';
      if (!r.collapsed) { const d = mark('del'); d.append(r.extractContents()); r.insertNode(d); r.setStartAfter(d); r.collapse(true); }
      const node = r.startContainer; const insP = (node.nodeType === 3 ? node.parentElement : node)?.closest('ins.tc');
      if (insP && node.nodeType === 3) { node.insertData(r.startOffset, data); r.setStart(node, r.startOffset + data.length); }
      else { const ins = mark('ins'); ins.textContent = data; r.insertNode(ins); r.setStart(ins.firstChild, data.length); }
      r.collapse(true); s.removeAllRanges(); s.addRange(r); countWords();
    } else if (e.inputType === 'deleteContentBackward' || e.inputType === 'deleteContentForward') {
      e.preventDefault();
      if (r.collapsed) { s.modify('extend', e.inputType === 'deleteContentBackward' ? 'backward' : 'forward', 'character'); }
      const rr = s.getRangeAt(0); if (rr.collapsed) return;
      const inIns = (rr.startContainer.nodeType === 3 ? rr.startContainer.parentElement : rr.startContainer)?.closest('ins.tc');
      if (inIns) { rr.deleteContents(); } else { const d = mark('del'); d.append(rr.extractContents()); rr.insertNode(d); const back = e.inputType === 'deleteContentBackward'; rr.setStartBefore(d); rr.setEndBefore(d); if (!back) { rr.setStartAfter(d); rr.setEndAfter(d); } s.removeAllRanges(); s.addRange(rr); }
    }
  });
  const acceptAll = (accept) => { paper.querySelectorAll(accept ? 'del.tc' : 'ins.tc').forEach((x) => x.remove()); paper.querySelectorAll(accept ? 'ins.tc' : 'del.tc').forEach((x) => x.replaceWith(...x.childNodes)); toast(accept ? 'All changes accepted' : 'All changes rejected'); countWords(); };
  const wordCount = () => { const t = paper.innerText.trim(); const words = t ? t.split(/\s+/).length : 0; modal('Word count', h('table', { class: 'data' }, ...[['Pages', updatePages()], ['Words', words], ['Characters (with spaces)', t.length], ['Characters (no spaces)', t.replace(/\s/g, '').length], ['Paragraphs', paper.querySelectorAll('p,h1,h2,h3,li,blockquote').length], ['Reading time', Math.max(1, Math.round(words / 200)) + ' min']].map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', { style: 'text-align:right;font-weight:600' }, String(b))))), []); };
  const spellBtn = btn('abc✓ Spelling', () => { const on = paper.spellcheck = !paper.spellcheck; spellBtn.classList.toggle('on', on); paper.blur(); paper.focus(); toast('Spell check ' + (on ? 'on (browser dictionary)' : 'off')); }, 'Spell check'); spellBtn.classList.add('on');
  const findBar = async (replace) => findReplace(replace);
  const SHORTCUTS = [['Ctrl+B / Ctrl+I / Ctrl+U', 'Bold / Italic / Underline'], ['Ctrl+E / Ctrl+L / Ctrl+R / Ctrl+J', 'Center / Left / Right / Justify'], ['Ctrl+Alt+1 / 2 / 3', 'Heading 1 / 2 / 3'], ['Ctrl+Alt+0', 'Normal text'], ['Ctrl+Shift+L', 'Bulleted list'], ['Ctrl+Shift+7', 'Numbered list'], ['Ctrl+] / Ctrl+[', 'Bigger / smaller font'], ['Ctrl+K', 'Insert link'], ['Ctrl+Enter', 'Page break'], ['Ctrl+F / Ctrl+H', 'Find / Replace'], ['Ctrl+Alt+M', 'New comment'], ['Ctrl+Shift+E', 'Track changes on/off'], ['Ctrl+Shift+G', 'Word count'], ['Ctrl+= / Ctrl+Shift+=', 'Subscript / Superscript'], ['Ctrl+Shift+X', 'Strikethrough'], ['Tab / Shift+Tab (in list)', 'Indent / outdent'], ['Ctrl+A', 'Select all']];
  paper.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey; if (!ctrl) { if (e.key === 'Tab' && getSelection().anchorNode?.parentElement?.closest('li')) { e.preventDefault(); exec(e.shiftKey ? 'outdent' : 'indent'); } return; }
    const k = e.key.toLowerCase(); const go = (fn) => { e.preventDefault(); fn(); };
    if (e.altKey && ['1', '2', '3'].includes(k)) go(() => applyStyle('h' + k)); else if (e.altKey && k === '0') go(() => applyStyle('p')); else if (e.altKey && k === 'm') go(addComment);
    else if (e.shiftKey && k === 'l') go(() => exec('insertUnorderedList')); else if (e.shiftKey && (k === '7' || k === '&')) go(() => exec('insertOrderedList'));
    else if (e.shiftKey && k === 'e') go(() => trackBtn.click()); else if (e.shiftKey && k === 'g') go(wordCount); else if (e.shiftKey && k === 'x') go(() => exec('strikeThrough'));
    else if (e.shiftKey && (k === '+' || k === '=')) go(() => exec('superscript')); else if (!e.shiftKey && k === '=') go(() => exec('subscript'));
    else if (k === 'e') go(() => exec('justifyCenter')); else if (k === 'l') go(() => exec('justifyLeft')); else if (k === 'r') go(() => exec('justifyRight')); else if (k === 'j') go(() => exec('justifyFull'));
    else if (k === 'k') go(insertLink); else if (k === 'enter') go(() => exec('insertHTML', '<hr class="pagebreak"><p><br></p>'));
    else if (k === 'f') go(() => findReplace(false)); else if (k === 'h') go(() => findReplace(true));
    else if (k === ']' || k === '[') go(() => { const v = Math.max(1, Math.min(7, (+sizeSel.value || 3) + (k === ']' ? 1 : -1))); sizeSel.value = String(v); exec('fontSize', String(v)); });
  });

  const ribbon = h('div', { class: 'ribbon' },
    group('File', btn('📥 Import', importDocx, 'Import .docx / .html / .txt'), btn('⬇ .docx', exportDocx, 'Export Word .docx'), btn('⬇ PDF', exportPdf, 'Download PDF'), btn('🖨 Print', () => print(), 'Print or Save as PDF'), btn('⬇ HTML', () => download(name + '.html', `<!doctype html><meta charset="utf-8"><title>${name}</title><body style="font-family:Calibri,Arial;max-width:800px;margin:auto">${paper.innerHTML}</body>`, 'text/html'))),
    group('Edit', btn('↶', () => exec('undo'), 'Undo (Ctrl+Z)'), btn('↷', () => exec('redo'), 'Redo (Ctrl+Y)'), btn('🔍 Replace', findReplace), btn('⌫ Clear format', () => exec('removeFormat'))),
    group('Styles', gallery),
    group('Font', blockSel, fontSel, sizeSel, sb('bold', 'B', 'Bold (Ctrl+B)', 'font-weight:800'), sb('italic', 'I', 'Italic (Ctrl+I)', 'font-style:italic;font-family:serif'), sb('underline', 'U', 'Underline (Ctrl+U)', 'text-decoration:underline'), sb('strikeThrough', 'S', 'Strikethrough', 'text-decoration:line-through'), sb('superscript', 'x²', 'Superscript'), sb('subscript', 'x₂', 'Subscript'), color, hl),
    group('Paragraph', sb('insertUnorderedList', '• List', 'Bullets'), sb('insertOrderedList', '1. List', 'Numbering'), btn('⇤', () => exec('outdent'), 'Decrease indent'), btn('⇥', () => exec('indent'), 'Increase indent'), sb('justifyLeft', '⟸', 'Align left'), sb('justifyCenter', '≡', 'Center'), sb('justifyRight', '⟹', 'Align right'), sb('justifyFull', '☰', 'Justify'), btn('RTL', () => { const b = getSelection().anchorNode?.parentElement?.closest('p,h1,h2,h3,li,div'); if (b && paper.contains(b)) b.dir = b.dir === 'rtl' ? 'ltr' : 'rtl'; }, 'Right-to-left paragraph (Urdu)')),
    group('Insert', btn('▦ Table', insertTable), btn('+Row', () => tableOp('row'), 'Add row below'), btn('+Col', () => tableOp('col'), 'Add column right'), btn('−Row', () => tableOp('delrow'), 'Delete row'), btn('−Col', () => tableOp('delcol'), 'Delete column'), btn('🖼 Image', insertImage), btn('🔗 Link', insertLink), btn('― Line', () => exec('insertHorizontalRule')), btn('⤓ Page break', () => exec('insertHTML', '<hr class="pagebreak"><p><br></p>'), 'Page break (Ctrl+Enter)'), btn('☰ Contents', insertToc, 'Insert / update table of contents'), btn('▭ Header & footer', headerFooter, 'Header, footer and page numbers')),
    group('Review', btn('💬 Comment', addComment, 'New comment (Ctrl+Alt+M)'), trackBtn, btn('✔ Accept all', () => acceptAll(true), 'Accept all changes'), btn('✖ Reject all', () => acceptAll(false), 'Reject all changes'), spellBtn, btn('Σ Word count', wordCount, 'Word count (Ctrl+Shift+G)')),
    group('Layout', sel([['a4', 'A4'], ['letter', 'Letter'], ['web', 'Web view']], (v) => { layout.size = v; applyLayout(); }, 'Page size'), btn('⟲ Orientation', () => { layout.landscape = !layout.landscape; applyLayout(); }, 'Portrait / Landscape')),
  );
  const status = h('div', { class: 'statusbar' }, h('span', { id: 'wc' }, ''), h('span', {}, 'RRR Word · offline'));
  const countWords = () => { const t = paper.innerText.trim(); const n = updatePages(); status.firstChild.textContent = `Page count: ${n} · ${t ? t.split(/\s+/).length : 0} words · ${t.length} characters${track ? ' · Track changes ON' : ''}`; };
  const updateState = () => { for (const [cmd, b] of Object.entries(stateBtns)) { try { b.classList.toggle('on', document.queryCommandState(cmd)); } catch {} } };
  let editTimer = null;
  const scheduleAutoSave = () => { clearTimeout(editTimer); editTimer = setTimeout(() => fb.save(true).catch(() => {}), 1200); };
  paper.addEventListener('input', () => { countWords(); scheduleAutoSave(); });
  hdr.addEventListener('input', scheduleAutoSave); ftr.addEventListener('input', scheduleAutoSave);
  paper.addEventListener('keyup', updateState); paper.addEventListener('mouseup', updateState);
  paper.addEventListener('paste', async (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); const url = await readDataURL(item.getAsFile()); exec('insertHTML', `<img src="${url}" style="max-width:100%">`); }
  });

  view.append(fb.bar, ribbon, h('div', { class: 'docs-scroll' }, sheet, cpanel), status);
  applyLayout(); countWords(); renderComments();
  if (params.get('id')) await fb.openId(params.get('id'));
  // autosave every 30s if file already saved
  const timer = setInterval(() => { if (fb.id) fb.save(true); }, 30000);
  return () => { clearInterval(timer); if (editTimer) { clearTimeout(editTimer); fb.save(true).catch(() => {}); } fb.bar._cleanup(); document.removeEventListener('selectionchange', onSelChange); printCss.remove(); };
}
