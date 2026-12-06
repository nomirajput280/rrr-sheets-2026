const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const base = process.env.BASE || 'http://127.0.0.1:4174/';
const chrome = process.env.CHROME_BIN;

(async () => {
  const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--no-sandbox'] });
  try {
    const desktop = await browser.newPage({ viewport: { width: 1366, height: 900 } });
    const errors = [];
    desktop.on('pageerror', error => errors.push(error.message));
    // Exercise the old production CMS payload without modifying the live settings.
    await desktop.route('**/api/content', r => r.fulfill({ json: { manifest: { version: '2.0.0' } } }));
    await desktop.goto(base);
    await desktop.getByRole('heading', { level: 1, name: /Your work/ }).waitFor();
    const catalog = desktop.locator('.catalog-card');
    assert.equal(await catalog.count(), 13);
    const hrefs = await catalog.getByRole('link').evaluateAll(elements => elements.map(e => e.getAttribute('href')));
    assert.deepEqual(new Set(hrefs), new Set(['docs','sheets','slides','publisher','base','compare','clean','converter','developer','notes','outlook','ai-office','ai'].map(id => '/app.html#/' + id)));
    assert.equal(await desktop.locator('[data-ver]').textContent(), '3.0.0');
    const filter = desktop.getByRole('button', { name: 'Work with data' });
    await filter.click();
    assert.equal(await filter.getAttribute('aria-pressed'), 'true');
    assert.equal(await desktop.locator('.catalog-card:visible').count(), 5);
    await desktop.getByRole('button', { name: 'All apps' }).click();
    assert.equal(await desktop.locator('.catalog-card:visible').count(), 13);
    await desktop.getByText('Can I work offline?', { exact: true }).click();
    assert.equal(await desktop.locator('.faq details[open]').count(), 1);
    const screenshot = desktop.locator('.suite-window img');
    assert.ok(await screenshot.evaluate(img => img.complete && img.naturalWidth > 0));
    await desktop.goto(new URL('/download/', base).href);
    assert.equal(await desktop.locator('[data-ver]').textContent(), '3.0.0');
    assert.match(await desktop.getByRole('link', { name: /Download for Windows/ }).getAttribute('href'), /^\/api\/download\?platform=windows/);
    assert.match(await desktop.getByRole('link', { name: /Download AppImage/ }).getAttribute('href'), /^\/api\/download\?platform=linux/);
    assert.deepEqual(errors, []);
    console.log('PASS desktop catalog, routes, filter, FAQ, image, version and download CTAs');

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await mobile.goto(base);
    const menu = mobile.getByRole('button', { name: 'Menu' });
    await menu.click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    assert.ok(await mobile.getByRole('navigation', { name: 'Main' }).isVisible());
    await mobile.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await menu.click();
    await mobile.getByRole('navigation', { name: 'Main' }).getByRole('link', { name:'Apps', exact: true }).click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.ok(mobile.url().endsWith('#apps'));
    for (const width of [320, 390, 768, 851, 1024]) {
      await mobile.setViewportSize({ width, height: 844 });
      assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'overflow at viewport ' + width);
    }
    console.log('PASS mobile navigation, Escape handling and responsive widths 320–1024');

    const noScript = await browser.newPage({ javaScriptEnabled: false });
    await noScript.goto(base);
    assert.equal(await noScript.locator('.catalog-card:visible').count(), 13);
    assert.equal(await noScript.locator('.catalog-controls').isVisible(), false);
    console.log('PASS no-JavaScript catalog fallback');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
