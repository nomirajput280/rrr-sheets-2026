// Pure local transformations. No file contents leave the browser.
export const LIMITS = Object.freeze({ rows: 50_000, columns: 250, cells: 1_000_000, bytes: 5 * 1024 * 1024 });

export function readDelimited(input, delimiter = ',') {
  if (![',', ';', '\t'].includes(delimiter)) throw new Error('Unsupported separator.');
  const text = String(input).replace(/^\uFEFF/, '');
  if (!text) return [];
  const rows = [];
  let row = [], field = '', state = 0;
  const cell = () => {
    row.push(field);
    if (row.length > LIMITS.columns) throw new Error('This file has too many columns.');
    field = ''; state = 0;
  };
  let cells = 0;
  const record = () => {
    cell();
    cells += row.length;
    if (rows.length >= LIMITS.rows || cells > LIMITS.cells) throw new Error('This file has too many rows or cells.');
    rows.push(row); row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (state === 1) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') state = 2;
      else field += c;
    } else if (c === delimiter) cell();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      record();
    } else if (state === 2) throw new Error('Unexpected character after a closing quote.');
    else if (c === '"' && !field) state = 1;
    else field += c;
  }
  if (state === 1) throw new Error('The file contains an unclosed quoted field.');
  if (row.length || field || state === 2 || !/[\r\n]$/.test(text)) record();
  return rows;
}

export function cleanRows(input, options = {}) {
  const { headers = true, trim = true, blank = true, duplicates = false } = options;
  if (!Array.isArray(input) || input.length > LIMITS.rows) throw new Error('This file has too many rows.');
  const rows = [], seen = new Set();
  const stats = { input: Math.max(0, input.length - Number(headers)), output: 0, blank: 0, duplicates: 0, trimmed: 0 };
  let width = 0;
  for (const row of input) {
    if (row.length > LIMITS.columns) throw new Error('This file has too many columns.');
    width = Math.max(width, row.length);
  }
  if (width * input.length > LIMITS.cells) throw new Error('This file has too many cells.');
  input.forEach((row, index) => {
    const values = Array.from({ length: width }, (_, c) => {
      const cell = String(row[c] ?? '');
      const value = trim ? cell.trim() : cell;
      if (value !== cell) stats.trimmed++;
      return value;
    });
    if (headers && !index) { rows.push(values); return; }
    if (blank && values.every(value => !value.trim())) { stats.blank++; return; }
    if (duplicates) {
      const key = JSON.stringify(values);
      if (seen.has(key)) { stats.duplicates++; return; }
      seen.add(key);
    }
    rows.push(values);
    stats.output++;
  });
  return { rows, stats };
}

export function writeCsv(rows, safeForSpreadsheets = true) {
  return rows.map(row => row.map(cell => {
    let value = String(cell ?? '');
    // Keep formula-like untrusted cells as text when opening a CSV in spreadsheet apps.
    if (safeForSpreadsheets && /^[\s\uFEFF]*[=+@-]/.test(value) && !/^[-+]\d+(?:\.\d+)?$/.test(value)) value = "'" + value;
    return /[",\r\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
  }).join(',')).join('\r\n');
}
