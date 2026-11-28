const { _electron } = require('playwright-core');
(async () => {
  const app = await _electron.launch({ executablePath: process.argv[2] || '/workspace/rrr-sheets-2026/electron/dist/linux-unpacked/rrr-sheets-2026', args: ['--no-sandbox'] });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', (e) => errs.push(e.message));
  await w.waitForSelector('.launch', { timeout: 20000 });
  console.log('launchers', await w.locator('.launch').count());
  for (const a of ['docs', 'sheets', 'slides', 'publisher', 'base', 'developer', 'compare', 'ai']) {
    await w.evaluate((a) => (location.hash = '#/' + a), a); await w.waitForTimeout(1500);
    const okSel = { docs: '.paper', sheets: 'table.grid td', slides: '.ce-stage', publisher: '.ce-stage', base: '.base-left .tbl', developer: '.cm-editor', compare: '.diff', ai: '.ai-card' }[a];
    console.log(a, (await w.locator(okSel).count()) > 0 ? 'OK' : 'FAIL');
  }
  await w.evaluate(() => (location.hash = '#/sheets')); await w.waitForTimeout(800);
  console.log('formula D2', await w.evaluate(() => window.__rrrSheets.value('D2')));
  await w.screenshot({ path: '/workspace/rrr-sheets-2026/test/out/electron-sheets.png' });
  console.log('errors', JSON.stringify(errs));
  await app.close();
})().catch((e) => { console.error(e); process.exit(1); });
