// Shared page/slide canvas editor used by RRR Slides and RRR Publisher.
import { h, btn, sel, group, fileBar, pickFile, toast, uidLocal, download } from './ce-util.js';

export const SHAPES = {
  rect: () => '<rect x="0" y="0" width="100" height="100" vector-effect="non-scaling-stroke"/>',
  round: () => '<rect x="0" y="0" width="100" height="100" rx="14" ry="14" vector-effect="non-scaling-stroke"/>',
  ellipse: () => '<ellipse cx="50" cy="50" rx="50" ry="50" vector-effect="non-scaling-stroke"/>',
  triangle: () => '<polygon points="50,0 100,100 0,100" vector-effect="non-scaling-stroke"/>',
  diamond: () => '<polygon points="50,0 100,50 50,100 0,50" vector-effect="non-scaling-stroke"/>',
  star: () => '<polygon points="50,0 61,35 98,35 68,57 79,91 50,70 21,91 32,57 2,35 39,35" vector-effect="non-scaling-stroke"/>',
  arrow: () => '<polygon points="0,30 65,30 65,0 100,50 65,100 65,70 0,70" vector-effect="non-scaling-stroke"/>',
  line: () => '<line x1="0" y1="50" x2="100" y2="50" vector-effect="non-scaling-stroke"/>',
};

export function renderEl(el, interactive) {
  const d = h('div', { class: 'ce-el ' + el.type, 'data-id': el.id });
  const st = d.style;
  st.left = el.x + 'px'; st.top = el.y + 'px'; st.width = el.w + 'px'; st.height = el.h + 'px';
  if (el.rot) st.transform = `rotate(${el.rot}deg)`;
  if (el.opacity != null && el.opacity !== 1) st.opacity = el.opacity;
  if (el.type === 'text') {
    d.innerHTML = el.html || '';
    Object.assign(st, { fontSize: (el.fontSize || 24) + 'px', color: el.color || '#111', fontFamily: el.font || 'inherit', fontWeight: el.bold ? '700' : '400', fontStyle: el.italic ? 'italic' : 'normal', textAlign: el.align || 'left', background: el.fill || 'transparent', lineHeight: 1.25, borderRadius: (el.radius || 0) + 'px' });
    if (el.underline) st.textDecoration = 'underline';
    if (el.dir) d.dir = el.dir;
  } else if (el.type === 'shape') {
    d.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="${el.fill || '#2b5fb8'}" stroke="${el.stroke || 'none'}" stroke-width="${el.strokeW || 2}">${(SHAPES[el.shape] || SHAPES.rect)()}</svg>`;
    if (el.shape === 'line') d.querySelector('svg').setAttribute('stroke', el.stroke || el.fill || '#111');
  } else if (el.type === 'image') {
    d.append(h('img', { src: el.src, alt: '', draggable: 'false', style: { objectFit: el.fit || 'contain', borderRadius: (el.radius || 0) + 'px' } }));
  }
  if (interactive) d.append(h('div', { class: 'handle' }));
  return d;
}
export function bgCss(bg) { if (!bg) return '#ffffff'; if (bg.startsWith('data:') || bg.startsWith('blob:')) return `center/cover no-repeat url("${bg}")`; return bg; }
export function renderPage(doc, page, scale = 1, interactive = false) {
  const stage = h('div', { class: 'ce-stage', style: { width: doc.w + 'px', height: doc.h + 'px', background: bgCss(page.bg || doc.bg), transform: `scale(${scale})` } });
  for (const el of page.els) stage.append(renderEl(el, interactive));
  return stage;
}

export async function pageToCanvas(doc, page, scale = 2) {
  const { default: html2canvas } = await import('html2canvas');
  const holder = h('div', { style: { position: 'fixed', left: '-10000px', top: '0' } });
  const stage = renderPage(doc, page, 1, false); stage.style.transform = 'none'; stage.style.boxShadow = 'none';
  holder.append(stage); document.body.append(holder);
  try { return await html2canvas(stage, { scale, backgroundColor: null, useCORS: true, logging: false }); } finally { holder.remove(); }
}
export async function exportPdf(doc, name) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: doc.w > doc.h ? 'l' : 'p', unit: 'px', format: [doc.w, doc.h], hotfixes: ['px_scaling'] });
  for (let i = 0; i < doc.pages.length; i++) {
    const c = await pageToCanvas(doc, doc.pages[i], 2);
    if (i) pdf.addPage([doc.w, doc.h], doc.w > doc.h ? 'l' : 'p');
    pdf.addImage(c.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, doc.w, doc.h);
  }
  download(name + '.pdf', pdf.output('blob'));
}

export function createEditor(view, params, cfg) {
  // cfg: { app, label, defaultDoc(), extraRibbon(ctx), onPresent }
  let name = 'Untitled';
  let doc = cfg.defaultDoc();
  let cur = 0; let selected = null; let scale = 1;
  const undoStack = [], redoStack = [];
  const snapshot = () => { undoStack.push(JSON.stringify(doc)); if (undoStack.length > 60) undoStack.shift(); redoStack.length = 0; };
  const undo = () => { if (!undoStack.length) return; redoStack.push(JSON.stringify(doc)); doc = JSON.parse(undoStack.pop()); selected = null; cur = Math.min(cur, doc.pages.length - 1); renderAll(); };
  const redo = () => { if (!redoStack.length) return; undoStack.push(JSON.stringify(doc)); doc = JSON.parse(redoStack.pop()); selected = null; renderAll(); };
  const P = () => doc.pages[cur];
  const findEl = (id) => P().els.find((e) => e.id === id);

  const thumbs = h('div', { class: 'ce-thumbs' });
  const stageWrap = h('div', { class: 'ce-stage-wrap' });
  const side = h('div', { class: 'sidepanel' });
  const status = h('div', { class: 'statusbar' });

  function fit() {
    const W = stageWrap.clientWidth - 56, H = stageWrap.clientHeight - 56;
    scale = Math.max(0.1, Math.min(W / doc.w, H / doc.h, cfg.maxScale || 1.6));
  }
  let stage;
  function renderStage() {
    stageWrap.innerHTML = '';
    fit();
    stage = renderPage(doc, P(), 1, true);
    const outer = h('div', { style: { width: doc.w * scale + 'px', height: doc.h * scale + 'px', flex: 'none', position: 'relative' } }, stage);
    stage.style.transform = `scale(${scale})`;
    stageWrap.append(outer);
    if (selected) stage.querySelector(`[data-id="${selected}"]`)?.classList.add('selected');
    bindStage();
    status.innerHTML = ''; status.append(h('span', {}, `${cfg.unit || 'Page'} ${cur + 1} of ${doc.pages.length}`), h('span', {}, `${doc.w}×${doc.h}px`), h('span', {}, `Zoom ${Math.round(scale * 100)}%`));
  }
  function renderThumbs() {
    thumbs.innerHTML = '';
    const tw = 150, ts = tw / doc.w;
    doc.pages.forEach((p, i) => {
      const t = h('div', { class: 'ce-thumb' + (i === cur ? ' on' : ''), style: { width: tw + 'px', height: doc.h * ts + 'px' }, onclick: () => { cur = i; selected = null; renderAll(); } }, h('span', { class: 'num' }, String(i + 1)), renderPage(doc, p, ts, false));
      thumbs.append(t);
    });
    thumbs.append(h('button', { onclick: addPage }, '+ ' + (cfg.unit || 'Page')));
  }
  function renderSide() {
    side.innerHTML = '';
    const el = selected && findEl(selected);
    const f = (label, input) => h('label', { class: 'field' }, label, input);
    const num = (prop, min, max, step = 1) => h('input', { type: 'number', value: el[prop] ?? '', min, max, step, onchange: (e) => upd(prop, +e.target.value) });
    const colr = (prop, def) => h('input', { type: 'color', value: (el[prop] && el[prop].startsWith('#') ? el[prop].slice(0, 7) : def), oninput: (e) => upd(prop, e.target.value, true), onchange: () => renderThumbs() });
    if (!el) {
      side.append(h('h4', {}, (cfg.unit || 'Page') + ' background'),
        f('Color', h('input', { type: 'color', value: (P().bg || '#ffffff').startsWith('#') ? (P().bg || '#ffffff').slice(0, 7) : '#ffffff', oninput: (e) => { P().bg = e.target.value; renderStage(); }, onchange: () => { snapshot(); renderThumbs(); } })),
        f('Gradient', sel([['', '—'], ['linear-gradient(135deg,#1e3a8a,#0ea5a4)', 'Ocean'], ['linear-gradient(135deg,#f97316,#db2777)', 'Sunset'], ['linear-gradient(135deg,#111827,#374151)', 'Charcoal'], ['linear-gradient(135deg,#fef3c7,#fde68a)', 'Cream'], ['linear-gradient(135deg,#065f46,#10b981)', 'Emerald'], ['linear-gradient(180deg,#ffffff,#e0e7ff)', 'Soft blue']], (v) => { if (!v) return; snapshot(); P().bg = v; renderAll(); })),
        h('button', { onclick: async () => { const f2 = await pickFile('image/*', 'dataURL'); if (f2) { snapshot(); P().bg = f2.data; renderAll(); } } }, '🖼 Background image'), ' ',
        h('button', { onclick: () => { snapshot(); doc.pages.forEach((p) => (p.bg = P().bg)); renderAll(); toast('Applied to all'); } }, 'Apply to all'),
        h('p', { class: 'muted' }, 'Tip: click an element to edit it. Double-click text to type. Drag to move, corner handle to resize. Delete key removes.'));
      return;
    }
    side.append(h('h4', {}, el.type === 'text' ? 'Text box' : el.type === 'shape' ? 'Shape' : 'Image'));
    side.append(h('div', { class: 'row' }, f('X', num('x')), f('Y', num('y'))), h('div', { class: 'row' }, f('W', num('w', 4)), f('H', num('h', 4))), h('div', { class: 'row' }, f('Rotate°', num('rot', -360, 360)), f('Opacity', num('opacity', 0, 1, 0.1))));
    if (el.type === 'text') {
      side.append(
        f('Font', sel(['inherit', 'Arial', 'Georgia', 'Times New Roman', 'Verdana', 'Trebuchet MS', 'Courier New', 'Impact', 'Noto Nastaliq Urdu'].map((x) => [x, x === 'inherit' ? 'Theme font' : x]), (v) => upd('font', v))),
        h('div', { class: 'row' }, f('Size', num('fontSize', 6, 300)), f('Color', colr('color', '#111111')), f('Fill', colr('fill', '#ffffff'))),
        h('div', { class: 'row' }, ...[['bold', 'B'], ['italic', 'I'], ['underline', 'U']].map(([p, l]) => h('button', { class: 'tb' + (el[p] ? ' on' : ''), onclick: () => { upd(p, !el[p]); renderSide(); } }, l)),
          ...[['left', '⟸'], ['center', '≡'], ['right', '⟹']].map(([a, l]) => h('button', { class: 'tb' + (el.align === a ? ' on' : ''), onclick: () => { upd('align', a); renderSide(); } }, l)),
          h('button', { class: 'tb', title: 'Right-to-left (Urdu)', onclick: () => upd('dir', el.dir === 'rtl' ? 'ltr' : 'rtl') }, 'RTL')),
        h('button', { onclick: () => upd('fill', '') }, 'No fill'));
    }
    if (el.type === 'shape') side.append(h('div', { class: 'row' }, f('Fill', colr('fill', '#2b5fb8')), f('Border', colr('stroke', '#000000')), f('Border px', num('strokeW', 0, 40))), f('Shape', (() => { const s = sel(Object.keys(SHAPES), (v) => upd('shape', v)); s.value = el.shape; return s; })()));
    if (el.type === 'image') side.append(f('Fit', (() => { const s = sel(['contain', 'cover', 'fill'], (v) => upd('fit', v)); s.value = el.fit || 'contain'; return s; })()), f('Corner radius', num('radius', 0, 500)));
    side.append(h('div', { class: 'row', style: 'margin-top:8px' }, btn('⬆ Front', () => order(1)), btn('⬇ Back', () => order(-1)), btn('⧉ Duplicate', duplicate), btn('🗑 Delete', removeSel, '', 'danger')));
  }
  function upd(prop, v, live) { const el = findEl(selected); if (!el) return; if (!live) snapshot(); el[prop] = v; renderStage(); if (!live) renderThumbs(); }
  const renderAll = () => { renderStage(); renderThumbs(); renderSide(); cfg.onRender?.(ctx); };

  function bindStage() {
    stage.addEventListener('mousedown', (e) => {
      const d = e.target.closest('.ce-el');
      if (!d) { if (selected) { selected = null; renderStage(); renderSide(); } return; }
      const id = d.dataset.id; const el = findEl(id);
      if (d.isContentEditable) return;
      if (selected !== id) { selected = id; stage.querySelectorAll('.selected').forEach((x) => x.classList.remove('selected')); d.classList.add('selected'); renderSide(); }
      const resize = e.target.classList.contains('handle');
      const x0 = e.clientX, y0 = e.clientY, ox = el.x, oy = el.y, ow = el.w, oh = el.h; let moved = false;
      const mv = (ev) => {
        const dx = (ev.clientX - x0) / scale, dy = (ev.clientY - y0) / scale;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 2) return;
        if (!moved) { snapshot(); moved = true; }
        if (resize) { el.w = Math.max(8, Math.round(ow + dx)); el.h = Math.max(8, Math.round(oh + (ev.shiftKey && el.type === 'image' ? dx * oh / ow : dy))); d.style.width = el.w + 'px'; d.style.height = el.h + 'px'; }
        else { el.x = Math.round(ox + dx); el.y = Math.round(oy + dy); if (!ev.altKey) { const sn = 8; if (Math.abs(el.x + el.w / 2 - doc.w / 2) < sn) el.x = Math.round(doc.w / 2 - el.w / 2); if (Math.abs(el.y + el.h / 2 - doc.h / 2) < sn) el.y = Math.round(doc.h / 2 - el.h / 2); } d.style.left = el.x + 'px'; d.style.top = el.y + 'px'; }
      };
      const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); if (moved) { renderThumbs(); renderSide(); } };
      addEventListener('mousemove', mv); addEventListener('mouseup', up);
      e.preventDefault();
    });
    // touch: basic drag support
    stage.addEventListener('touchstart', (e) => {
      const d = e.target.closest('.ce-el'); if (!d || d.isContentEditable) return;
      const el = findEl(d.dataset.id); selected = el.id; d.classList.add('selected'); renderSide();
      const t0 = e.touches[0], x0 = t0.clientX, y0 = t0.clientY, ox = el.x, oy = el.y; snapshot();
      const mv = (ev) => { const t = ev.touches[0]; el.x = Math.round(ox + (t.clientX - x0) / scale); el.y = Math.round(oy + (t.clientY - y0) / scale); d.style.left = el.x + 'px'; d.style.top = el.y + 'px'; ev.preventDefault(); };
      const end = () => { d.removeEventListener('touchmove', mv); d.removeEventListener('touchend', end); renderThumbs(); };
      d.addEventListener('touchmove', mv, { passive: false }); d.addEventListener('touchend', end);
    }, { passive: true });
    stage.addEventListener('dblclick', (e) => {
      const d = e.target.closest('.ce-el.text'); if (!d) return;
      const el = findEl(d.dataset.id); snapshot();
      d.querySelector('.handle')?.remove();
      d.contentEditable = 'true'; d.focus();
      document.getSelection().selectAllChildren(d);
      d.addEventListener('blur', () => { el.html = d.innerHTML; d.contentEditable = 'false'; renderStage(); renderThumbs(); }, { once: true });
    });
  }

  const center = (w, hh) => ({ x: Math.round(doc.w / 2 - w / 2), y: Math.round(doc.h / 2 - hh / 2), w, h: hh });
  function addEl(el) { snapshot(); el.id = uidLocal(); P().els.push(el); selected = el.id; renderAll(); return el; }
  const addText = (html = 'Double-click to edit text', o = {}) => addEl({ type: 'text', html, fontSize: Math.round(doc.w / 30), color: doc.theme?.text || '#111', font: doc.theme?.font, ...center(Math.round(doc.w * 0.5), Math.round(doc.h * 0.12)), ...o });
  const addShape = (shape) => addEl({ type: 'shape', shape, fill: doc.theme?.accent || '#2b5fb8', stroke: shape === 'line' ? '#111' : 'none', strokeW: shape === 'line' ? 3 : 2, ...center(Math.round(doc.w * 0.2), shape === 'line' ? 20 : Math.round(doc.w * 0.2)) });
  const addImage = async () => {
    const f = await pickFile('image/*', 'dataURL'); if (!f) return;
    const img = new Image(); img.src = f.data; await img.decode().catch(() => {});
    const maxW = doc.w * 0.6, maxH = doc.h * 0.6; let w = img.naturalWidth || 300, hh = img.naturalHeight || 200; const k = Math.min(1, maxW / w, maxH / hh); w = Math.round(w * k); hh = Math.round(hh * k);
    addEl({ type: 'image', src: f.data, ...center(w, hh) });
  };
  function removeSel() { if (!selected) return; snapshot(); P().els = P().els.filter((e) => e.id !== selected); selected = null; renderAll(); }
  function duplicate() { const el = findEl(selected); if (!el) return; const c = JSON.parse(JSON.stringify(el)); c.x += 16; c.y += 16; addEl(c); }
  function order(d) { const els = P().els, i = els.findIndex((e) => e.id === selected); if (i < 0) return; snapshot(); const [el] = els.splice(i, 1); d > 0 ? els.push(el) : els.unshift(el); renderAll(); }
  function addPage() { snapshot(); doc.pages.splice(cur + 1, 0, cfg.newPage ? cfg.newPage(doc) : { bg: P().bg, els: [] }); cur++; selected = null; renderAll(); }
  function dupPage() { snapshot(); const c = JSON.parse(JSON.stringify(P())); c.els.forEach((e) => (e.id = uidLocal())); doc.pages.splice(cur + 1, 0, c); cur++; renderAll(); }
  function delPage() { if (doc.pages.length === 1) return toast('At least one page is needed'); snapshot(); doc.pages.splice(cur, 1); cur = Math.max(0, cur - 1); selected = null; renderAll(); }
  function movePage(d) { const j = cur + d; if (j < 0 || j >= doc.pages.length) return; snapshot(); [doc.pages[cur], doc.pages[j]] = [doc.pages[j], doc.pages[cur]]; cur = j; renderAll(); }

  let clip = null;
  const onKey = (e) => {
    if (document.activeElement?.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected) { e.preventDefault(); removeSel(); }
    else if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if (ctrl && e.key.toLowerCase() === 'd' && selected) { e.preventDefault(); duplicate(); }
    else if (ctrl && e.key.toLowerCase() === 'd' && !selected) { e.preventDefault(); dupPage(); }
    else if (ctrl && e.key.toLowerCase() === 'm') { e.preventDefault(); addPage(); }
    else if (ctrl && e.key.toLowerCase() === 'c' && selected) { clip = JSON.parse(JSON.stringify(findEl(selected))); }
    else if (ctrl && e.key.toLowerCase() === 'x' && selected) { clip = JSON.parse(JSON.stringify(findEl(selected))); removeSel(); }
    else if (ctrl && e.key.toLowerCase() === 'v' && clip) { e.preventDefault(); const c = JSON.parse(JSON.stringify(clip)); c.x += 16; c.y += 16; clip = JSON.parse(JSON.stringify(c)); addEl(c); }
    else if (e.key === 'PageDown' && cur < doc.pages.length - 1) { e.preventDefault(); cur++; selected = null; renderAll(); }
    else if (e.key === 'PageUp' && cur > 0) { e.preventDefault(); cur--; selected = null; renderAll(); }
    else if (e.key === 'Escape' && selected) { selected = null; renderAll(); }
    else if (selected && e.key.startsWith('Arrow')) { e.preventDefault(); const el = findEl(selected); const s = e.shiftKey ? 10 : 1; snapshot(); if (e.key === 'ArrowLeft') el.x -= s; if (e.key === 'ArrowRight') el.x += s; if (e.key === 'ArrowUp') el.y -= s; if (e.key === 'ArrowDown') el.y += s; renderStage(); }
  };
  document.addEventListener('keydown', onKey);
  const ro = new ResizeObserver(() => renderStage()); ro.observe(stageWrap);

  const fb = fileBar(cfg.app, {
    getName: () => name, setName: (n) => (name = n),
    serialize: () => JSON.parse(JSON.stringify(doc)),
    deserialize: (d) => { doc = d; cur = 0; selected = null; undoStack.length = 0; renderAll(); },
    newDoc: () => { doc = cfg.defaultDoc(); cur = 0; selected = null; renderAll(); },
    shortcuts: [['Ctrl+M', 'New ' + (cfg.unit || 'page').toLowerCase()], ['Ctrl+D', 'Duplicate element (or ' + (cfg.unit || 'page').toLowerCase() + ' if nothing selected)'], ['Ctrl+C / Ctrl+X / Ctrl+V', 'Copy / cut / paste element'], ['Delete', 'Delete element'], ['Arrow keys / Shift+Arrow', 'Nudge element 1px / 10px'], ['PageUp / PageDown', 'Previous / next ' + (cfg.unit || 'page').toLowerCase()], ['Esc', 'Deselect'], ...(cfg.shortcuts || [])],
  });
  const ctx = {
    get doc() { return doc; }, set doc(d) { doc = d; cur = 0; selected = null; renderAll(); }, get cur() { return cur; }, set cur(v) { cur = v; },
    get name() { return name; }, setName: (n) => { name = n; fb.nameInput.value = n; }, snapshot, renderAll, addText, addShape, addImage, addEl, P, addPage, dupPage, get selected() { return selected; }, findEl,
  };
  const shapeSel = sel([['', '◆ Shape…'], ...Object.keys(SHAPES).map((k) => [k, k])], (v) => { if (v) addShape(v); shapeSel.value = ''; });
  const ribbon = h('div', { class: 'ribbon' },
    ...(cfg.ribbonStart ? cfg.ribbonStart(ctx) : []),
    group('Edit', btn('↶', undo, 'Undo'), btn('↷', redo, 'Redo')),
    group(cfg.unit || 'Page', btn('+ New', addPage), btn('⧉ Duplicate', dupPage), btn('🗑', delPage, 'Delete'), btn('▲', () => movePage(-1), 'Move up'), btn('▼', () => movePage(1), 'Move down')),
    group('Insert', btn('T Text', () => addText()), btn('H Title', () => addText('<b>Title</b>', { fontSize: Math.round(doc.w / 16), bold: true })), shapeSel, btn('🖼 Image', addImage)),
    ...(cfg.ribbonEnd ? cfg.ribbonEnd(ctx) : []),
  );
  const centerCol = cfg.belowStage ? h('div', { class: 'ce-center' }, stageWrap, cfg.belowStage) : stageWrap;
  view.append(fb.bar, ribbon, h('div', { class: 'ce-wrap' }, thumbs, centerCol, side), status);
  renderAll();
  if (params.get('id')) fb.openId(params.get('id'));
  ctx.cleanup = () => { document.removeEventListener('keydown', onKey); ro.disconnect(); fb.bar._cleanup(); };
  window.__rrrCanvas = ctx;
  return ctx;
}
