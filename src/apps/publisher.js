import { createEditor, exportPdf, pageToCanvas } from './canvas-editor.js';
import { h, btn, sel, group, toast, download, modal, uidLocal } from './ce-util.js';

const SIZES = { 'A4 flyer (portrait)': [794, 1123], 'A4 landscape': [1123, 794], 'A3 poster': [1123, 1587], 'A5 leaflet': [559, 794], 'Business card (3.5×2in)': [336, 192], 'Invitation card (5×7in)': [480, 672], 'Certificate (A4 landscape)': [1123, 794], 'Social post 1080²': [1080, 1080], 'Banner 1500×500': [1500, 500] };
const id = uidLocal;
const T = (html, x, y, w, hh, o = {}) => ({ id: id(), type: 'text', html, x, y, w, h: hh, fontSize: 24, color: '#111', ...o });
const R = (shape, x, y, w, hh, fill, o = {}) => ({ id: id(), type: 'shape', shape, x, y, w, h: hh, fill, ...o });

const TEMPLATES = {
  'Sale flyer': () => ({ w: 794, h: 1123, pages: [{ bg: 'linear-gradient(160deg,#1e3a8a,#0e7490)', els: [
    R('ellipse', 470, -120, 460, 460, '#fbbf24', { opacity: 0.9 }), T('<b>BIG SALE</b>', 60, 120, 600, 140, { fontSize: 110, color: '#fff', bold: true, font: 'Impact' }),
    T('Up to <b>50% OFF</b> on all items', 60, 280, 640, 60, { fontSize: 38, color: '#fde68a' }), R('round', 60, 380, 674, 380, '#ffffff', { opacity: 0.12 }),
    T('<ul><li>Stationery & office supplies</li><li>Laptops & accessories</li><li>Free delivery in city</li></ul>', 90, 410, 620, 300, { fontSize: 30, color: '#fff' }),
    T('<b>Visit us:</b> Main Boulevard, Lahore<br>📞 0300-0000000', 60, 860, 674, 110, { fontSize: 28, color: '#fff' }), R('rect', 0, 1043, 794, 80, '#fbbf24'), T('<b>RRR Tech Limited</b>', 0, 1060, 794, 50, { fontSize: 28, color: '#1e3a8a', align: 'center', bold: true }) ] }] }),
  'Event poster': () => ({ w: 1123, h: 1587, pages: [{ bg: '#0f172a', els: [
    R('star', 760, 80, 280, 280, '#f43f5e', { opacity: 0.85 }), R('ellipse', -150, 1100, 600, 600, '#6366f1', { opacity: 0.6 }),
    T('TECH MEETUP', 90, 360, 940, 160, { fontSize: 130, color: '#fff', bold: true, font: 'Impact' }), T('2026', 90, 520, 600, 160, { fontSize: 150, color: '#f43f5e', bold: true, font: 'Impact' }),
    T('AI · Web · Startups · Networking', 90, 720, 940, 70, { fontSize: 46, color: '#cbd5e1' }), T('<b>Saturday, 12 December</b><br>4:00 PM · Expo Centre, Karachi', 90, 880, 940, 160, { fontSize: 50, color: '#fff' }),
    T('Free entry · Register at rrrtech.example', 90, 1400, 940, 70, { fontSize: 36, color: '#94a3b8', align: 'right' }) ] }] }),
  'Business card': () => ({ w: 336, h: 192, pages: [{ bg: '#ffffff', els: [
    R('rect', 0, 0, 110, 192, '#2b5fb8'), T('<b>RRR</b>', 0, 70, 110, 50, { fontSize: 30, color: '#fff', align: 'center', bold: true }),
    T('<b>Nouman Tariq</b>', 126, 28, 200, 30, { fontSize: 19, color: '#111' }), T('Founder & CEO', 126, 56, 200, 24, { fontSize: 12, color: '#2b5fb8' }),
    T('📞 +92 300 0000000<br>✉ hello@rrrtech.example<br>📍 Lahore, Pakistan', 126, 96, 205, 80, { fontSize: 11, color: '#333' }) ] },
  { bg: '#2b5fb8', els: [T('<b>RRR Tech Limited</b>', 0, 70, 336, 40, { fontSize: 24, color: '#fff', align: 'center' }), T('Technology for everyone', 0, 108, 336, 24, { fontSize: 12, color: '#dbeafe', align: 'center' })] }] }),
  'Invitation card': () => ({ w: 480, h: 672, pages: [{ bg: 'linear-gradient(180deg,#fff7ed,#fde68a)', els: [
    R('round', 24, 24, 432, 624, '#ffffff', { opacity: 0.55, stroke: '#b45309', strokeW: 2 }), T('You are invited', 40, 90, 400, 60, { fontSize: 40, color: '#b45309', align: 'center', font: 'Georgia', italic: true }),
    T('<b>Walima Reception</b>', 40, 190, 400, 60, { fontSize: 36, color: '#78350f', align: 'center', font: 'Georgia' }), T('Ali & Sara', 40, 270, 400, 60, { fontSize: 44, color: '#92400e', align: 'center', font: 'Georgia' }),
    T('Sunday, 20 December 2026<br>7:30 PM<br>Royal Marquee, Islamabad', 40, 380, 400, 130, { fontSize: 22, color: '#451a03', align: 'center' }), T('RSVP: 0300-0000000', 40, 560, 400, 40, { fontSize: 18, color: '#78350f', align: 'center' }) ] }] }),
  'Certificate': () => ({ w: 1123, h: 794, pages: [{ bg: '#fffdf5', els: [
    R('rect', 30, 30, 1063, 734, 'none', { stroke: '#b45309', strokeW: 6 }), R('rect', 50, 50, 1023, 694, 'none', { stroke: '#d97706', strokeW: 2 }),
    T('CERTIFICATE', 0, 110, 1123, 90, { fontSize: 72, color: '#78350f', align: 'center', font: 'Georgia', bold: true }), T('OF ACHIEVEMENT', 0, 200, 1123, 50, { fontSize: 30, color: '#b45309', align: 'center' }),
    T('This certificate is proudly presented to', 0, 300, 1123, 40, { fontSize: 24, color: '#444', align: 'center' }), T('<i>Student Name</i>', 0, 360, 1123, 90, { fontSize: 64, color: '#1e3a8a', align: 'center', font: 'Georgia' }),
    R('line', 312, 460, 500, 10, '#b45309', { stroke: '#b45309', strokeW: 2 }), T('for outstanding performance in the RRR Office Skills course, 2026.', 160, 490, 803, 50, { fontSize: 22, color: '#444', align: 'center' }),
    T('Date: ____________', 140, 640, 360, 40, { fontSize: 20 }), T('Signature: ____________', 620, 640, 380, 40, { fontSize: 20, align: 'right' }), R('star', 516, 600, 90, 90, '#d97706') ] }] }),
  'Social post': () => ({ w: 1080, h: 1080, pages: [{ bg: 'linear-gradient(135deg,#db2777,#7c3aed)', els: [
    T('NEW', 80, 120, 400, 120, { fontSize: 110, color: '#fff', bold: true, font: 'Impact' }), T('Free office suite for Pakistan 🇵🇰', 80, 300, 920, 220, { fontSize: 80, color: '#fff', bold: true }),
    T('Docs · Sheets · Slides · Publisher · Base', 80, 620, 920, 60, { fontSize: 38, color: '#fce7f3' }), R('round', 80, 820, 460, 110, '#ffffff'), T('<b>Download now</b>', 80, 845, 460, 70, { fontSize: 44, color: '#7c3aed', align: 'center' }) ] }] }),
  'Blank A4': () => ({ w: 794, h: 1123, pages: [{ bg: '#ffffff', els: [] }] }),
};

export async function mount(view, params) {
  const ed = createEditor(view, params, {
    app: 'publisher', unit: 'Page', maxScale: 2, defaultDoc: TEMPLATES['Sale flyer'],
    ribbonStart: (ctx) => [group('File',
      btn('⬇ PDF', async () => { toast('Creating PDF…'); await exportPdf(ctx.doc, ctx.name || 'publication'); }, 'All pages as PDF'),
      btn('⬇ PNG', async () => { toast('Rendering…'); const c = await pageToCanvas(ctx.doc, ctx.P(), 3); c.toBlob((b) => download(`${ctx.name || 'design'}-p${ctx.cur + 1}.png`, b)); }, 'Current page as high-res PNG'),
      btn('⬇ JPG', async () => { const c = await pageToCanvas(ctx.doc, ctx.P(), 2); c.toBlob((b) => download(`${ctx.name || 'design'}-p${ctx.cur + 1}.jpg`, b), 'image/jpeg', 0.92); }))],
    ribbonEnd: (ctx) => [group('Design',
      sel([['', 'Template…'], ...Object.keys(TEMPLATES).map((k) => [k, k])], (v) => { if (!v) return; if (!confirm('Replace current design with template "' + v + '"?')) return; ctx.snapshot(); ctx.doc = TEMPLATES[v](); ctx.setName(v); }),
      sel([['', 'Page size…'], ...Object.keys(SIZES).map((k) => [k, k])], (v) => { if (!v) return; ctx.snapshot(); const [w, hh] = SIZES[v]; const d = ctx.doc; const kx = w / d.w, ky = hh / d.h; d.pages.forEach((p) => p.els.forEach((e) => { e.x = Math.round(e.x * kx); e.w = Math.round(e.w * kx); e.y = Math.round(e.y * ky); e.h = Math.round(e.h * ky); if (e.fontSize) e.fontSize = Math.round(e.fontSize * Math.min(kx, ky)); })); d.w = w; d.h = hh; ctx.renderAll(); }),
    )],
  });
  return () => ed.cleanup();
}
