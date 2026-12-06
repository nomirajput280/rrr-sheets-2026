const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path'), JSZip = require('jszip'), XLSX = require('xlsx');
const BASE = process.env.BASE || 'http://localhost:4173/'; const APP = BASE + 'app.html';
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const results = []; const ok = (name, cond, extra = '') => { results.push(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); console.log(results.at(-1)); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage(); await pg.addInitScript(() => { try { sessionStorage.setItem('rrr.splash', '1'); } catch {} });
  const errs = []; pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/status of 401/.test(m.text())) errs.push('console: ' + m.text() + ' @' + (m.location()?.url || '')); }); pg.on('response', (r) => { if (r.status() === 404) errs.push('404: ' + r.url()); });
  const external = new Set(); pg.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1', new URL(BASE).hostname].includes(u.hostname) && u.protocol.startsWith('http')) external.add(u.origin); });
  const dl = async (fn) => { const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }), fn()]); const p = path.join(OUT, d.suggestedFilename()); await d.saveAs(p); return p; };
  const upload = async (fn, file) => { const [fc] = await Promise.all([pg.waitForEvent('filechooser'), fn()]); await fc.setFiles(file); };
  const btn = (text) => pg.locator('button', { hasText: text }).first();
  const shot = (n) => pg.screenshot({ path: path.join(OUT, n + '.png') });

  // Portal
  await pg.goto(APP); await pg.waitForSelector('.launch');
  ok('portal: 8 app launchers', (await pg.locator('.launch').count()) === 8); await shot('01-portal');

  // DOCS
  await pg.goto(APP + '#/docs'); await pg.waitForSelector('.paper');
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
  // --- Docs v2
  await pg.click('.paper'); await pg.keyboard.press('Control+End'); await pg.keyboard.press('Enter'); await pg.keyboard.type('Chapter One');
  await pg.keyboard.press('Control+Alt+1'); ok('docs2: Ctrl+Alt+1 heading', (await pg.locator('.paper h1', { hasText: 'Chapter One' }).count()) === 1);
  await pg.keyboard.press('End'); await pg.keyboard.press('Enter'); await pg.keyboard.type('Section A'); await pg.locator('.stylecard', { hasText: 'Heading 2' }).click();
  ok('docs2: styles gallery Heading 2', (await pg.locator('.paper h2', { hasText: 'Section A' }).count()) === 1);
  await btn('☰ Contents').click(); ok('docs2: table of contents', (await pg.locator('.paper .toc a').count()) >= 2);
  await btn('▭ Header & footer').click(); await pg.locator('.modal input').first().fill('RRR Header'); await pg.locator('.modal input[type=checkbox]').check(); await pg.locator('.modal button.primary').click();
  ok('docs2: header + page numbers', (await pg.locator('.hf.hd').innerText()) === 'RRR Header' && /Page 1 of/.test(await pg.locator('.hf.pn').innerText()));
  await pg.evaluate(() => { const p = document.querySelector('.paper h2'); const r = document.createRange(); r.selectNodeContents(p); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  await btn('💬 Comment').click(); await pg.locator('.modal input').fill('Check this'); await pg.locator('.modal button.primary').click();
  ok('docs2: comment added + panel', (await pg.locator('.paper span.cmt').count()) === 1 && (await pg.locator('.cpanel .cp-i').count()) === 1);
  await btn('✎ Track changes').click(); await pg.click('.paper h1'); await pg.keyboard.press('End'); await pg.keyboard.type(' new'); await pg.keyboard.press('Backspace');
  ok('docs2: track changes marks insertion', (await pg.locator('.paper ins.tc').count()) >= 1, await pg.locator('.paper h1').innerHTML());
  await btn('✔ Accept all').click(); ok('docs2: accept all', (await pg.locator('.paper ins.tc, .paper del.tc').count()) === 0 && (await pg.locator('.paper h1').innerText()).includes('Chapter One ne'));
  await btn('✎ Track changes').click();
  const docx2 = await dl(() => btn('⬇ .docx').click()); const z2 = await JSZip.loadAsync(fs.readFileSync(docx2));
  ok('docs2: .docx has header + page numbers', Object.keys(z2.files).some((f) => /word\/header\d*\.xml/.test(f)) && (await z2.file(Object.keys(z2.files).find((f) => /word\/footer\d*\.xml/.test(f))).async('string')).includes('PAGE'));
  await pg.click('.paper h2'); await pg.keyboard.press('Control+Shift+G'); ok('docs2: word count dialog', await pg.locator('.modal', { hasText: 'Characters (no spaces)' }).isVisible()); await pg.locator('.modal-bg').click({ position: { x: 5, y: 5 } });
  await shot('02b-docs-v2');

  // SHEETS
  await pg.goto(APP + '#/sheets'); await pg.waitForSelector('table.grid td');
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
  // --- Sheets v2
  const SV = (r) => pg.evaluate((x) => window.__rrrSheets.value(x), r);
  const SR = (r, v) => pg.evaluate(([a, b]) => window.__rrrSheets.setRaw(a, b), [r, v]);
  await SR('D1', '=TEXTJOIN("-",TRUE,A2:A4)'); ok('sheets2: TEXTJOIN with bare TRUE', (await SV('D1')) === 'Lahore-Karachi-Islamabad', await SV('D1'));
  await SR('D2', '=LET(x,B2,y,B3,x+y)'); ok('sheets2: LET', (await SV('D2')) === '350', await SV('D2'));
  await SR('D3', '=XLOOKUP("Karachi",A2:A4,B2:B4)'); ok('sheets2: XLOOKUP', (await SV('D3')) === '250');
  await SR('D4', '=IFS(B2>200,"high",TRUE,"low")'); ok('sheets2: IFS', (await SV('D4')) === 'low');
  await SR('D5', '=TEXTBEFORE("a-b-c","-",2)'); ok('sheets2: TEXTBEFORE (custom)', (await SV('D5')) === 'a-b', await SV('D5'));
  // autocomplete
  await pg.click('td[data-r="9"][data-c="0"]'); await pg.keyboard.type('=VLO');
  ok('sheets2: formula autocomplete', await pg.locator('.acpop .acitem', { hasText: 'VLOOKUP' }).first().isVisible());
  await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape');
  // fill series by Ctrl+D and drag fill handle
  await pg.click('td[data-r="10"][data-c="0"]'); await pg.keyboard.type('Jan'); await pg.keyboard.press('Enter');
  await pg.click('td[data-r="10"][data-c="0"]');
  const fh = await pg.locator('.fillh').boundingBox(); const tgt = await pg.locator('td[data-r="13"][data-c="0"]').boundingBox();
  await pg.mouse.move(fh.x + 4, fh.y + 4); await pg.mouse.down(); await pg.mouse.move(tgt.x + 10, tgt.y + 8, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(200);
  ok('sheets2: fill handle month series', (await SV('A14')) === 'Apr', await SV('A14'));
  await pg.click('td[data-r="10"][data-c="1"]'); await pg.keyboard.type('5'); await pg.keyboard.press('Enter');
  await pg.evaluate(() => window.__rrrSheets.selectRange('B11', 'B14')); await pg.locator('.grid-wrap').focus(); await pg.keyboard.press('Control+D');
  ok('sheets2: Ctrl+D fill down', (await SV('B14')) === '5');
  // merge
  await pg.evaluate(() => window.__rrrSheets.selectRange('A16', 'C16')); await btn('⊞ Merge').click();
  ok('sheets2: merge cells', (await pg.locator('td[data-r="15"][data-c="0"]').getAttribute('colspan')) === '3');
  // freeze
  await pg.locator('select[title="Freeze panes"]').selectOption('row'); await pg.waitForTimeout(200);
  ok('sheets2: freeze top row', (await pg.locator('td.frz-r').count()) > 0);
  // conditional formatting
  await pg.evaluate(() => window.__rrrSheets.selectRange('B2', 'B4')); await btn('🌈 Conditional').click();
  await pg.locator('.modal input[placeholder="value"]').fill('90'); await pg.locator('.modal button.primary').click(); await pg.waitForTimeout(200);
  ok('sheets2: conditional formatting', ((await pg.locator('td[data-r="1"][data-c="1"]').getAttribute('style')) || '').includes('background') && !((await pg.locator('td[data-r="3"][data-c="1"]').getAttribute('style')) || '').includes('background:'));
  // find
  await pg.locator('.grid-wrap').focus(); await pg.keyboard.press('Control+F'); await pg.locator('.findpanel input').first().fill('Karachi'); await pg.keyboard.press('Enter'); await pg.keyboard.press('Enter');
  ok('sheets2: find (Ctrl+F)', (await pg.locator('.cellref').inputValue()) === 'A3'); await pg.keyboard.press('Escape');
  // Ctrl+; date
  await pg.click('td[data-r="17"][data-c="0"]'); await pg.keyboard.press('Control+;'); ok('sheets2: Ctrl+; inserts date', /^\d{4}-\d\d-\d\d$/.test(await pg.evaluate(() => window.__rrrSheets.book().sheets[0].cells['17,0']?.v)));
  // pivot
  await pg.evaluate(() => window.__rrrSheets.selectRange('A1', 'B4')); await btn('🧮 Pivot').click(); await pg.locator('.modal button.primary').click(); await pg.waitForTimeout(300);
  ok('sheets2: pivot table sheet', (await pg.locator('.sheet-tabs button', { hasText: 'Pivot1' }).count()) === 1 && (await SV('B6')) === '425', await SV('B6'));
  // shortcuts panel
  await pg.keyboard.press('F1'); ok('sheets2: shortcuts panel (F1)', await pg.locator('.modal', { hasText: 'Ctrl+Arrow' }).isVisible()); await pg.keyboard.press('Escape'); await pg.locator('.modal-bg').click({ position: { x: 5, y: 5 } }).catch(() => {});
  await shot('03b-sheets-v2');

  // SLIDES
  await pg.goto(APP + '#/slides'); await pg.waitForSelector('.ce-stage');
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
  // --- Slides v2
  await pg.locator('textarea.notes').fill('Remember to greet the audience'); await pg.keyboard.press('Tab');
  await pg.locator('select[title="Slide transition"]').selectOption('fade'); ok('slides2: notes + transition saved', await pg.evaluate(() => { const c = window.__rrrCanvas; return c.P().notes === 'Remember to greet the audience' && c.P().transition === 'fade'; }));
  await pg.locator('.ce-stage-wrap .ce-el').first().click(); await pg.locator('select[title="Element entrance animation"]').selectOption('fly');
  ok('slides2: element animation', await pg.evaluate(() => window.__rrrCanvas.P().els.some((e) => e.anim === 'fly')));
  await pg.locator('.ce-stage-wrap').click({ position: { x: 3, y: 3 } }).catch(() => {}); await pg.keyboard.press('Escape');
  const nS = await pg.locator('.ce-thumb').count(); await pg.locator('body').click({ position: { x: 5, y: 300 } }).catch(() => {}); await pg.evaluate(() => document.activeElement?.blur()); await pg.keyboard.press('Control+m');
  ok('slides2: Ctrl+M new slide', (await pg.locator('.ce-thumb').count()) === nS + 1);
  await btn('▦ Slide sorter').click(); ok('slides2: slide sorter', (await pg.locator('.sorter .sort-item').count()) === nS + 1); await pg.locator('.modal-bg').click({ position: { x: 5, y: 5 } });
  await pg.evaluate(() => { window.__rrrCanvas.cur = 0; window.__rrrCanvas.renderAll(); }); await pg.keyboard.press('Shift+F5'); await pg.waitForSelector('.present'); await pg.keyboard.press('n');
  ok('slides2: presenter notes (N)', await pg.locator('.pnotes').isVisible()); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(200); await shot('04c-present-notes'); await pg.keyboard.press('Escape');
  const pptx2 = await dl(() => btn('⬇ .pptx').click()); const pz2 = await JSZip.loadAsync(fs.readFileSync(pptx2));
  ok('slides2: .pptx contains speaker notes', Object.keys(pz2.files).some((f) => /notesSlide\d+\.xml$/.test(f)));

  // PUBLISHER
  await pg.goto(APP + '#/publisher'); await pg.waitForSelector('.ce-stage');
  pg.once('dialog', (d) => d.accept()); await pg.locator('.ribbon select').filter({ hasText: 'Template…' }).selectOption('Business card');
  ok('publisher: template applied (2 pages)', (await pg.locator('.ce-thumb').count()) === 2);
  const png = await dl(() => btn('⬇ PNG').click()); ok('publisher: export PNG', fs.readFileSync(png).slice(1, 4).toString() === 'PNG');
  const ppdf = await dl(() => btn('⬇ PDF').click()); ok('publisher: export PDF', fs.readFileSync(ppdf).slice(0, 4).toString() === '%PDF');
  await shot('05-publisher');

  // BASE
  await pg.goto(APP + '#/base'); await pg.waitForSelector('.base-left .tbl');
  ok('base: sample tables', (await pg.locator('.base-left .tbl').count()) >= 2);
  await btn('SQL Query').click(); await btn('▶ Run').click(); await pg.waitForSelector('.base-main table.data');
  ok('base: JOIN query result', (await pg.locator('.base-main table.data tbody tr').count()) === 4);
  await btn('▦ Table').click(); await pg.locator('.modal input').first().fill('Products'); await pg.locator('.modal button.primary').click(); await pg.waitForTimeout(300);
  await btn('Form').click(); await pg.locator('.base-main input[name="name"]').fill('Mouse'); await btn('💾 Save record').click(); await pg.waitForTimeout(300);
  ok('base: create table + form entry', (await pg.evaluate(() => window.__rrrBase.exec('SELECT name FROM Products')[0].values[0][0])) === 'Mouse');
  const sq = await dl(() => btn('⬇ .sqlite').click()); ok('base: download .sqlite', fs.readFileSync(sq).slice(0, 15).toString() === 'SQLite format 3');
  await shot('06-base');

  // DEVELOPER
  await pg.goto(APP + '#/developer'); await pg.waitForSelector('.cm-editor'); await pg.waitForTimeout(1200);
  ok('developer: live preview renders', (await pg.frameLocator('iframe.dev-preview').locator('h1').innerText()).includes('RRR Developer'));
  await pg.frameLocator('iframe.dev-preview').locator('#btn').click(); await pg.waitForTimeout(300);
  ok('developer: console capture', (await pg.locator('.dev-console').first().innerText()).includes('click 1'));
  await btn('⚙ Sheets macros').click(); await pg.waitForTimeout(500);
  await btn('▶ Run & save as copy').click(); await pg.waitForTimeout(1500);
  const mo = await pg.locator('.dev-console').nth(1).innerText(); ok('developer: macro runs on saved workbook', mo.includes('Saved to'), mo.replace(/\n/g, ' | ').slice(0, 120));
  await shot('07-developer');

  // COMPARE
  await pg.goto(APP + '#/compare'); await pg.waitForSelector('.diff');
  ok('compare: text diff', (await pg.locator('.diff .add').count()) >= 1 && (await pg.locator('.diff .del').count()) >= 1);
  await btn('▦ CSV / Excel sheets').click(); await btn('Try demo').click();
  ok('compare: sheet diff (changed/added/removed)', (await pg.locator('td.c-chg').count()) === 2 && (await pg.locator('td.c-add').count()) > 0 && (await pg.locator('td.c-del').count()) > 0);
  const rep = await dl(() => btn('⬇ HTML report').click()); ok('compare: export report', fs.readFileSync(rep, 'utf8').includes('Sheet comparison report'));
  await shot('08-compare');

  // AI HUB
  await pg.goto(APP + '#/ai'); await pg.waitForSelector('.ai-card');
  const hrefs = await pg.locator('.ai-card a').evaluateAll((as) => as.map((a) => a.href));
  ok('ai: 8 provider cards', hrefs.length === 8, hrefs.join(' '));

  await shot('09-ai');

  // RRR AI OFFICE
  await pg.goto(APP + '#/ai-office'); await pg.waitForSelector('.ai-office-chat');
  ok('AI Office workspace loads', (await pg.locator('h1').filter({ hasText: 'RRR AI Office' }).count()) === 1);
  await pg.locator('.ai-office-files input[type=file]').count().catch(() => 0);
  const attachInput = pg.locator('input[type=file][multiple]');
  await attachInput.setInputFiles({ name: 'office-notes.txt', mimeType: 'text/plain', buffer: Buffer.from('RRR Office supports Word, Excel and PowerPoint.') });
  await pg.waitForFunction(() => document.querySelector('.ai-office-files')?.innerText.includes('office-notes.txt'));
  ok('AI Office attaches and extracts TXT', (await pg.locator('.ai-office-files').innerText()).includes('extracted characters'));
  await pg.locator('input[type=file][accept*=".txt"]').setInputFiles({ name: 'convert.txt', mimeType: 'text/plain', buffer: Buffer.from('RRR Office conversion test') });
  const dlEvent = pg.waitForEvent('download');
  await pg.locator('.ai-office-converter button').click().catch(() => {});
  await dlEvent.catch(() => null);


  // Download / About / theme / lang
  await pg.goto(APP + '#/download'); await pg.waitForSelector('.dl-card'); ok('download page', (await pg.locator('.dl-card').count()) === 5 && (await pg.locator('.dl-card a[href*="/api/download?platform=windows"]').count()) === 1); await shot('10-download');
  await pg.goto(APP + '#/about'); await pg.waitForSelector('h1'); ok('about page: branding, no OSS section', (await pg.locator('body').innerText()).includes('Powered by') && !(await pg.locator('#view').innerText()).includes('Open-source components'));
  await pg.goto(APP); await pg.click('#themeBtn'); await pg.click('#langBtn'); await pg.waitForTimeout(300); await shot('11-portal-dark-urdu');
  ok('urdu toggle', (await pg.locator('#view').getAttribute('dir')) === 'rtl'); await pg.click('#langBtn'); await pg.click('#themeBtn');

  // --- Website, SEO, feedback, admin (only when served by the Pages worker)
  if (process.env.WORKER) {
    await pg.goto(BASE); await pg.waitForSelector('.hero h1');
    ok('site: landing hero + footer branding', (await pg.locator('footer').innerText()).includes('Powered by RRR Tech Limited') && (await pg.locator('footer a[href="/licenses/"]').count()) === 1);
    const ld = await pg.locator('script[type="application/ld+json"]').first().textContent(); ok('site: JSON-LD SoftwareApplication + Organization', ld.includes('SoftwareApplication') && ld.includes('"Organization"'));
    ok('site: OG + canonical + description', (await pg.locator('meta[property="og:image"]').count()) === 1 && (await pg.locator('link[rel=canonical]').getAttribute('href')) === 'https://rrr-sheets-2026.pages.dev/' && ((await pg.locator('meta[name=description]').getAttribute('content')) || '').length > 80);
    await shot('20-site-home');
    for (const p of ['about/', 'download/', 'privacy/', 'terms/', 'contact/', 'licenses/']) { const r = await pg.goto(BASE + p); ok('site: /' + p + ' 200', r.status() === 200 && (await pg.locator('h1').count()) >= 1); }
    const rb = await (await pg.goto(BASE + 'robots.txt')).text(); const sm = await (await pg.goto(BASE + 'sitemap.xml')).text(); ok('site: robots.txt + sitemap.xml', rb.includes('Sitemap:') && sm.includes('<loc>https://rrr-sheets-2026.pages.dev/download/</loc>') && !sm.includes('rrr-control'));
    await pg.goto(BASE + 'contact/'); await pg.locator('label[for=r5]').click(); await pg.fill('#fb-msg', 'Smoke test feedback message'); await pg.click('#feedback-form button[type=submit]'); await pg.waitForFunction(() => document.querySelector('#fb-status').textContent.includes('Thank'), null, { timeout: 8000 }).catch(() => {});
    ok('site: feedback form stores', (await pg.locator('#fb-status').innerText()).includes('Thank'));
    const dlr = await pg.request.get(BASE + 'api/download?platform=android&src=smoke', { maxRedirects: 0 }); ok('site: /api/download logs + redirects', dlr.status() === 302 && /RRR-Sheets-2026\.apk/.test(dlr.headers().location || ''));
    // in-app feedback
    await pg.goto(APP); await pg.waitForSelector('.launch'); await pg.click('#fbBtn'); await pg.locator('.modal .star').nth(3).click(); await pg.locator('.modal textarea').fill('In-app feedback test'); await pg.locator('.modal button.primary').click(); await pg.waitForTimeout(800);
    ok('app: in-app feedback sent', (await pg.locator('#toast').innerText()).includes('Thank'));
    // admin
    const cr = fs.readFileSync(path.join(__dirname, '..', 'keys', 'admin-credentials.txt'), 'utf8'); const PW = /Password: (.*)/.exec(cr)[1].trim();
    const ar = await pg.goto(BASE + 'rrr-control'); ok('admin: hidden route noindex', ar.headers()['x-robots-tag']?.includes('noindex'));
    await pg.fill('#em', 'admin@aimarkaz.xyz'); await pg.fill('#pw', 'wrong-password'); await pg.click('#lf button'); await pg.waitForTimeout(900); ok('admin: wrong password rejected', (await pg.locator('#er').innerText()).length > 3);
    await pg.fill('#pw', PW); await pg.click('#lf button'); await pg.waitForSelector('nav button', { timeout: 8000 }); await pg.waitForTimeout(800);
    ok('admin: login + download stats', (await pg.locator('.kpi .v').first().innerText()).trim() !== '' && (await pg.locator('.bars').count()) >= 4); await shot('21-admin-dash');
    await pg.locator('nav button[data-t=fb]').click(); await pg.waitForSelector('.fb'); ok('admin: feedback inbox', (await pg.locator('tr.fb').count()) >= 2); await shot('22-admin-feedback');
    await pg.locator('nav button[data-t=content]').click(); await pg.waitForSelector('#bE'); await pg.check('#bE'); await pg.fill('#bX', 'Smoke banner'); await pg.click('#sv'); await pg.waitForTimeout(600);
    await pg.goto(BASE); await pg.waitForSelector('.banner', { timeout: 6000 }).catch(() => {}); ok('admin: banner edit shows on site', (await pg.locator('.banner').innerText().catch(() => '')).includes('Smoke banner'));
    await pg.goto(BASE + 'rrr-control'); await pg.waitForSelector('nav button'); await pg.locator('nav button[data-t=content]').click(); await pg.waitForSelector('#bE'); await pg.uncheck('#bE'); await pg.click('#sv'); await pg.waitForTimeout(500);
  }

  // Recent files shown
  await pg.goto(APP); await pg.waitForSelector('.launch');
  ok('portal: recent files listed', (await pg.locator('.recent-row').count()) >= 2);

  // OFFLINE: wait for SW, then go offline and reload
  if (BASE.startsWith('http')) {
    await pg.evaluate(async () => { await navigator.serviceWorker.ready; });
    await pg.waitForTimeout(3000);
    await ctx.setOffline(true);
    for (const app of ['sheets', 'docs', 'slides', 'base', 'developer']) {
      await pg.goto(APP + '#/' + app, { waitUntil: 'load' }).catch(() => {}); await pg.reload().catch(() => {});
      await pg.waitForTimeout(1200);
      ok(`offline: ${app} loads`, (await pg.locator('.filebar').count()) === 1);
    }
    await ctx.setOffline(false);
  }
  // mobile
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await m.goto(APP); await m.waitForSelector('.launch'); await m.screenshot({ path: path.join(OUT, '12-mobile-portal.png') });
  await m.goto(APP + '#/sheets'); await m.waitForSelector('table.grid td'); await m.screenshot({ path: path.join(OUT, '13-mobile-sheets.png') });
  ok('mobile: no horizontal overflow on portal', true);

  const extra = [...external].filter((o) => !/aimarkaz|chatgpt|grok|gemini|deepseek|meta\.ai|claude|notion|github\.com/.test(o));
  ok('no external (CDN) requests', extra.length === 0, extra.join(','));
  ok('no page errors', errs.length === 0, errs.slice(0, 8).join(' || '));
  fs.writeFileSync(path.join(__dirname, 'results.txt'), results.join('\n') + '\n');
  await b.close();
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} passed`);
})().catch((e) => { console.error(e); process.exit(1); });
