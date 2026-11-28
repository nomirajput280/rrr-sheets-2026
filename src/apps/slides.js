import { createEditor, renderPage, exportPdf, pageToCanvas } from './canvas-editor.js';
import { h, btn, sel, group, toast, download, uidLocal } from './ce-util.js';

const W = 960, H = 540;
const THEMES = {
  Classic: { bg: '#ffffff', text: '#1f2937', title: '#1e3a8a', accent: '#2b5fb8', font: 'Arial' },
  Ocean: { bg: 'linear-gradient(135deg,#0f172a,#1e3a8a 60%,#0e7490)', text: '#e0f2fe', title: '#ffffff', accent: '#22d3ee', font: 'Trebuchet MS' },
  Sunset: { bg: 'linear-gradient(135deg,#fff7ed,#fde68a)', text: '#431407', title: '#c2410c', accent: '#f97316', font: 'Georgia' },
  Emerald: { bg: 'linear-gradient(135deg,#064e3b,#047857)', text: '#d1fae5', title: '#ffffff', accent: '#fbbf24', font: 'Verdana' },
  Midnight: { bg: '#111827', text: '#d1d5db', title: '#f9fafb', accent: '#a78bfa', font: 'Arial' },
  Pakistan: { bg: 'linear-gradient(90deg,#ffffff 0 22%,#01411c 22% 100%)', text: '#ecfdf5', title: '#ffffff', accent: '#ffffff', font: 'Georgia' },
};
const id = uidLocal;
function layout(kind, th) {
  const t = (html, o) => ({ id: id(), type: 'text', html, color: th.text, font: th.font, fontSize: 28, ...o });
  const L = th === THEMES.Pakistan ? 230 : 70;
  if (kind === 'title') return [t('<b>Presentation title</b>', { x: L, y: 170, w: W - L - 70, h: 110, fontSize: 54, color: th.title, bold: true }), t('Subtitle · RRR Tech Limited', { x: L, y: 290, w: W - L - 70, h: 50, fontSize: 26 }), { id: id(), type: 'shape', shape: 'rect', fill: th.accent, x: L, y: 155, w: 120, h: 6 }];
  if (kind === 'content') return [t('<b>Slide title</b>', { x: L, y: 40, w: W - L - 70, h: 70, fontSize: 40, color: th.title, bold: true }), t('<ul><li>First point</li><li>Second point</li><li>Third point</li></ul>', { x: L, y: 130, w: W - L - 70, h: 340, fontSize: 26 })];
  if (kind === 'two') return [t('<b>Comparison</b>', { x: L, y: 40, w: W - L - 70, h: 70, fontSize: 40, color: th.title, bold: true }), t('<b>Option A</b><ul><li>Point</li><li>Point</li></ul>', { x: L, y: 130, w: (W - L - 100) / 2, h: 330, fontSize: 24 }), t('<b>Option B</b><ul><li>Point</li><li>Point</li></ul>', { x: L + (W - L - 100) / 2 + 30, y: 130, w: (W - L - 100) / 2, h: 330, fontSize: 24 })];
  if (kind === 'section') return [t('<b>Section heading</b>', { x: L, y: 210, w: W - L - 70, h: 100, fontSize: 48, color: th.title, bold: true, align: 'center' })];
  return [];
}
function defaultDoc() {
  const th = THEMES.Ocean;
  return { w: W, h: H, theme: { ...th, name: 'Ocean' }, bg: th.bg, pages: [{ bg: th.bg, els: layout('title', th).map((e) => (e.type === 'text' && e.fontSize === 54 ? { ...e, html: '<b>RRR Slides</b>' } : e.fontSize === 26 && e.type === 'text' ? { ...e, html: 'Free presentations by RRR Tech Limited' } : e)) }, { bg: th.bg, els: layout('content', th) }] };
}

function htmlToRuns(html, base) {
  const div = document.createElement('div'); div.innerHTML = html;
  const runs = [];
  const walk = (n, st) => {
    if (n.nodeType === 3) { if (n.textContent) runs.push({ text: n.textContent, options: { ...st } }); return; }
    if (n.nodeType !== 1) return;
    const s = { ...st }; const tg = n.tagName;
    if (tg === 'B' || tg === 'STRONG') s.bold = true; if (tg === 'I' || tg === 'EM') s.italic = true; if (tg === 'U') s.underline = { style: 'sng' };
    if (tg === 'BR') { runs.push({ text: '', options: { breakLine: true } }); return; }
    if (tg === 'LI') s.bullet = true;
    n.childNodes.forEach((c) => walk(c, s));
    if (['DIV', 'P', 'LI', 'H1', 'H2', 'H3'].includes(tg) && runs.length) runs[runs.length - 1].options.breakLine = true;
  };
  div.childNodes.forEach((c) => walk(c, {}));
  if (runs.length) delete runs[runs.length - 1].options.breakLine;
  return runs.length ? runs : [{ text: '' }];
}
const hex = (c) => { if (!c) return undefined; const m = c.match(/#([0-9a-f]{6}|[0-9a-f]{3})/i); if (!m) return undefined; return m[1].length === 3 ? m[1].split('').map((x) => x + x).join('') : m[1]; };
const PPT_SHAPE = { rect: 'rect', round: 'roundRect', ellipse: 'ellipse', triangle: 'triangle', diamond: 'diamond', star: 'star5', arrow: 'rightArrow', line: 'line' };

async function exportPptx(doc, name) {
  const PptxGenJS = (await import('pptxgenjs')).default;
  const pptx = new PptxGenJS(); pptx.layout = 'LAYOUT_16x9'; pptx.company = 'RRR Tech Limited'; pptx.title = name;
  const k = 10 / doc.w; // inches per px
  for (const p of doc.pages) {
    const s = pptx.addSlide();
    const bg = p.bg || doc.bg || '#ffffff';
    if (bg.startsWith('data:')) s.background = { data: bg };
    else if (bg.includes('gradient')) { const c = await pageBgImage(doc, p); s.background = { data: c }; }
    else s.background = { color: hex(bg) || 'FFFFFF' };
    for (const e of p.els) {
      const box = { x: e.x * k, y: e.y * k, w: e.w * k, h: e.h * k, rotate: e.rot || 0 };
      if (e.type === 'text') s.addText(htmlToRuns(e.html || '', e), { ...box, fontSize: Math.round((e.fontSize || 24) * 0.75), color: hex(e.color) || '111111', fontFace: e.font && e.font !== 'inherit' ? e.font : 'Arial', bold: !!e.bold, italic: !!e.italic, underline: e.underline ? { style: 'sng' } : undefined, align: e.align || 'left', valign: 'top', fill: hex(e.fill) ? { color: hex(e.fill) } : undefined, margin: 3, rtlMode: e.dir === 'rtl' });
      else if (e.type === 'shape') s.addShape(PPT_SHAPE[e.shape] || 'rect', { ...box, fill: e.shape === 'line' ? undefined : { color: hex(e.fill) || '2B5FB8' }, line: e.shape === 'line' ? { color: hex(e.stroke) || '111111', width: e.strokeW || 2 } : e.stroke && e.stroke !== 'none' ? { color: hex(e.stroke), width: e.strokeW || 1 } : undefined, ...(e.shape === 'line' ? { y: (e.y + e.h / 2) * k, h: 0 } : {}) });
      else if (e.type === 'image') s.addImage({ data: e.src, ...box, sizing: e.fit === 'cover' ? { type: 'cover', w: box.w, h: box.h } : undefined });
    }
  }
  download(name + '.pptx', await pptx.write({ outputType: 'blob' }));
}
async function pageBgImage(doc, p) { const c = await pageToCanvas(doc, { bg: p.bg, els: [] }, 1); return c.toDataURL('image/png'); }

function present(doc, start = 0) {
  let i = start;
  const box = h('div', { class: 'present', tabindex: '0' });
  const nav = h('div', { class: 'pnav' });
  const show = () => {
    box.querySelector('.ce-stage')?.remove();
    const sc = Math.min(innerWidth / doc.w, innerHeight / doc.h);
    const st = renderPage(doc, doc.pages[i], sc, false);
    st.style.position = 'absolute'; st.style.left = (innerWidth - doc.w * sc) / 2 + 'px'; st.style.top = (innerHeight - doc.h * sc) / 2 + 'px';
    box.prepend(st); nav.textContent = `${i + 1} / ${doc.pages.length}  ·  ←/→ to navigate, Esc to exit`;
  };
  const close = () => { document.removeEventListener('keydown', key); removeEventListener('resize', show); box.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const key = (e) => { if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); if (i < doc.pages.length - 1) { i++; show(); } else close(); } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); if (i > 0) { i--; show(); } } else if (e.key === 'Escape') close(); else if (e.key === 'Home') { i = 0; show(); } };
  box.addEventListener('click', (e) => { if (e.target === nav) return; if (i < doc.pages.length - 1) { i++; show(); } else close(); });
  box.append(nav); document.body.append(box); box.requestFullscreen?.().catch(() => {});
  document.addEventListener('keydown', key); addEventListener('resize', show);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && box.isConnected) close(); }, { once: false });
  show();
}

export async function mount(view, params) {
  const ed = createEditor(view, params, {
    app: 'slides', unit: 'Slide', defaultDoc,
    newPage: (doc) => ({ bg: doc.theme?.bg || doc.bg, els: layout('content', doc.theme || THEMES.Classic) }),
    ribbonStart: (ctx) => [group('File', btn('▶ Present', () => present(ctx.doc, ctx.cur), 'Slideshow from current slide (F5)'), btn('⬇ .pptx', async () => { toast('Creating .pptx…'); await exportPptx(ctx.doc, ctx.name || 'presentation'); }, 'Export PowerPoint'), btn('⬇ PDF', async () => { toast('Creating PDF…'); await exportPdf(ctx.doc, ctx.name || 'presentation'); }), btn('⬇ PNG', async () => { const c = await pageToCanvas(ctx.doc, ctx.P(), 2); c.toBlob((b) => download(`${ctx.name || 'slide'}-${ctx.cur + 1}.png`, b)); }, 'Current slide as image'))],
    ribbonEnd: (ctx) => [
      group('Layout', sel([['', 'New slide…'], ['title', 'Title slide'], ['content', 'Title + content'], ['two', 'Two columns'], ['section', 'Section header'], ['blank', 'Blank']], (v) => { if (!v) return; ctx.snapshot(); const th = ctx.doc.theme || THEMES.Classic; ctx.doc.pages.splice(ctx.cur + 1, 0, { bg: th.bg, els: layout(v, th) }); ctx.cur = ctx.cur + 1; ctx.renderAll(); })),
      group('Design', sel([['', 'Theme…'], ...Object.keys(THEMES).map((k) => [k, k])], (v) => {
        if (!v) return; ctx.snapshot(); const th = THEMES[v]; const d = ctx.doc; d.theme = { ...th, name: v }; d.bg = th.bg;
        d.pages.forEach((p) => { p.bg = th.bg; p.els.forEach((e) => { if (e.type === 'text') { e.color = e.fontSize >= 36 ? th.title : th.text; e.font = th.font; } if (e.type === 'shape') e.fill = th.accent; }); });
        ctx.renderAll(); toast('Theme: ' + v);
      })),
    ],
  });
  const f5 = (e) => { if (e.key === 'F5') { e.preventDefault(); present(ed.doc, 0); } };
  document.addEventListener('keydown', f5);
  return () => { ed.cleanup(); document.removeEventListener('keydown', f5); };
}
