const { chromium } = require('/workspace/rrr-sheets-2026/node_modules/playwright-core');
const fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const svg=fs.readFileSync('/workspace/rrr-sheets-2026/public/icons/logo.svg','utf8');
 for (const s of [16,32,48,64,128,180,192,256,512,1024]) {
  const p=await b.newPage({viewport:{width:s,height:s}});
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ','<svg width="'+s+'" height="'+s+'" ')}</body></html>`);
  await p.screenshot({path:`/workspace/rrr-sheets-2026/public/icons/icon-${s}.png`,omitBackground:true});
  await p.close();
 }
 // maskable: padded on solid bg
 const p=await b.newPage({viewport:{width:512,height:512}});
 await p.setContent(`<html><body style="margin:0;background:#2b5fb8;display:flex;align-items:center;justify-content:center;height:512px">${svg.replace('<svg ','<svg width="380" height="380" ')}</body></html>`);
 await p.screenshot({path:'/workspace/rrr-sheets-2026/public/icons/maskable-512.png'});
 await b.close();
})();
