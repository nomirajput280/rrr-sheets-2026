const { chromium } = require('playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const pg=await b.newPage({viewport:{width:1366,height:900}});await pg.goto(process.argv[2]);await pg.waitForTimeout(1200);
await pg.evaluate(()=>document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in')));await pg.waitForTimeout(800);
await pg.screenshot({path:process.argv[3],fullPage:true});
const m=await b.newPage({viewport:{width:390,height:844},isMobile:true});await m.goto(process.argv[2]);await m.waitForTimeout(1000);await m.screenshot({path:process.argv[3].replace('.png','-m.png')});
await b.close();})();
