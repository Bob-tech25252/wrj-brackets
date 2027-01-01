(function(){
'use strict';
const $=id=>document.getElementById(id), backend=String(window.WJR_CONFIG.backendUrl||'').trim();
const configured=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(backend);
const provisional=[['A1','USA',2],['A2','FIN',4],['A3','SWE',5],['A4','SVK',8],['B1','CAN',1],['B2','CZE',3],['B3','SUI',6],['B4','LAT',7]].map(([slot,team,rank])=>({slot,team,rank}));
let data=null, online=false,picks={qf:['','','',''],sf:['',''],gold:'',bronze:''},request=0;
const demo={seeds:provisional,revision:WJR.revision(provisional),confirmed:false,open:false,deadline:'2027-01-02T17:45:00Z',entries:0,results:{qf:['','','',''],sf:['',''],gold:'',bronze:''},leaderboard:[],demo:true};
function text(id,v){$(id).textContent=v}
function save(){try{localStorage.setItem('wjr2027:'+data.revision,JSON.stringify(picks));}catch(e){}}
function restore(d){let p;try{p=JSON.parse(localStorage.getItem('wjr2027:'+d.revision));}catch(e){} if(!p)return;try{const q=WJR.qfPairs(d.seeds);if(Array.isArray(p.qf)&&p.qf.length===4)picks.qf=p.qf.map((t,i)=>q[i].includes(t)?t:'');if(picks.qf.every(Boolean)){const s=WJR.sfPairs(d.seeds,picks.qf);if(Array.isArray(p.sf)&&p.sf.length===2)picks.sf=p.sf.map((t,i)=>s[i].includes(t)?t:'');if(picks.sf.every(Boolean)){const m=WJR.medalPairs(d.seeds,picks.qf,picks.sf);picks.gold=m.gold.includes(p.gold)?p.gold:'';picks.bronze=m.bronze.includes(p.bronze)?p.bronze:'';}}}catch(e){}}
function match(parent,label,teams,selected,onpick,actual){const div=document.createElement('div');div.className='match';const title=document.createElement('label');title.textContent=label;div.appendChild(title);if(!teams){const pl=document.createElement('div');pl.className='placeholder';pl.textContent='Complete the previous round first';div.appendChild(pl);}else{for(const team of teams){let b=document.createElement('button');b.type='button';b.className='team'+(selected===team?' selected':'')+(actual===team?' actual':'');b.setAttribute('aria-pressed',String(selected===team));b.textContent=(WJR.teams[team]||team)+' · '+team;b.addEventListener('click',()=>{onpick(team);save();render();});div.appendChild(b)}}parent.appendChild(div);}
function render(){
if(!data)return;
const q=$('qf'),s=$('sf'),m=$('medal');[q,s,m].forEach(x=>x.replaceChildren());const res=data.results||demo.results;
WJR.qfPairs(data.seeds).forEach((teams,i)=>match(q,['A1 • B4','A2 • B3','B1 • A4','B2 • A3'][i],teams,picks.qf[i],team=>{if(picks.qf[i]!==team){picks.qf[i]=team;picks.sf=['',''];picks.gold=picks.bronze='';}},res.qf[i]));
let semis=null,medals=null;
try{semis=WJR.sfPairs(data.seeds,picks.qf)}catch(e){}
for(let i=0;i<2;i++)match(s,i===0?'Highest vs lowest seed':'Second vs third seed',semis&&semis[i],picks.sf[i],team=>{if(picks.sf[i]!==team){picks.sf[i]=team;picks.gold=picks.bronze='';}},res.sf[i]);
try{medals=WJR.medalPairs(data.seeds,picks.qf,picks.sf)}catch(e){}
match(m,'Gold medal game',medals&&medals.gold,picks.gold,t=>picks.gold=t,res.gold);match(m,'Bronze medal game',medals&&medals.bronze,picks.bronze,t=>picks.bronze=t,res.bronze);
text('champ',picks.gold?WJR.teams[picks.gold]:'Not selected');text('silver',picks.gold&&medals?'SILVER: '+WJR.teams[medals.gold.find(t=>t!==picks.gold)]:'');
let count=picks.qf.filter(Boolean).length+picks.sf.filter(Boolean).length+Number(!!picks.gold)+Number(!!picks.bronze);text('progress',count+' of 8 picks complete.');
const deadline=Date.parse(data.deadline);const canSubmit=online&&data.confirmed&&data.open&&Date.now()<deadline;
$('send').disabled=!(canSubmit&&count===8);$('codewrap').hidden=!data.requiresCode;$('entryCode').required=!!data.requiresCode;
text('state',data.demo?'DEMO • NOT ACCEPTING ENTRIES':!online?'CONNECTION UNVERIFIED':canSubmit?'ENTRIES OPEN':'ENTRIES CLOSED');
const deadlineText=Number.isFinite(deadline)?new Date(deadline).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'not set';
text('notice',data.demo?'Preview uses provisional standings from Dec 31. Final seeds must be confirmed in the private admin sheet before entries open.':!online?'Connection unavailable. Picks remain on this device; refresh before attempting submission.':!data.confirmed?'Waiting for organizer to confirm final preliminary standings.':'Deadline (your device time): '+deadlineText+' · '+(canSubmit?'Entries open':'Entries locked')+' · '+data.entries+' submitted.');
text('sendhelp',canSubmit?'You will see a server confirmation after submitting.':'Live entries are not available right now.');
$('rows').replaceChildren();const rows=Array.isArray(data.leaderboard)?data.leaderboard:[];
if(!rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=7;td.textContent=data.demo?'Preview only — no live submissions':canSubmit?'Leaderboard appears when entries close.':'No published standings yet.';tr.append(td);$('rows').append(tr);}
for(const row of rows){let tr=document.createElement('tr');[row.rank,row.nickname,row.quarterfinals,row.semifinals,row.gold,row.bronze,row.total].forEach(v=>{let td=document.createElement('td');td.textContent=String(v);tr.append(td)});$('rows').append(tr);}
text('update',online?'Last synced '+new Date(data.serverTime).toLocaleString():'Offline preview');
}
function apply(d){if(!d||!d.ok)throw Error('Backend error');if(WJR.revision(d.seeds)!==d.revision)throw Error('Seed revision mismatch');if(!data||data.revision!==d.revision){picks={qf:['','','',''],sf:['',''],gold:'',bronze:''};restore(d);}data=d;online=true;render();}
async function refresh(){
 if(!configured){if(!data){data=demo;restore(data)}render();return;}
 const n=++request;
 const valid=d=>d&&d.ok&&WJR.revision(d.seeds)===d.revision;
 const issue=()=>{if(n!==request)return;online=false;if(!data){data=demo;restore(data)}render();text('notice','Could not connect to the submission server. Your picks remain on this page. Retry using Refresh, or open this link directly in your web browser. Submissions are disabled until the connection is verified.');};
 // Anonymous JSON works across origins; the published Apps Script responds with Access-Control-Allow-Origin: *.
 try{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
   try{
     const response=await fetch(backend+'?t='+Date.now(),{mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',signal:controller.signal});
     if(!response.ok)throw Error('HTTP '+response.status);
     const d=await response.json();
     if(n!==request)return;
     if(!valid(d))throw Error('Invalid backend response');
     apply(d);return;
   }finally{clearTimeout(timer);}
 }catch(err){if(n!==request)return;}
 // Older or restricted browsers may block fetch, so retain the existing JSONP method with a longer timeout.
 const cb='wjrCallback'+Date.now()+'_'+n;let script=document.createElement('script'),timeout,done=false;
 const finish=()=>{if(done)return false;done=true;clearTimeout(timeout);script.remove();delete window[cb];return true;};
 const fail=()=>{if(finish())issue();};
 window[cb]=d=>{if(!finish()||n!==request)return;try{if(!valid(d))throw Error('Invalid backend response');apply(d);}catch(e){issue();}};
 script.onerror=fail;timeout=setTimeout(fail,25000);
 script.src=backend+'?callback='+encodeURIComponent(cb)+'&t='+Date.now();document.head.appendChild(script);
}
$('reset').onclick=()=>{picks={qf:['','','',''],sf:['',''],gold:'',bronze:''};save();render();};
$('refresh').onclick=refresh;
$('submitform').onsubmit=e=>{if(!data||!online||!data.open||!data.confirmed||Date.now()>=Date.parse(data.deadline)||!configured){e.preventDefault();return;}try{$('payload').value=JSON.stringify(WJR.validate(data.seeds,picks));$('revision').value=data.revision;$('submitform').action=backend;$('send').disabled=true;text('sendhelp','Submitting — wait for your confirmation page.');}catch(err){e.preventDefault();text('sendhelp',err.message)}};
refresh();if(configured)setInterval(refresh,60000);
})();
