import { HyperFormula } from 'hyperformula';
import { prepFormula } from '../../src/apps/fn-help.js';
import { registerRRRFunctions } from '../../src/apps/sheets-functions.js';
registerRRRFunctions();
const fs=['=TEXTJOIN(",",TRUE,A1:B1)','=LET(x,2,y,x+1,x*y)','=IF(TRUE,"TRUE","no")','=CONCAT(A1,B1)','=AND(TRUE,FALSE)','=LET(x,A1,x&"!")'];
const hf=HyperFormula.buildFromArray([['a','b',...fs.map(prepFormula)]],{licenseKey:'gpl-v3'});
console.log(fs.map(prepFormula)); console.log(hf.getSheetValues(0)[0].map(x=>x?.value??x));
