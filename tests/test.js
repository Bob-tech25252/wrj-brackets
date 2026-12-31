const assert=require('node:assert/strict'), WJR=require('../docs/bracket.js'), fs=require('fs'),vm=require('vm');
const seeds=[['A1','USA',2],['A2','FIN',4],['A3','SWE',5],['A4','SVK',8],['B1','CAN',1],['B2','CZE',3],['B3','SUI',6],['B4','LAT',7]].map(([slot,team,rank])=>({slot,team,rank}));
assert.deepEqual(WJR.qfPairs(seeds),[['USA','LAT'],['FIN','SUI'],['CAN','SVK'],['CZE','SWE']]);
const p={qf:['USA','FIN','CAN','SWE'],sf:['CAN','USA'],gold:'CAN',bronze:'FIN'};
assert.deepEqual(WJR.sfPairs(seeds,p.qf),[['CAN','SWE'],['USA','FIN']]);
assert.deepEqual(WJR.medalPairs(seeds,p.qf,p.sf),{gold:['CAN','USA'],bronze:['SWE','FIN']});
assert.deepEqual(WJR.validate(seeds,p),p);assert.equal(WJR.score(p,p).total,28);
assert.equal(WJR.score(p,{qf:['USA','','',''],sf:['',''],gold:'',bronze:''}).total,2);
assert.equal(WJR.score(p,{qf:['USA','FIN','CAN','SWE'],sf:['USA','CAN'],gold:'CAN',bronze:'FIN'}).total,28);
assert.throws(()=>WJR.validate(seeds,{...p,gold:'LAT'}));assert.throws(()=>WJR.sfPairs(seeds,['USA','FIN','CAN','CAN']));assert.throws(()=>WJR.validateResults(seeds,{qf:['','','',''],sf:['CAN',''],gold:'',bronze:''}));assert.throws(()=>WJR.seedMap(seeds.map((x,i)=>i===0?{...x,rank:4}:x)));
const r=WJR.revision(seeds);assert.equal(r,WJR.revision(seeds.slice().reverse()));assert.notEqual(r,WJR.revision(seeds.map((x,i)=>i===0?{...x,team:'GER'}:x)));
assert.equal(fs.readFileSync(__dirname+'/../docs/bracket.js','utf8'),fs.readFileSync(__dirname+'/../apps-script/BracketCore.gs','utf8'));
new vm.Script(fs.readFileSync(__dirname+'/../apps-script/Code.gs','utf8'));
console.log('PASS: seed validation, reseeding, medal selection, scoring, partial results, invalid input, revision stability and shared rules.');
// Exercise the Apps Script entrypoint against in-memory Sheet, locks and HTML services.
let cfg=[['CONFIRMED','TRUE'],['OPEN','TRUE'],['DEADLINE_UTC','2027-01-02T17:45:00Z'],['GITHUB_URL','https://example.github.io/wjr/'],['ENTRY_CODE','hockey']];
let records=[],results=Array(8).fill('').map(x=>[x]),clock=Date.parse('2027-01-01T12:00:00Z');
const sheet=(matrix)=>({getRange:()=>({getDisplayValues:()=>matrix,getValues:()=>matrix}),getLastRow:()=>matrix.length+1,appendRow:r=>matrix.push(r)});
const sheets={'WJR Settings':sheet(cfg),'WJR Seeds':sheet(seeds.map(x=>[x.slot,x.team,x.rank])),'WJR Results':sheet(results),'WJR Entries':sheet(records)};
class FakeDate extends Date { static now(){return clock;} constructor(...a){super(...(a.length?a:[clock]));} }
const context={Date:FakeDate,PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'sheet'})},SpreadsheetApp:{openById:()=>({getSheetByName:n=>sheets[n]}),flush:()=>{}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},Utilities:{getUuid:()=> 'receipt'},HtmlService:{createHtmlOutput:h=>({setTitle:()=>h})},ContentService:{createTextOutput:t=>({setMimeType:()=>t}),MimeType:{JSON:'json',JAVASCRIPT:'js'}}};
vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/../apps-script/BracketCore.gs','utf8')+'\n'+fs.readFileSync(__dirname+'/../apps-script/Code.gs','utf8'),context);
const submit=(over={})=>context.doPost({parameter:{nickname:'Player1',entryCode:'hockey',revision:r,picks:JSON.stringify(p),...over}});
assert.match(submit({entryCode:'wrong'}),/Incorrect entry code/);
assert.match(submit({revision:'old'}),/Seedings changed/);
assert.match(submit({nickname:'=1'}),/Nickname must/);
assert.match(submit({picks:JSON.stringify({...p,gold:'LAT'})}),/Choose valid gold/);
assert.match(submit(),/Bracket submitted/);assert.equal(records.length,1);
assert.match(submit(),/Already submitted/);assert.equal(records.length,1);
assert.match(submit({picks:JSON.stringify({...p,gold:'USA'})}),/already submitted/);
let pub=JSON.parse(context.doGet({parameter:{}}));assert.equal(pub.entries,1);assert.equal(pub.leaderboard.length,0);assert(!JSON.stringify(pub).includes('hockey'));
clock=Date.parse('2027-01-02T17:46:00Z');assert.match(submit({nickname:'Player2'}),/Entries are closed/);
pub=JSON.parse(context.doGet({parameter:{}}));assert.equal(pub.leaderboard.length,1);
p.qf.concat(p.sf,p.gold,p.bronze).forEach((x,i)=>results[i][0]=x);
pub=JSON.parse(context.doGet({parameter:{}}));assert.equal(pub.leaderboard[0].total,28);
assert.match(context.doGet({parameter:{callback:'wjrCallback123_1'}}),/^wjrCallback123_1\(/);
assert.match(context.doGet({parameter:{callback:'alert(1)'}}),/^\{/);
console.log('PASS: server submission, invite code, duplicate entry, invalid bracket/revision, deadline, privacy, leaderboard and callback validation (mock Sheet).');
// Minimal DOM fixture exercises client pick flow without a browser dependency.
class Element {constructor(){this.children=[];this.disabled=false;this.hidden=false;this.textContent='';}appendChild(x){this.children.push(x)}append(x){this.appendChild(x)}replaceChildren(){this.children=[]}setAttribute(){}addEventListener(name,fn){this[name]=fn;} }
let elements={};let storage={};const dom={document:{getElementById:id=>elements[id]||(elements[id]=new Element()),createElement:()=>new Element()},window:{WJR_CONFIG:{backendUrl:''}},WJR,localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},Date:FakeDate,console};vm.createContext(dom);vm.runInContext(fs.readFileSync(__dirname+'/../docs/app.js','utf8'),dom);
function choose(section,match,team){const button=elements[section].children[match].children.find(x=>x.textContent.endsWith('· '+team));assert(button,team);button.click();}
['USA','FIN','CAN','SWE'].forEach((t,i)=>choose('qf',i,t));choose('sf',0,'CAN');choose('sf',1,'USA');choose('medal',0,'CAN');choose('medal',1,'FIN');
assert.equal(elements.champ.textContent,'Canada');assert.match(elements.progress.textContent,/8 of 8/);assert(elements.send.disabled);
elements.reset.onclick();assert.match(elements.progress.textContent,/0 of 8/);
console.log('PASS: simulated DOM client selection flow, result display, demo lock and reset.');
