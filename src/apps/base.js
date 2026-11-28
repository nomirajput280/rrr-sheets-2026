import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { h, btn, sel, group, fileBar, download, pickFile, toast, modal, prompt as askText } from '../core/ui.js';

let SQLp;
const TYPES = ['TEXT', 'INTEGER', 'REAL', 'DATE', 'BOOLEAN', 'BLOB'];
const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
const SAMPLE = `
CREATE TABLE Customers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, city TEXT, phone TEXT, joined DATE);
INSERT INTO Customers (name, city, phone, joined) VALUES ('Ahmed Khan','Lahore','0300-1111111','2026-01-12'),('Ayesha Malik','Karachi','0301-2222222','2026-02-03'),('Bilal Hussain','Islamabad','0302-3333333','2026-03-21'),('Fatima Noor','Faisalabad','0303-4444444','2026-05-09');
CREATE TABLE Orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER REFERENCES Customers(id), item TEXT, qty INTEGER, price REAL, order_date DATE);
INSERT INTO Orders (customer_id, item, qty, price, order_date) VALUES (1,'Laptop bag',1,3500,'2026-06-01'),(2,'USB drive 64GB',3,1200,'2026-06-03'),(1,'Mouse',2,900,'2026-06-10'),(3,'Keyboard',1,2500,'2026-07-02'),(4,'Printer paper',5,1100,'2026-07-15');`;

function parseCSV(text) {
  const rows = []; let row = [], f = '', i = 0, inq = false;
  text = text.replace(/^\ufeff/, '');
  while (i < text.length) {
    const ch = text[i];
    if (inq) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else inq = false; } else f += ch; }
    else if (ch === '"') inq = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += ch;
    i++;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ''));
}
const toCSV = (cols, rows) => [cols, ...rows].map((r) => r.map((v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');

export async function mount(view, params) {
  SQLp ||= initSqlJs({ locateFile: () => wasmUrl });
  const SQL = await SQLp;
  let db = new SQL.Database(); db.run(SAMPLE);
  let name = 'My database'; let table = 'Customers'; let tab = 'data'; let formIdx = 0;
  const left = h('div', { class: 'base-left' }); const main = h('div', { class: 'base-main' });

  const tables = () => db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")[0]?.values.map((r) => r[0]) || [];
  const columns = (t) => db.exec(`PRAGMA table_info(${q(t)})`)[0]?.values.map((r) => ({ cid: r[0], name: r[1], type: r[2], notnull: r[3], pk: r[5] })) || [];
  const exec = (sql, p) => { const st = db.prepare(sql); if (p) st.bind(p); const cols = st.getColumnNames(); const rows = []; while (st.step()) rows.push(st.get()); st.free(); return { cols, rows }; };

  function renderLeft() {
    left.innerHTML = '';
    left.append(h('b', {}, 'Tables'));
    for (const t of tables()) left.append(h('div', { class: 'tbl' + (t === table ? ' on' : ''), onclick: () => { table = t; formIdx = 0; render(); } }, h('span', {}, '▦ ' + t), h('small', { class: 'muted' }, String(db.exec(`SELECT COUNT(*) FROM ${q(t)}`)[0].values[0][0]))));
    left.append(h('div', { style: 'margin-top:10px;display:flex;flex-direction:column;gap:6px' }, btn('+ New table', newTable), btn('📥 Import CSV', importCSV)));
    const views = db.exec("SELECT name FROM sqlite_master WHERE type='view'")[0]?.values || [];
    if (views.length) { left.append(h('b', { style: 'display:block;margin-top:14px' }, 'Saved queries (views)')); views.forEach(([v]) => left.append(h('div', { class: 'tbl', onclick: () => { tab = 'query'; render(); sqlBox.value = `SELECT * FROM ${q(v)};`; runSQL(); } }, '🔎 ' + v))); }
  }
  const sqlBox = h('textarea', { class: 'sql', spellcheck: 'false' });
  const qOut = h('div', {});
  function runSQL() {
    qOut.innerHTML = '';
    try {
      const res = db.exec(sqlBox.value);
      if (!res.length) qOut.append(h('p', { class: 'muted' }, `OK. ${db.getRowsModified()} row(s) changed.`));
      for (const r of res) { qOut.append(dataTable(r.columns, r.values), h('div', { class: 'row', style: 'margin:6px 0 14px' }, h('small', { class: 'muted' }, `${r.values.length} row(s)`), btn('⬇ CSV', () => download('query.csv', '\ufeff' + toCSV(r.columns, r.values), 'text/csv')))); }
      renderLeft();
    } catch (e) { qOut.append(h('div', { class: 'error' }, e.message)); }
  }
  function dataTable(cols, rows, editable) {
    const t = h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ...(editable ? [h('th', {}, '')] : []), ...cols.map((c) => h('th', {}, c)))));
    const tb = h('tbody'); t.append(tb);
    rows.forEach((r, i) => tb.append(h('tr', {}, ...(editable ? [h('td', {}, h('button', { class: 'tb danger', title: 'Delete row', onclick: () => editable.del(i) }, '🗑'))] : []), ...r.map((v, j) => h('td', { contenteditable: editable && cols[j] !== 'rowid' ? 'true' : null, onblur: editable ? (e) => editable.set(i, j, e.target.textContent) : null, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } }, v == null ? '' : v instanceof Uint8Array ? `[blob ${v.length}b]` : String(v))))));
    return t;
  }

  function render() {
    renderLeft(); main.innerHTML = '';
    if (!tables().includes(table)) table = tables()[0];
    const tabsEl = h('div', { class: 'tabs' }, ...[['data', 'Datasheet'], ['design', 'Design'], ['form', 'Form'], ['query', 'SQL Query']].map(([k, l]) => h('button', { class: tab === k ? 'on' : '', onclick: () => { tab = k; render(); } }, l)));
    main.append(tabsEl);
    if (tab === 'query') {
      if (!sqlBox.value) sqlBox.value = `-- Example: join two tables\nSELECT c.name, c.city, SUM(o.qty * o.price) AS total_spent\nFROM Customers c JOIN Orders o ON o.customer_id = c.id\nGROUP BY c.id ORDER BY total_spent DESC;`;
      main.append(sqlBox, h('div', { class: 'row', style: 'margin:6px 0' }, h('button', { class: 'primary', onclick: runSQL }, '▶ Run (Ctrl+Enter)'), btn('💾 Save as view', async () => { const n = await askText('View name', 'my_query'); if (!n) return; try { db.run(`CREATE VIEW ${q(n)} AS ${sqlBox.value.replace(/;\s*$/, '')}`); renderLeft(); toast('Saved'); } catch (e) { toast(e.message); } })), qOut);
      sqlBox.onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') runSQL(); };
      return;
    }
    if (!table) { main.append(h('p', {}, 'No tables yet. Create one with "+ New table" or import a CSV.')); return; }
    const cols = columns(table);
    if (tab === 'data') {
      const { cols: cn, rows } = exec(`SELECT rowid AS rowid, * FROM ${q(table)} LIMIT 2000`);
      const showCols = cn.slice(1);
      main.append(h('div', { class: 'row', style: 'margin-bottom:8px' }, h('b', {}, table), btn('+ Add row', () => { try { db.run(`INSERT INTO ${q(table)} DEFAULT VALUES`); } catch (e) { const nn = cols.filter((c) => c.notnull && !c.pk); db.run(`INSERT INTO ${q(table)} (${nn.map((c) => q(c.name)).join(',')}) VALUES (${nn.map(() => "''").join(',')})`); } render(); }), btn('⬇ CSV', () => { const r = exec(`SELECT * FROM ${q(table)}`); download(table + '.csv', '\ufeff' + toCSV(r.cols, r.rows), 'text/csv'); }), btn('🗑 Drop table', () => { if (confirm(`Delete table ${table} and all its data?`)) { db.run(`DROP TABLE ${q(table)}`); table = null; render(); } }, '', 'danger')),
        dataTable(showCols, rows.map((r) => r.slice(1)), {
          set: (i, j, v) => { const old = rows[i][j + 1]; if (String(old ?? '') === v) return; try { db.run(`UPDATE ${q(table)} SET ${q(showCols[j])} = ? WHERE rowid = ?`, [v === '' ? null : v, rows[i][0]]); rows[i][j + 1] = v; } catch (e) { toast(e.message); render(); } },
          del: (i) => { db.run(`DELETE FROM ${q(table)} WHERE rowid = ?`, [rows[i][0]]); render(); },
        }));
      if (rows.length >= 2000) main.append(h('p', { class: 'muted' }, 'Showing first 2000 rows. Use SQL Query for more.'));
    }
    if (tab === 'design') {
      main.append(h('h3', {}, `Design: ${table}`), dataTable(['#', 'Field', 'Type', 'Not null', 'Primary key'], cols.map((c) => [c.cid + 1, c.name, c.type, c.notnull ? 'yes' : '', c.pk ? 'yes' : ''])));
      const fn = h('input', { placeholder: 'new_field' }); const ft = sel(TYPES, () => {});
      main.append(h('div', { class: 'row', style: 'margin-top:10px' }, 'Add field:', fn, ft, h('button', { class: 'primary', onclick: () => { if (!fn.value) return; try { db.run(`ALTER TABLE ${q(table)} ADD COLUMN ${q(fn.value)} ${ft.value}`); render(); } catch (e) { toast(e.message); } } }, 'Add')),
        h('div', { class: 'row', style: 'margin-top:8px' }, 'Rename table:', h('input', { value: table, onchange: (e) => { try { db.run(`ALTER TABLE ${q(table)} RENAME TO ${q(e.target.value)}`); table = e.target.value; render(); } catch (er) { toast(er.message); } } })));
      const sqlDef = db.exec(`SELECT sql FROM sqlite_master WHERE name = '${table.replace(/'/g, "''")}'`)[0]?.values[0][0];
      main.append(h('details', { style: 'margin-top:12px' }, h('summary', {}, 'SQL definition'), h('pre', {}, sqlDef)));
    }
    if (tab === 'form') {
      const { rows } = exec(`SELECT rowid, * FROM ${q(table)}`);
      formIdx = Math.max(0, Math.min(formIdx, rows.length));
      const isNew = formIdx === rows.length; const rec = rows[formIdx] || [];
      const inputs = cols.map((c, j) => {
        const t = /INT|REAL|NUM/i.test(c.type) ? 'number' : /DATE/i.test(c.type) ? 'date' : /BOOL/i.test(c.type) ? 'checkbox' : 'text';
        const inp = h('input', { type: t, name: c.name, value: isNew ? '' : rec[j + 1] ?? '', disabled: c.pk && /INT/i.test(c.type) ? true : null, step: t === 'number' ? 'any' : null });
        if (t === 'checkbox') inp.checked = !isNew && !!rec[j + 1];
        return [c, inp];
      });
      const form = h('div', { class: 'card', style: 'max-width:560px' }, h('h3', {}, `${table} · ${isNew ? 'New record' : `Record ${formIdx + 1} of ${rows.length}`}`), ...inputs.map(([c, i]) => h('label', { class: 'field' }, `${c.name} (${c.type || 'any'})${c.pk ? ' · key' : ''}`, i)),
        h('div', { class: 'row' }, btn('⏮', () => { formIdx = 0; render(); }), btn('◀', () => { formIdx--; render(); }), btn('▶', () => { formIdx++; render(); }), btn('⏭', () => { formIdx = rows.length - 1; render(); }), btn('＋ New', () => { formIdx = rows.length; render(); }),
          h('button', { class: 'primary', onclick: () => {
            const vals = inputs.filter(([c, i]) => !i.disabled).map(([c, i]) => [c.name, i.type === 'checkbox' ? (i.checked ? 1 : 0) : i.value === '' ? null : i.value]);
            try {
              if (isNew) db.run(`INSERT INTO ${q(table)} (${vals.map((v) => q(v[0])).join(',')}) VALUES (${vals.map(() => '?').join(',')})`, vals.map((v) => v[1]));
              else db.run(`UPDATE ${q(table)} SET ${vals.map((v) => q(v[0]) + '=?').join(',')} WHERE rowid=?`, [...vals.map((v) => v[1]), rec[0]]);
              toast('Record saved'); if (isNew) formIdx = rows.length + 1; render();
            } catch (e) { toast(e.message); }
          } }, '💾 Save record'),
          !isNew ? btn('🗑 Delete', () => { if (confirm('Delete this record?')) { db.run(`DELETE FROM ${q(table)} WHERE rowid=?`, [rec[0]]); render(); } }, '', 'danger') : ''));
      main.append(form);
    }
  }

  async function newTable() {
    const tn = h('input', { value: 'NewTable' }); const list = h('div', {});
    const addField = (n = '', t = 'TEXT') => { const r = h('div', { class: 'row', style: 'margin:4px 0' }, h('input', { value: n, placeholder: 'field name', class: 'fname' }), sel(TYPES, () => {}), h('button', { class: 'tb', onclick: () => r.remove() }, '✕')); r.querySelector('select').value = t; r.querySelector('select').classList.add('ftype'); list.append(r); };
    addField('name'); addField('notes');
    const ok = await modal('Create table', h('div', {}, h('label', { class: 'field' }, 'Table name', tn), h('p', { class: 'muted' }, 'An "id" auto-number primary key is added automatically.'), list, btn('+ Field', () => addField())), [{ label: 'Create', primary: true }]);
    if (!ok) return;
    const fields = [...list.children].map((r) => [r.querySelector('.fname').value.trim(), r.querySelector('.ftype').value]).filter((f) => f[0]);
    try { db.run(`CREATE TABLE ${q(tn.value)} (id INTEGER PRIMARY KEY AUTOINCREMENT${fields.map((f) => `, ${q(f[0])} ${f[1]}`).join('')})`); table = tn.value; tab = 'data'; render(); } catch (e) { toast(e.message); }
  }
  async function importCSV() {
    const f = await pickFile('.csv,.tsv,.txt', 'text'); if (!f) return;
    const sep = f.name.endsWith('.tsv') ? '\t' : ','; const rows = sep === ',' ? parseCSV(f.data) : f.data.trim().split(/\r?\n/).map((l) => l.split('\t'));
    if (!rows.length) return toast('Empty file');
    const header = rows[0].map((x, i) => x.trim() || 'col' + (i + 1)); let tn = f.name.replace(/\.\w+$/, '').replace(/[^\w]+/g, '_');
    while (tables().includes(tn)) tn += '_2';
    const types = header.map((_, j) => (rows.slice(1).every((r) => r[j] === '' || r[j] == null || !isNaN(+r[j])) ? 'REAL' : 'TEXT'));
    db.run(`CREATE TABLE ${q(tn)} (${header.map((c, j) => q(c) + ' ' + types[j]).join(',')})`);
    const st = db.prepare(`INSERT INTO ${q(tn)} VALUES (${header.map(() => '?').join(',')})`);
    db.run('BEGIN'); for (const r of rows.slice(1)) st.run(header.map((_, j) => (r[j] === '' || r[j] == null ? null : types[j] === 'REAL' ? +r[j] : r[j]))); db.run('COMMIT'); st.free();
    table = tn; tab = 'data'; render(); toast(`Imported ${rows.length - 1} rows into ${tn}`);
  }
  async function openSqlite() {
    const f = await pickFile('.sqlite,.db,.sqlite3'); if (!f) return;
    try { const ndb = new SQL.Database(new Uint8Array(f.data)); db.close(); db = ndb; table = tables()[0]; name = f.name.replace(/\.\w+$/, ''); fb.nameInput.value = name; render(); toast('Opened ' + f.name); } catch (e) { toast('Not a valid SQLite file: ' + e.message); }
  }

  const fb = fileBar('base', {
    getName: () => name, setName: (n) => (name = n),
    serialize: () => ({ bytes: db.export() }),
    deserialize: (d) => { db.close(); db = new SQL.Database(d.bytes); table = tables()[0]; render(); },
    newDoc: () => { db.close(); db = new SQL.Database(); table = null; render(); },
  });
  const ribbon = h('div', { class: 'ribbon' },
    group('Database', btn('📂 Open .sqlite', openSqlite), btn('⬇ .sqlite', () => download((name || 'database') + '.sqlite', db.export(), 'application/x-sqlite3'), 'Download SQLite file (opens in DB Browser, Python, etc.)'), btn('🧪 Sample data', () => { db.close(); db = new SQL.Database(); db.run(SAMPLE); table = 'Customers'; render(); })),
    group('Create', btn('▦ Table', newTable), btn('📥 Import CSV', importCSV), btn('🔎 Query', () => { tab = 'query'; render(); })),
  );
  view.append(fb.bar, ribbon, h('div', { class: 'workspace' }, left, main));
  render();
  if (params.get('id')) await fb.openId(params.get('id'));
  window.__rrrBase = { exec: (s) => db.exec(s) };
  return () => { fb.bar._cleanup(); delete window.__rrrBase; };
}
