const { chromium } = require('playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const pg=await b.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>m.type()==='error'&&console.log('CON',m.text()));
for(const a of process.argv.slice(2)){await pg.goto('http://localhost:4173/#/'+a);await pg.waitForTimeout(2500);console.log(a,(await pg.locator('#view').innerHTML()).length);}
await b.close();})();
