import { HyperFormula } from 'hyperformula';
import { registerRRRFunctions } from '../../src/apps/sheets-functions.js';
if (process.argv[2]) registerRRRFunctions();
const data=[[1,'a',10],[2,'b',20],[3,'c',30],[4,'d',40]];
const tests=['=TEXTJOIN(",",TRUE,B1:B4)','=IFS(A1>5,"big",TRUE,"small")','=TOCOL(A1:B2)','=TAKE(A1:C4,2,-1)','=CHOOSECOLS(A1:C4,3,1)','=SORTBY(B1:B4,C1:C4,-1)','=FREQUENCY(C1:C4,{15,35})','=UNIQUE({1;1;2})','=SEQUENCE(3)','=FILTER(B1:B4,C1:C4>15)','=WRAPROWS(C1:C4,2)','=TREND(C1:C4,A1:A4,A1:A2)','=EXPAND(A1:A2,3,2,0)','=RANDARRAY(2,2)'];
for (const t of tests){const hf=HyperFormula.buildFromArray([...data.map(r=>[...r,null,null,t])],{licenseKey:'gpl-v3'});const v=hf.getSheetValues(0).map(r=>r.slice(5,8));console.log(t.padEnd(32),JSON.stringify(v.map(r=>r.map(x=>x?.value??x))).slice(0,120));hf.destroy();}
