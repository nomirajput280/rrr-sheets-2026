const { chromium } = require('playwright-core');
const { existsSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const assert = require('node:assert/strict');

async function main() {
  const executablePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
    await page.goto(process.env.CLEAN_TEST_URL || 'http://127.0.0.1:4173/app.html#/clean');
    await page.getByRole('heading', { name: 'Data Cleaning', exact: true }).waitFor();
    await page.getByLabel('Or paste delimited data').fill('ID, Name\n001, A\n , \n001,A\n002,"Third, row"');
    await page.getByRole('checkbox', { name: 'Remove exact duplicate rows' }).check();
    await page.getByRole('button', { name: 'Clean and preview' }).click();
    await page.getByRole('status').filter({ hasText: '2 of 4 data rows kept' }).waitFor();
    const preview = page.locator('[data-clean-preview]');
    assert.equal(await preview.locator('tr').count(), 3);
    assert.match(await preview.innerText(), /Third, row/);
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download cleaned CSV' }).click();
    const download = await downloading;
    assert.equal(download.suggestedFilename(), 'data-cleaned.csv');
    const path = await download.path();
    assert.equal((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''), 'ID,Name\r\n001,A\r\n002,"Third, row"');
    console.log('PASS: mobile data-cleaning workspace, preview and CSV download');
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
