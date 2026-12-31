/* Bind to a NEW private Google Sheet. Run setup() once before deploying. */
var HARD_CLOSE='2027-01-02T18:00:00Z';
var DEFAULT_SEEDS=[['A1','USA',2],['A2','FIN',4],['A3','SWE',5],['A4','SVK',8],['B1','CAN',1],['B2','CZE',3],['B3','SUI',6],['B4','LAT',7]];
function setup(){
  var ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss)throw Error('Run setup from a sheet-bound Apps Script editor.');
  PropertiesService.getScriptProperties().setProperty('WJR_SHEET_ID',ss.getId());
  function init(name,rows){var sh=ss.getSheetByName(name)||ss.insertSheet(name);if(sh.getLastRow()===0){sh.getRange(1,1,rows.length,rows[0].length).setValues(rows);sh.setFrozenRows(1);sh.getRange(1,1,1,rows[0].length).setBackground('#132c40').setFontColor('#fff').setFontWeight('bold');sh.autoResizeColumns(1,rows[0].length);}return sh;}
  var settings=init('WJR Settings',[['Key','Value','Instructions'],['CONFIRMED','FALSE','Set TRUE only after final preliminary rankings verified'],['OPEN','FALSE','Set TRUE to accept entries; deadline and confirmed status still enforced'],['DEADLINE_UTC','2027-01-02T17:45:00Z','ISO UTC; hard maximum first QF at 18:00 UTC'],['GITHUB_URL','','Full GitHub Pages URL. Required for accepting entries.'],['ENTRY_CODE','','Optional private invite code (blank = open to anyone)']]);
  // Preserve ISO text and entry codes, including leading zeroes.
  settings.getRange('B2:B6').setNumberFormat('@');
  init('WJR Seeds',[['Slot','Team code','Combined rank (1-8)']].concat(DEFAULT_SEEDS));
  init('WJR Results',[['Round','Winner code'],['QF A1/B4',''],['QF A2/B3',''],['QF B1/A4',''],['QF B2/A3',''],['SF highest/lowest',''],['SF second/third',''],['Gold',''],['Bronze','']]);
  init('WJR Entries',[['Timestamp UTC','Receipt','Nickname','Nickname key','Seed revision','QF1','QF2','QF3','QF4','SF1','SF2','Gold','Bronze']]);
  return 'Ready. Finalize Settings and Seeds before opening.';
}
function book(){var id=PropertiesService.getScriptProperties().getProperty('WJR_SHEET_ID');if(!id)throw Error('Organizer has not run setup.');return SpreadsheetApp.openById(id);}
function state(ss){
  var rows=ss.getSheetByName('WJR Settings').getRange('A2:B6').getDisplayValues(), cfg={};rows.forEach(function(r){cfg[r[0]]=String(r[1]).trim();});
  var seeds=ss.getSheetByName('WJR Seeds').getRange('A2:C9').getValues().map(function(r){return {slot:String(r[0]).trim().toUpperCase(),team:String(r[1]).trim().toUpperCase(),rank:Number(r[2])};});
  var rev=WJR.revision(seeds);
  var v=ss.getSheetByName('WJR Results').getRange('B2:B9').getDisplayValues().map(function(r){return r[0].trim().toUpperCase();});
  var res=WJR.validateResults(seeds,{qf:v.slice(0,4),sf:v.slice(4,6),gold:v[6],bronze:v[7]});
  var date=Date.parse(cfg.DEADLINE_UTC);if(!Number.isFinite(date)||date>Date.parse(HARD_CLOSE))throw Error('Invalid deadline; use UTC before first quarterfinal.');
  var url=cfg.GITHUB_URL||'',validUrl=/^https:\/\/[A-Za-z0-9-]+\.github\.io(?:\/[A-Za-z0-9_.~\/-]*)?$/.test(url);
  var confirmed=cfg.CONFIRMED.toUpperCase()==='TRUE';
  // Results never coexist with open submissions.
  var started=[].concat(res.qf,res.sf,res.gold,res.bronze).some(Boolean);
  return {seeds:seeds,revision:rev,confirmed:confirmed,open:confirmed&&cfg.OPEN.toUpperCase()==='TRUE'&&Date.now()<date&&validUrl&&!started,deadline:new Date(date).toISOString(),results:res,url:validUrl?url:'',code:cfg.ENTRY_CODE||''};
}
function entryRows(ss){var sh=ss.getSheetByName('WJR Entries'),n=sh.getLastRow();return n<2?[]:sh.getRange(2,1,n-1,13).getValues();}
function publicState(ss){
  var s=state(ss),rows=entryRows(ss).filter(function(r){return r[4]===s.revision;}),leader=[];
  if(!s.open&&s.confirmed){
    rows.forEach(function(r){try{var p=WJR.validate(s.seeds,{qf:r.slice(5,9),sf:r.slice(9,11),gold:r[11],bronze:r[12]});var sc=WJR.score(p,s.results);sc.nickname=r[2];leader.push(sc);}catch(e){}});
    leader.sort(function(a,b){return b.total-a.total||a.nickname.localeCompare(b.nickname);});var rank=0,last=null;leader.forEach(function(x,i){if(x.total!==last){rank=i+1;last=x.total;}x.rank=rank;});
  }
  return {ok:true,seeds:s.seeds,revision:s.revision,confirmed:s.confirmed,open:s.open,deadline:s.deadline,requiresCode:!!s.code,results:s.results,entries:rows.length,leaderboard:leader,serverTime:new Date().toISOString()};
}
function doGet(e){
  var result;try{result=publicState(book());}catch(err){result={ok:false,error:'Organizer setup incomplete or result validation failed.'};}
  var cb=e&&e.parameter?e.parameter.callback:'',json=JSON.stringify(result);
  if(cb&&/^wjrCallback[0-9]+_[0-9]+$/.test(cb))return ContentService.createTextOutput(cb+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function response(title,message,url){return HtmlService.createHtmlOutput('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{background:#071018;color:#e6f8ff;font:16px system-ui;max-width:600px;margin:60px auto;padding:22px}h1{color:#59dbe2}a{display:inline-block;color:#fff;background:#b32d3d;padding:12px 20px;border-radius:8px;text-decoration:none}</style><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(message)+'</p>'+(url?'<a href="'+escapeHtml(url)+'" target="_top">Return to bracket</a>':'<p>Use your browser Back button to return.</p>')).setTitle(title);}
function doPost(e){
  var lk=LockService.getScriptLock(),locked=false,url='';
  try{
    locked=lk.tryLock(10000);if(!locked)throw Error('Server busy. Try again.');
    var ss=book(),s=state(ss);url=s.url;
    var p=e&&e.parameter||{};
    if(!s.open)throw Error('Entries are closed or not yet open.');
    if(String(p.revision)!==s.revision)throw Error('Seedings changed. Refresh the bracket and select again.');
    if(s.code&&String(p.entryCode||'')!==s.code)throw Error('Incorrect entry code.');
    var nick=String(p.nickname||'').trim();if(!/^[A-Za-z0-9][A-Za-z0-9_. -]{1,23}$/.test(nick))throw Error('Nickname must contain 2–24 allowed characters and start with a letter or number.');
    if(typeof p.picks!=='string'||p.picks.length>1000)throw Error('Invalid bracket payload.');
    var picks=WJR.validate(s.seeds,JSON.parse(p.picks));var key=nick.toLowerCase(),rows=entryRows(ss);var existing=rows.find(function(r){return r[3]===key&&r[4]===s.revision;});
    if(existing){
      var original={qf:existing.slice(5,9),sf:existing.slice(9,11),gold:existing[11],bronze:existing[12]};
      if(JSON.stringify(original)===JSON.stringify(picks))return response('Already submitted','Your original entry is saved. Receipt: '+existing[1],url);
      throw Error('That nickname already submitted a bracket. Choose a different nickname or ask the organizer.');
    }
    if(rows.length>=500)throw Error('Entry limit reached.');
    var receipt=Utilities.getUuid();
    ss.getSheetByName('WJR Entries').appendRow([new Date().toISOString(),receipt,nick,key,s.revision].concat(picks.qf,picks.sf,[picks.gold,picks.bronze]));
    SpreadsheetApp.flush();
    return response('Bracket submitted!','Thanks, '+nick+'. Your picks are locked. Receipt: '+receipt,url);
  }catch(err){
    var allowed=['Server busy. Try again.','Entries are closed or not yet open.','Seedings changed. Refresh the bracket and select again.','Incorrect entry code.','Nickname must contain 2–24 allowed characters and start with a letter or number.','Invalid bracket payload.','That nickname already submitted a bracket. Choose a different nickname or ask the organizer.','Entry limit reached.','Choose all four valid quarterfinal winners.','Choose both valid semifinal winners.','Choose valid gold and bronze winners.'];
    return response('Entry not submitted',allowed.includes(err.message)?err.message:'Invalid entry or organizer setup issue. Refresh and try again.',url);
  }finally{if(locked)lk.releaseLock();}
}
