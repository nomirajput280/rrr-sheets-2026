import { HyperFormula } from 'hyperformula';
import { registerRRRFunctions } from '/workspace/rrr-sheets-2026/src/apps/sheets-functions.js';
registerRRRFunctions();
const data=[[1,'a',10],[2,'b',20],[3,'c',30],[4,'d',40]];
const tests=['=CONCAT(B1:B4,"x")','=TEXTBEFORE("a-b-c","-")','=TEXTAFTER("a-b-c","-",2)','=XMATCH("c",B1:B4)','=AVERAGEIFS(C1:C4,A1:A4,">2")','=RANK.EQ(30,C1:C4)','=MODE.SNGL(1,2,2,3)','=CONVERT(1,"mi","km")','=CONVERT(100,"C","F")','=FORECAST(5,C1:C4,A1:A4)','=DOLLAR(1234.5)','=FIXED(1234.567,1)','=TOCOL(A1:B2)','=TAKE(A1:C4,2,-1)','=DROP(A1:C4,3)','=CHOOSECOLS(A1:C4,3,1)','=SORTBY(B1:B4,C1:C4,-1)','=FREQUENCY(C1:C4,{15,35})','=XLOOKUP("b",B1:B4,C1:C4)','=TEXTJOIN(",",TRUE,B1:B4)','=IFS(A1>5,"big",TRUE,"small")','=SWITCH(2,1,"one",2,"two")','=UNIQUE({1;1;2})','=SEQUENCE(3)','=FILTER(B1:B4,C1:C4>15)','=SORT(C1:C4,1,-1)','=WRAPROWS(C1:C4,2)','=LOOKUP(2.5,A1:A4,B1:B4)','=PERMUT(5,2)','=TYPE("x")','=NUMBERVALUE("1.234,5",",",".")','=TREND(C1:C4,A1:A4,A1:A2)','=KURT(1,2,3,4,10)','=TRIMMEAN(C1:C4,0.5)','=PERCENTRANK(C1:C4,20)'];
const sheet=data.map(r=>[...r]); tests.forEach((t,i)=>{(sheet[i]||(sheet[i]=[]))[5]=t});
const hf=HyperFormula.buildFromArray(sheet,{licenseKey:'gpl-v3'});
tests.forEach((t,i)=>{const v=hf.getCellValue({sheet:0,row:i,col:5});const n=hf.getCellValue({sheet:0,row:i+1,col:5});console.log(t.padEnd(36),JSON.stringify(v?.value??v))});
console.log('total functions', HyperFormula.getRegisteredFunctionNames('enGB').length);
