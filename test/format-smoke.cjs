const assert = require('node:assert/strict');
const XLSX = require('xlsx');
const initSqlJs = require('sql.js');
const PptxGenJS = require('pptxgenjs');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const mammoth = require('mammoth');

(async () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Item','Amount'],['Test',125]]), 'Sheet1');
  const xlsxBytes = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const reopened = XLSX.read(xlsxBytes, { type: 'buffer' });
  assert.equal(reopened.Sheets.Sheet1.B2.v, 125);

  const SQL = await initSqlJs({ locateFile: file => require.resolve('sql.js/dist/' + file) });
  const db = new SQL.Database();
  db.run('CREATE TABLE inventory (id INTEGER PRIMARY KEY, name TEXT NOT NULL, qty INTEGER CHECK(qty >= 0))');
  db.run('INSERT INTO inventory (name, qty) VALUES (?, ?)', ['Paper', 8]);
  assert.equal(db.exec('SELECT qty FROM inventory WHERE name = "Paper"')[0].values[0][0], 8);
  assert.throws(() => db.run('INSERT INTO inventory (name, qty) VALUES ("Bad", -1)'));
  db.close();

  const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun('RRR Office DOCX smoke test')] })] }] });
  const docxBytes = await Packer.toBuffer(doc);
  const extracted = await mammoth.extractRawText({ buffer: docxBytes });
  assert.match(extracted.value, /RRR Office DOCX smoke test/);

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.addSlide().addText('RRR Office PPTX smoke test', { x: 1, y: 1, w: 6, h: 1 });
  const pptxBytes = await pptx.write({ outputType: 'nodebuffer' });
  assert.ok(pptxBytes && pptxBytes.length > 1000);

  console.log('Office format smoke tests passed: XLSX round-trip, SQLite constraints, DOCX generation/extraction and PPTX generation.');
})().catch(e => { console.error(e); process.exit(1); });
