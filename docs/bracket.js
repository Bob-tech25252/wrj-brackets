/* Shared deterministic rules. Copy unchanged as BracketCore.gs. */
var WJR = (function () {
  'use strict';
  var slots = ['A1','A2','A3','A4','B1','B2','B3','B4'];
  var pairs = [['A1','B4'],['A2','B3'],['B1','A4'],['B2','A3']];
  var teams = {CAN:'Canada',USA:'United States',SWE:'Sweden',FIN:'Finland',CZE:'Czechia',SVK:'Slovakia',SUI:'Switzerland',LAT:'Latvia',GER:'Germany',NOR:'Norway'};
  var groups = {A:['USA','SWE','FIN','SVK','GER'],B:['CAN','CZE','SUI','LAT','NOR']};
  function seedMap(seeds) {
    if (!Array.isArray(seeds)||seeds.length!==8) throw Error('Eight seeds required.');
    var m={}, seen={}, ranks={};
    seeds.forEach(function(s){
      var r=Number(s.rank);
      if(!slots.includes(s.slot)||m[s.slot]||!groups[s.slot[0]].includes(s.team)||seen[s.team]||!Number.isInteger(r)||r<1||r>8||ranks[r]||Math.ceil(r/2)!==Number(s.slot[1])) throw Error('Invalid or duplicate seed: '+s.slot);
      m[s.slot]={slot:s.slot,team:s.team,rank:r};seen[s.team]=true;ranks[r]=true;
    });
    return m;
  }
  function revision(seeds){var m=seedMap(seeds);return slots.map(function(s){return s+':'+m[s].team+':'+m[s].rank;}).join('|');}
  function qfPairs(seeds){var m=seedMap(seeds);return pairs.map(function(p){return p.map(function(s){return m[s].team;});});}
  function sfPairs(seeds, qf) {
    var r={};seeds.forEach(function(s){r[s.team]=Number(s.rank);});
    var p=qfPairs(seeds);
    if(!Array.isArray(qf)||qf.length!==4||!qf.every(function(t,i){return p[i].includes(t);}))throw Error('Choose all four valid quarterfinal winners.');
    var sorted=qf.slice().sort(function(a,b){return r[a]-r[b];});
    return [[sorted[0],sorted[3]],[sorted[1],sorted[2]]];
  }
  function medalPairs(seeds,qf,sf){
    var p=sfPairs(seeds,qf);
    if(!Array.isArray(sf)||sf.length!==2||!sf.every(function(t,i){return p[i].includes(t);}))throw Error('Choose both valid semifinal winners.');
    return {gold:sf.slice(),bronze:p.map(function(x,i){return x.find(function(t){return t!==sf[i];});})};
  }
  function validate(seeds,picks){
    if(!picks||typeof picks!=='object')throw Error('Missing bracket.');
    var p=medalPairs(seeds,picks.qf,picks.sf);
    if(!p.gold.includes(picks.gold)||!p.bronze.includes(picks.bronze))throw Error('Choose valid gold and bronze winners.');
    return {qf:picks.qf.slice(),sf:picks.sf.slice(),gold:picks.gold,bronze:picks.bronze};
  }
  function validateResults(seeds,res){
    var q=qfPairs(seeds);
    res.qf.forEach(function(t,i){if(t&&!q[i].includes(t))throw Error('Invalid quarterfinal result '+(i+1));});
    if(res.sf.some(Boolean)){
      var sf=sfPairs(seeds,res.qf);
      res.sf.forEach(function(t,i){if(t&&!sf[i].includes(t))throw Error('Invalid semifinal result '+(i+1));});
    }
    if(res.gold||res.bronze){
      var med=medalPairs(seeds,res.qf,res.sf);
      if(res.gold&&!med.gold.includes(res.gold)||res.bronze&&!med.bronze.includes(res.bronze))throw Error('Invalid medal result.');
    }
    return res;
  }
  function score(picks,res){
    var q=picks.qf.reduce(function(n,t,i){return n+(res.qf[i]===t?2:0);},0);
    // Score actual finalists by team, not by predicted semifinal slot: reseeding can change matchups.
    var s=picks.sf.reduce(function(n,t){return n+(res.sf.includes(t)?4:0);},0);
    var g=res.gold&&picks.gold===res.gold?8:0,b=res.bronze&&picks.bronze===res.bronze?4:0;
    return {quarterfinals:q,semifinals:s,gold:g,bronze:b,total:q+s+g+b};
  }
  return {slots:slots,teams:teams,seedMap:seedMap,revision:revision,qfPairs:qfPairs,sfPairs:sfPairs,medalPairs:medalPairs,validate:validate,validateResults:validateResults,score:score};
}());
if(typeof module!=='undefined'&&module.exports)module.exports=WJR;
