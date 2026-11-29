// Convert the editor's HTML into a real .docx using the docx library.
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, ImageRun, ExternalHyperlink, PageBreak, BorderStyle, PageOrientation, LevelFormat, ShadingType, Header, Footer, PageNumber } from 'docx';

const FONT_SIZES = { 1: 8, 2: 10, 3: 12, 4: 14, 5: 18, 6: 24, 7: 36 };
const HEAD = { H1: HeadingLevel.HEADING_1, H2: HeadingLevel.HEADING_2, H3: HeadingLevel.HEADING_3, H4: HeadingLevel.HEADING_4, H5: HeadingLevel.HEADING_5, H6: HeadingLevel.HEADING_6 };
const ALIGN = { left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT, justify: AlignmentType.JUSTIFIED, start: AlignmentType.LEFT, end: AlignmentType.RIGHT };
const BLOCK = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'TABLE', 'HR', 'BLOCKQUOTE', 'PRE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'FIGURE']);

function hex(c) {
  if (!c) return undefined;
  if (c.startsWith('#')) return c.length === 4 ? c.slice(1).split('').map((x) => x + x).join('') : c.slice(1, 7);
  const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
  if (m) { if (m[4] === '0') return undefined; return [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join(''); }
  return undefined;
}
function pt(s) { if (!s) return; const m = String(s).match(/([\d.]+)(px|pt|em|rem)?/); if (!m) return; const v = +m[1]; return m[2] === 'px' ? v * 0.75 : m[2] === 'em' || m[2] === 'rem' ? v * 11 : v; }

function dataUrlToBytes(url) {
  const [meta, b64] = url.split(',');
  const bin = atob(b64); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const type = (meta.match(/image\/(\w+)/) || [])[1] || 'png';
  return { bytes: u, type: type === 'jpeg' ? 'jpg' : type === 'svg+xml' ? 'png' : type };
}

function runsOf(node, style, out) {
  if (node.nodeType === 3) {
    const text = node.textContent.replace(/\s+/g, ' ');
    if (text) out.push(new TextRun({ text, ...style }));
    return out;
  }
  if (node.nodeType !== 1) return out;
  const el = node, tag = el.tagName, s = { ...style };
  if (tag === 'BR') { out.push(new TextRun({ text: '', break: 1, ...style })); return out; }
  if (tag === 'IMG') { const im = imageRun(el); if (im) out.push(im); return out; }
  if (tag === 'B' || tag === 'STRONG') s.bold = true;
  if (tag === 'I' || tag === 'EM') s.italics = true;
  if (tag === 'U') s.underline = {};
  if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') s.strike = true;
  if (tag === 'SUP') s.superScript = true;
  if (tag === 'SUB') s.subScript = true;
  if (tag === 'CODE') s.font = 'Consolas';
  if (tag === 'FONT') {
    if (el.getAttribute('face')) s.font = el.getAttribute('face').split(',')[0].replace(/["']/g, '');
    if (el.getAttribute('size')) s.size = FONT_SIZES[el.getAttribute('size')] * 2;
    if (el.getAttribute('color')) s.color = hex(el.getAttribute('color'));
  }
  const st = el.style;
  if (st) {
    if (st.fontWeight === 'bold' || +st.fontWeight >= 600) s.bold = true;
    if (st.fontStyle === 'italic') s.italics = true;
    if (st.textDecoration?.includes('underline')) s.underline = {};
    if (st.textDecoration?.includes('line-through')) s.strike = true;
    if (st.color) s.color = hex(st.color);
    if (st.backgroundColor && hex(st.backgroundColor)) s.shading = { type: ShadingType.CLEAR, color: 'auto', fill: hex(st.backgroundColor) };
    if (st.fontSize && pt(st.fontSize)) s.size = Math.round(pt(st.fontSize) * 2);
    if (st.fontFamily) s.font = st.fontFamily.split(',')[0].replace(/["']/g, '').trim();
  }
  if (tag === 'A' && el.href) {
    const kids = []; el.childNodes.forEach((c) => runsOf(c, { ...s, style: 'Hyperlink', color: '1155CC', underline: {} }, kids));
    out.push(new ExternalHyperlink({ link: el.href, children: kids.length ? kids : [new TextRun(el.href)] }));
    return out;
  }
  el.childNodes.forEach((c) => runsOf(c, s, out));
  return out;
}

function imageRun(img) {
  const src = img.getAttribute('src') || '';
  if (!src.startsWith('data:')) return null;
  try {
    const { bytes, type } = dataUrlToBytes(src);
    let w = img.width || img.naturalWidth || 300, hgt = img.height || img.naturalHeight || 200;
    const max = 600; if (w > max) { hgt = Math.round(hgt * max / w); w = max; }
    return new ImageRun({ data: bytes, type, transformation: { width: w, height: hgt } });
  } catch { return null; }
}

function paraOpts(el) {
  const o = {};
  const a = el.style?.textAlign || el.getAttribute?.('align');
  if (a && ALIGN[a]) o.alignment = ALIGN[a];
  const ml = pt(el.style?.marginLeft) || pt(el.style?.paddingLeft);
  if (ml) o.indent = { left: Math.round(ml * 20) };
  return o;
}

function blocks(container, out, ctx = { listDepth: -1 }) {
  let inline = [];
  const flush = (opts = {}) => {
    if (inline.length) {
      const runs = []; inline.forEach((n) => runsOf(n, {}, runs));
      if (runs.length) out.push(new Paragraph({ children: runs, ...opts }));
      inline = [];
    }
  };
  for (const node of [...container.childNodes]) {
    if (node.nodeType === 3 || (node.nodeType === 1 && !BLOCK.has(node.tagName))) { inline.push(node); continue; }
    if (node.nodeType !== 1) continue;
    flush(paraOpts(container));
    const tag = node.tagName;
    if (HEAD[tag]) out.push(new Paragraph({ heading: HEAD[tag], children: runsOf(node, {}, []), ...paraOpts(node) }));
    else if (tag === 'HR') out.push(node.classList.contains('pagebreak') ? new Paragraph({ children: [new PageBreak()] }) : new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '999999', space: 1 } }, children: [] }));
    else if (tag === 'UL' || tag === 'OL') {
      const depth = ctx.listDepth + 1;
      for (const li of node.children) {
        if (li.tagName !== 'LI') continue;
        const inl = [], nested = [];
        li.childNodes.forEach((c) => (c.nodeType === 1 && (c.tagName === 'UL' || c.tagName === 'OL') ? nested.push(c) : inl.push(c)));
        const runs = []; inl.forEach((n) => runsOf(n, {}, runs));
        out.push(new Paragraph({ children: runs, ...(tag === 'OL' ? { numbering: { reference: 'rrr-num', level: Math.min(depth, 8) } } : { bullet: { level: Math.min(depth, 8) } }) }));
        const wrap = document.createElement('div'); nested.forEach((n) => wrap.append(n.cloneNode(true)));
        if (nested.length) blocks(wrap, out, { listDepth: depth });
      }
    } else if (tag === 'TABLE') out.push(table(node));
    else if (tag === 'BLOCKQUOTE') { const sub = []; blocks(node, sub, ctx); sub.forEach((p) => out.push(p)); }
    else if (tag === 'PRE') node.textContent.split('\n').forEach((line) => out.push(new Paragraph({ children: [new TextRun({ text: line, font: 'Consolas' })] })));
    else if (tag === 'LI') { const r = runsOf(node, {}, []); out.push(new Paragraph({ children: r, bullet: { level: 0 } })); }
    else {
      // P / DIV etc. If it contains nested blocks, recurse; else single paragraph
      if ([...node.children].some((c) => BLOCK.has(c.tagName))) blocks(node, out, ctx);
      else out.push(new Paragraph({ children: runsOf(node, {}, []), ...paraOpts(node) }));
    }
  }
  flush(paraOpts(container));
  return out;
}

function table(tbl) {
  const rows = [...tbl.rows].map((tr) => new TableRow({
    children: [...tr.cells].map((td) => {
      const kids = []; blocks(td, kids);
      const bg = hex(td.style.backgroundColor);
      return new TableCell({ children: kids.length ? kids : [new Paragraph('')], columnSpan: td.colSpan > 1 ? td.colSpan : undefined, ...(bg ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill: bg } } : {}) });
    }),
  }));
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

export async function htmlToDocx(rootEl, { pageSize = 'a4', landscape = false, title = 'Document', header = '', footer = '', pageNumbers = false } = {}) {
  const children = blocks(rootEl, []);
  const size = pageSize === 'letter' ? { width: 12240, height: 15840 } : { width: 11906, height: 16838 };
  const doc = new Document({
    creator: 'RRR Sheets 2026 · RRR Tech Limited', title,
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    numbering: { config: [{ reference: 'rrr-num', levels: Array.from({ length: 9 }, (_, i) => ({ level: i, format: [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][i % 3], text: `%${i + 1}.`, alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720 * (i + 1), hanging: 360 } } } })) }] },
    sections: [{ properties: { page: { size: { ...size, orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
      headers: header ? { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: header, color: '666666', size: 18 })] })] }) } : undefined,
      footers: footer || pageNumbers ? { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [...(footer ? [new TextRun({ text: footer + (pageNumbers ? '   ·   ' : ''), color: '666666', size: 18 })] : []), ...(pageNumbers ? [new TextRun({ children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], color: '666666', size: 18 })] : [])] })] }) } : undefined,
      children: children.length ? children : [new Paragraph('')] }],
  });
  return Packer.toBlob(doc);
}
