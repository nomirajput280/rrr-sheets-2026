const { chromium } = require('playwright-core');
const { existsSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const assert = require('node:assert/strict');
const xlsx = require('xlsx');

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
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([['Name', 'Note'], [' A ', ' first ']]), 'First');
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([['Not imported']]), 'Second');
    await page.getByLabel('Choose a CSV').setInputFiles({
      name: 'sample.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: xlsx.write(book, { type: 'buffer', bookType: 'xlsx' }),
    });
    await page.getByRole('button', { name: 'Clean and preview' }).click();
    await page.getByRole('status').filter({ hasText: '1 of 1 data rows kept' }).waitFor();
    assert.match(await preview.innerText(), /first/);
    assert.doesNotMatch(await preview.innerText(), /Not imported/);
    console.log('PASS: mobile data cleaning, CSV download and first-sheet XLSX import');
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
