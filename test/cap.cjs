const { chromium } = require('playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const pg=await b.newPage();
await pg.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true};});await pg.goto('http://localhost:8788/');await pg.waitForTimeout(2500);console.log('native redirect ->',pg.url(), await pg.locator('.launch').count());
const p2=await b.newPage();await p2.goto('http://localhost:8788/#/sheets');await p2.waitForTimeout(2500);console.log('hash redirect ->',p2.url());await b.close();})();
