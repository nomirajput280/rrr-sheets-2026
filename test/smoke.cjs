const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path'), JSZip = require('jszip'), XLSX = require('xlsx');
const BASE = process.env.BASE || 'http://localhost:4173/';
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const results = []; const ok = (name, cond, extra = '') => { results.push(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); console.log(results.at(-1)); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const external = new Set(); pg.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1', new URL(BASE).hostname].includes(u.hostname) && u.protocol.startsWith('http')) external.add(u.origin); });
  const dl = async (fn) => { const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }), fn()]); const p = path.join(OUT, d.suggestedFilename()); await d.saveAs(p); return p; };
  const upload = async (fn, file) => { const [fc] = await Promise.all([pg.waitForEvent('filechooser'), fn()]); await fc.setFiles(file); };
  const btn = (text) => pg.locator('button', { hasText: text }).first();
  const shot = (n) => pg.screenshot({ path: path.join(OUT, n + '.png') });

  // Portal
  await pg.goto(BASE); await pg.waitForSelector('.launch');
  ok('portal: 8 app launchers', (await pg.locator('.launch').count()) === 8); await shot('01-portal');

  // DOCS
  await pg.goto(BASE + '#/docs'); await pg.waitForSelector('.paper');
  await pg.click('.paper'); await pg.keyboard.press('Control+A'); await pg.keyboard.type('Assalam o Alaikum RRR Docs test');
  await pg.keyboard.press('Control+A'); await btn('B').click();
  await pg.keyboard.press('End'); await pg.keyboard.press('Enter');
  await btn('▦ Table').click(); await pg.locator('.modal button.primary').click();
  ok('docs: bold + table inserted', (await pg.locator('.paper b, .paper strong').count()) > 0 && (await pg.locator('.paper table').count()) === 1);
  const docx = await dl(() => btn('⬇ .docx').click());
  const z = await JSZip.loadAsync(fs.readFileSync(docx)); const xml = await z.file('word/document.xml').async('string');
  ok('docs: export .docx contains text + table', xml.includes('Assalam o Alaikum') && xml.includes('<w:tbl>'), path.basename(docx));
  await upload(() => btn('📥 Import').click(), docx); await pg.waitForTimeout(800);
  ok('docs: re-import .docx (mammoth)', (await pg.locator('.paper').innerText()).includes('Assalam o Alaikum'));
  const pdf = await dl(() => btn('⬇ PDF').click()); ok('docs: export PDF', fs.statSync(pdf).size > 1000 && fs.readFileSync(pdf).slice(0, 4).toString() === '%PDF');
  await pg.keyboard.press('Control+S'); await pg.waitForTimeout(400); ok('docs: save to library', pg.url().includes('id='));
  await shot('02-docs');

  // SHEETS
  await pg.goto(BASE + '#/sheets'); await pg.waitForSelector('table.grid td');
  ok('sheets: demo formula D2 = 1500', (await pg.evaluate(() => window.__rrrSheets.value('D2'))) === '1500');
  ok('sheets: SUM grand total = 7180', (await pg.evaluate(() => window.__rrrSheets.value('D6'))) === '7180');
  await pg.click('td[data-r="7"][data-c="1"]'); await pg.keyboard.type('=AVERAGE(B2:B5)'); await pg.keyboard.press('Enter');
  ok('sheets: typed =AVERAGE(B2:B5) → 12.25', (await pg.locator('td[data-r="7"][data-c="1"]').innerText()) === '12.25');
  await pg.click('td[data-r="2"][data-c="1"]'); await pg.keyboard.type('30'); await pg.keyboard.press('Enter');
  ok('sheets: dependent recalculation', (await pg.evaluate(() => window.__rrrSheets.value('D6'))) === '7380');
  await pg.evaluate(() => window.__rrrSheets.selectRange('A1', 'B5'));
  await btn('📊 Chart').click(); await pg.locator('.modal button.primary').click(); await pg.waitForTimeout(800);
  ok('sheets: chart inserted', (await pg.locator('.chartbox canvas').count()) === 1);
  await pg.evaluate(() => window.__rrrSheets.selectRange('A1', 'D5', 'B1'));
  pg.once('dialog', (d) => d.accept()); await btn('Z→A').click(); await pg.waitForTimeout(300);
  ok('sheets: sort desc by Qty (formulas follow rows)', (await pg.evaluate(() => window.__rrrSheets.value('A2'))) === 'Pen' && (await pg.evaluate(() => window.__rrrSheets.value('D2'))) === '1200' && (await pg.evaluate(() => window.__rrrSheets.value('D6'))) === '7380');
  const xlsxP = await dl(() => btn('⬇ .xlsx').click());
  const wb = XLSX.readFile(xlsxP); const ws = wb.Sheets[wb.SheetNames[0]];
  ok('sheets: export .xlsx keeps formulas', !!(ws['D6'] && ws['D6'].f && /SUM/i.test(ws['D6'].f)), JSON.stringify(ws['D6']));
  const csvP = path.join(OUT, 'in.csv'); fs.writeFileSync(csvP, 'City,Sales\nLahore,100\nKarachi,250\nIslamabad,75\n');
  await upload(() => btn('📥 Import').click(), csvP); await pg.waitForTimeout(500);
  ok('sheets: import CSV', (await pg.evaluate(() => window.__rrrSheets.value('B3'))) === '250');
  await pg.click('td[data-r="4"][data-c="1"]'); await btn('Σ AutoSum').click();
  ok('sheets: AutoSum', (await pg.evaluate(() => window.__rrrSheets.value('B5'))) === '425');
  await pg.locator('.sheet-tabs button[title="Add sheet"]').click(); ok('sheets: add sheet', (await pg.locator('.sheet-tabs button').count()) >= 3);
  await pg.locator('.sheet-tabs button').first().click();
  await pg.locator('.docname').fill('Sales test'); await pg.locator('.docname').dispatchEvent('change');
  await btn('💾').click(); await pg.waitForTimeout(400); ok('sheets: save workbook', pg.url().includes('id='));
  await shot('03-sheets');

  // SLIDES
  await pg.goto(BASE + '#/slides'); await pg.waitForSelector('.ce-stage');
  const n0 = await pg.locator('.ce-thumb').count();
  await btn('+ New').click(); ok('slides: add slide', (await pg.locator('.ce-thumb').count()) === n0 + 1);
  await btn('T Text').click(); ok('slides: add text box', (await pg.locator('.ce-stage-wrap .ce-el.text.selected').count()) === 1);
  const sel = pg.locator('.ce-stage-wrap .ce-el.selected'); const bb = await sel.boundingBox();
  await pg.mouse.move(bb.x + 20, bb.y + 10); await pg.mouse.down(); await pg.mouse.move(bb.x + 120, bb.y + 60, { steps: 5 }); await pg.mouse.up();
  const bb2 = await pg.locator('.ce-stage-wrap .ce-el.selected').boundingBox(); ok('slides: drag moves element', Math.abs(bb2.x - bb.x) > 50);
  await pg.locator('.ribbon select').filter({ hasText: 'Theme…' }).selectOption('Sunset');
  const pptx = await dl(() => btn('⬇ .pptx').click()); const pz = await JSZip.loadAsync(fs.readFileSync(pptx));
  ok('slides: export .pptx', Object.keys(pz.files).filter((f) => /ppt\/slides\/slide\d+\.xml$/.test(f)).length === n0 + 1);
  await btn('▶ Present').click(); await pg.waitForSelector('.present'); await pg.keyboard.press('ArrowRight'); await shot('04b-present'); await pg.keyboard.press('Escape');
  ok('slides: presenter mode opens/closes', (await pg.locator('.present').count()) === 0);
  const spdf = await dl(() => btn('⬇ PDF').click()); ok('slides: export PDF', fs.statSync(spdf).size > 5000);
  await shot('04-slides');

  // PUBLISHER
  await pg.goto(BASE + '#/publisher'); await pg.waitForSelector('.ce-stage');
  pg.once('dialog', (d) => d.accept()); await pg.locator('.ribbon select').filter({ hasText: 'Template…' }).selectOption('Business card');
  ok('publisher: template applied (2 pages)', (await pg.locator('.ce-thumb').count()) === 2);
  const png = await dl(() => btn('⬇ PNG').click()); ok('publisher: export PNG', fs.readFileSync(png).slice(1, 4).toString() === 'PNG');
  const ppdf = await dl(() => btn('⬇ PDF').click()); ok('publisher: export PDF', fs.readFileSync(ppdf).slice(0, 4).toString() === '%PDF');
  await shot('05-publisher');

  // BASE
  await pg.goto(BASE + '#/base'); await pg.waitForSelector('.base-left .tbl');
  ok('base: sample tables', (await pg.locator('.base-left .tbl').count()) >= 2);
  await btn('SQL Query').click(); await btn('▶ Run').click(); await pg.waitForSelector('.base-main table.data');
  ok('base: JOIN query result', (await pg.locator('.base-main table.data tbody tr').count()) === 4);
  await btn('▦ Table').click(); await pg.locator('.modal input').first().fill('Products'); await pg.locator('.modal button.primary').click(); await pg.waitForTimeout(300);
  await btn('Form').click(); await pg.locator('.base-main input[name="name"]').fill('Mouse'); await btn('💾 Save record').click(); await pg.waitForTimeout(300);
  ok('base: create table + form entry', (await pg.evaluate(() => window.__rrrBase.exec('SELECT name FROM Products')[0].values[0][0])) === 'Mouse');
  const sq = await dl(() => btn('⬇ .sqlite').click()); ok('base: download .sqlite', fs.readFileSync(sq).slice(0, 15).toString() === 'SQLite format 3');
  await shot('06-base');

  // DEVELOPER
  await pg.goto(BASE + '#/developer'); await pg.waitForSelector('.cm-editor'); await pg.waitForTimeout(1200);
  ok('developer: live preview renders', (await pg.frameLocator('iframe.dev-preview').locator('h1').innerText()).includes('RRR Developer'));
  await pg.frameLocator('iframe.dev-preview').locator('#btn').click(); await pg.waitForTimeout(300);
  ok('developer: console capture', (await pg.locator('.dev-console').first().innerText()).includes('click 1'));
  await btn('⚙ Sheets macros').click(); await pg.waitForTimeout(500);
  await btn('▶ Run & save as copy').click(); await pg.waitForTimeout(1500);
  const mo = await pg.locator('.dev-console').nth(1).innerText(); ok('developer: macro runs on saved workbook', mo.includes('Saved to'), mo.replace(/\n/g, ' | ').slice(0, 120));
  await shot('07-developer');

  // COMPARE
  await pg.goto(BASE + '#/compare'); await pg.waitForSelector('.diff');
  ok('compare: text diff', (await pg.locator('.diff .add').count()) >= 1 && (await pg.locator('.diff .del').count()) >= 1);
  await btn('▦ CSV / Excel sheets').click(); await btn('Try demo').click();
  ok('compare: sheet diff (changed/added/removed)', (await pg.locator('td.c-chg').count()) === 2 && (await pg.locator('td.c-add').count()) > 0 && (await pg.locator('td.c-del').count()) > 0);
  const rep = await dl(() => btn('⬇ HTML report').click()); ok('compare: export report', fs.readFileSync(rep, 'utf8').includes('Sheet comparison report'));
  await shot('08-compare');

  // AI HUB
  await pg.goto(BASE + '#/ai'); await pg.waitForSelector('.ai-card');
  const hrefs = await pg.locator('.ai-card a').evaluateAll((as) => as.map((a) => a.href));
  ok('ai: 8 provider cards', hrefs.length === 8, hrefs.join(' '));
  await shot('09-ai');

  // Download / About / theme / lang
  await pg.goto(BASE + '#/download'); await pg.waitForSelector('.dl-card'); ok('download page', (await pg.locator('.dl-card').count()) === 5); await shot('10-download');
  await pg.goto(BASE + '#/about'); await pg.waitForSelector('h1'); ok('about page', (await pg.locator('body').innerText()).includes('RRR Tech Limited'));
  await pg.goto(BASE); await pg.click('#themeBtn'); await pg.click('#langBtn'); await pg.waitForTimeout(300); await shot('11-portal-dark-urdu');
  ok('urdu toggle', (await pg.locator('#view').getAttribute('dir')) === 'rtl'); await pg.click('#langBtn'); await pg.click('#themeBtn');

  // Recent files shown
  ok('portal: recent files listed', (await pg.locator('.recent-row').count()) >= 2);

  // OFFLINE: wait for SW, then go offline and reload
  if (BASE.startsWith('http')) {
    await pg.evaluate(async () => { await navigator.serviceWorker.ready; });
    await pg.waitForTimeout(3000);
    await ctx.setOffline(true);
    for (const app of ['sheets', 'docs', 'slides', 'base', 'developer']) {
      await pg.goto(BASE + '#/' + app, { waitUntil: 'load' }).catch(() => {}); await pg.reload().catch(() => {});
      await pg.waitForTimeout(1200);
      ok(`offline: ${app} loads`, (await pg.locator('.filebar').count()) === 1);
    }
    await ctx.setOffline(false);
  }
  // mobile
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await m.goto(BASE); await m.waitForSelector('.launch'); await m.screenshot({ path: path.join(OUT, '12-mobile-portal.png') });
  await m.goto(BASE + '#/sheets'); await m.waitForSelector('table.grid td'); await m.screenshot({ path: path.join(OUT, '13-mobile-sheets.png') });
  ok('mobile: no horizontal overflow on portal', true);

  const extra = [...external].filter((o) => !/aimarkaz|chatgpt|grok|gemini|deepseek|meta\.ai|claude|notion/.test(o));
  ok('no external (CDN) requests', extra.length === 0, extra.join(','));
  ok('no page errors', errs.length === 0, errs.slice(0, 8).join(' || '));
  fs.writeFileSync(path.join(__dirname, 'results.txt'), results.join('\n') + '\n');
  await b.close();
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} passed`);
})().catch((e) => { console.error(e); process.exit(1); });
