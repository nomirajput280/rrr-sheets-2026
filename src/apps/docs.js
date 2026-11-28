import { h, btn, sel, group, fileBar, download, pickFile, toast, modal, prompt, readDataURL } from '../core/ui.js';

const FONTS = ['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Verdana', 'Tahoma', 'Courier New', 'Trebuchet MS', 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq'];
const SIZES = [['1', '8'], ['2', '10'], ['3', '12'], ['4', '14'], ['5', '18'], ['6', '24'], ['7', '36']];
const WELCOME = `<h1>Welcome to RRR Docs</h1><p>Start typing your document here. Use the toolbar above for <b>bold</b>, <i>italic</i>, <u>underline</u>, headings, lists, tables and images.</p><p>Save with <b>Ctrl+S</b> (stored on this device), export to <b>.docx</b> for Microsoft Word / LibreOffice, or <b>Print / PDF</b>.</p>`;

export async function mount(view, params) {
  let name = 'Untitled';
  let layout = { size: 'a4', landscape: false };
  const paper = h('div', { class: 'paper a4', contenteditable: 'true', spellcheck: 'true', html: WELCOME, 'aria-label': 'Document' });
  const applyLayout = () => { paper.className = 'paper ' + layout.size + (layout.landscape ? ' landscape' : ''); };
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
    deserialize: (d) => { paper.innerHTML = d.html || ''; layout = d.layout || layout; applyLayout(); countWords(); },
    newDoc: () => { paper.innerHTML = '<p><br></p>'; countWords(); },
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
  const findReplace = async () => {
    const f = h('input', { placeholder: 'Find' }), r = h('input', { placeholder: 'Replace with' });
    const ok = await modal('Find & replace', h('div', { class: 'row' }, f, r), [{ label: 'Replace all', primary: true }]);
    if (!ok || !f.value) return;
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
    const blob = await htmlToDocx(paper, { pageSize: layout.size, landscape: layout.landscape, title: name });
    download((name || 'document') + '.docx', blob);
  };
  const exportPdf = async () => {
    toast('Creating PDF…');
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
    const canvas = await html2canvas(paper, { scale: 2, backgroundColor: '#ffffff', logging: false });
    const pdf = new jsPDF({ orientation: layout.landscape ? 'l' : 'p', unit: 'pt', format: layout.size });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
    const pageHpx = canvas.width * ph / pw;
    for (let y = 0, i = 0; canvas.height - y > 4; y += pageHpx, i++) {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = Math.min(pageHpx, canvas.height - y);
      c.getContext('2d').drawImage(canvas, 0, -y);
      if (i) pdf.addPage();
      pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, c.height * pw / c.width);
    }
    download((name || 'document') + '.pdf', pdf.output('blob'));
  };

  const ribbon = h('div', { class: 'ribbon' },
    group('File', btn('📥 Import', importDocx, 'Import .docx / .html / .txt'), btn('⬇ .docx', exportDocx, 'Export Word .docx'), btn('⬇ PDF', exportPdf, 'Download PDF'), btn('🖨 Print', () => print(), 'Print or Save as PDF'), btn('⬇ HTML', () => download(name + '.html', `<!doctype html><meta charset="utf-8"><title>${name}</title><body style="font-family:Calibri,Arial;max-width:800px;margin:auto">${paper.innerHTML}</body>`, 'text/html'))),
    group('Edit', btn('↶', () => exec('undo'), 'Undo (Ctrl+Z)'), btn('↷', () => exec('redo'), 'Redo (Ctrl+Y)'), btn('🔍 Replace', findReplace), btn('⌫ Clear format', () => exec('removeFormat'))),
    group('Font', blockSel, fontSel, sizeSel, sb('bold', 'B', 'Bold (Ctrl+B)', 'font-weight:800'), sb('italic', 'I', 'Italic (Ctrl+I)', 'font-style:italic;font-family:serif'), sb('underline', 'U', 'Underline (Ctrl+U)', 'text-decoration:underline'), sb('strikeThrough', 'S', 'Strikethrough', 'text-decoration:line-through'), sb('superscript', 'x²', 'Superscript'), sb('subscript', 'x₂', 'Subscript'), color, hl),
    group('Paragraph', sb('insertUnorderedList', '• List', 'Bullets'), sb('insertOrderedList', '1. List', 'Numbering'), btn('⇤', () => exec('outdent'), 'Decrease indent'), btn('⇥', () => exec('indent'), 'Increase indent'), sb('justifyLeft', '⟸', 'Align left'), sb('justifyCenter', '≡', 'Center'), sb('justifyRight', '⟹', 'Align right'), sb('justifyFull', '☰', 'Justify'), btn('RTL', () => { const b = getSelection().anchorNode?.parentElement?.closest('p,h1,h2,h3,li,div'); if (b && paper.contains(b)) b.dir = b.dir === 'rtl' ? 'ltr' : 'rtl'; }, 'Right-to-left paragraph (Urdu)')),
    group('Insert', btn('▦ Table', insertTable), btn('+Row', () => tableOp('row'), 'Add row below'), btn('+Col', () => tableOp('col'), 'Add column right'), btn('−Row', () => tableOp('delrow'), 'Delete row'), btn('−Col', () => tableOp('delcol'), 'Delete column'), btn('🖼 Image', insertImage), btn('🔗 Link', insertLink), btn('― Line', () => exec('insertHorizontalRule')), btn('⤓ Page break', () => exec('insertHTML', '<hr class="pagebreak"><p><br></p>'))),
    group('Layout', sel([['a4', 'A4'], ['letter', 'Letter'], ['web', 'Web view']], (v) => { layout.size = v; applyLayout(); }, 'Page size'), btn('⟲ Orientation', () => { layout.landscape = !layout.landscape; applyLayout(); }, 'Portrait / Landscape')),
  );
  const status = h('div', { class: 'statusbar' }, h('span', { id: 'wc' }, ''), h('span', {}, 'RRR Docs · offline'));
  const countWords = () => { const t = paper.innerText.trim(); status.firstChild.textContent = `${t ? t.split(/\s+/).length : 0} words · ${t.length} characters`; };
  const updateState = () => { for (const [cmd, b] of Object.entries(stateBtns)) { try { b.classList.toggle('on', document.queryCommandState(cmd)); } catch {} } };
  paper.addEventListener('input', () => { countWords(); });
  paper.addEventListener('keyup', updateState); paper.addEventListener('mouseup', updateState);
  paper.addEventListener('paste', async (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); const url = await readDataURL(item.getAsFile()); exec('insertHTML', `<img src="${url}" style="max-width:100%">`); }
  });

  view.append(fb.bar, ribbon, h('div', { class: 'docs-scroll' }, paper), status);
  countWords();
  if (params.get('id')) await fb.openId(params.get('id'));
  // autosave every 30s if file already saved
  const timer = setInterval(() => { if (fb.id) fb.save(true); }, 30000);
  return () => { clearInterval(timer); fb.bar._cleanup(); document.removeEventListener('selectionchange', onSelChange); };
}
