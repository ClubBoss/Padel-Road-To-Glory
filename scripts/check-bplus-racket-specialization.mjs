// Bounded native causal_v4 comparator. No game/runtime or save mutation.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,deltaFrontier,deltaRival,effectiveAxes,inviteDeltaTrial,selectDeltaSide,DELTA_PERKS,deltaTechniqueRank} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {archiveTier,archiveModel,archiveBonus,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel,ARCHIVE_MODELS} from '../src/experimental/bplus/archive';
import {rpgMatchInput} from '../src/experimental/v10i/rpg';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
const baseline='c4df2ce89633bb9111da623c8f2854dcc64a6a0d';
const axes=['power','agility','control'],plans=['balanced','net_pressure','patient_defense'];
const profile={A:{power:.90,agility:.25,control:.85},B:{power:1.05,agility:.25,control:.70},C:{power:.75,agility:.25,control:1.00}};
const seedBase=1796700000800,seedStep=7919,perSplit=64,fixtureLimit=6,maxSets=48;
const seedPrefix={discovery:'racket-spec-v1:discovery:',holdout:'racket-spec-v1:holdout:'};
const stages=[{id:'early',eligible:s=>s.cleared<=1},{id:'mid',eligible:s=>s.cleared===2},{id:'late',eligible:s=>s.cleared>=3}];
const round=x=>Math.round(x*100)/100;
const total=x=>axes.reduce((n,k)=>n+x[k],0);
const sport={kind:'sport'};
const fixtures=new Map(),fixtureRuns=[];
function equipBest(s){
 for(const id of s.archive.owned){const m=archiveModel(id),old=s.archive.equipped[m.slot];if(!old||total(m.bonus)>total(archiveModel(old).bonus))s=equipArchiveModel(s,id,s.archive.revision);}
 return s;
}
function chooseFixture(s,n){
 if(!s.archive.equipped.racket)return;
 for(const stage of stages)if(!fixtures.has(stage.id)&&stage.eligible(s)){const raw=serializeDelta(s);assert.ok(deserializeDelta(raw));fixtures.set(stage.id,{s,n,raw});}
}
for(let n=0;n<fixtureLimit&&fixtures.size<stages.length;n++){
 let s=createArchiveCareer(seedBase+n*seedStep,'sport-stable');
 for(let i=0;i<maxSets&&fixtures.size<stages.length;i++){
  const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];
  s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
  const champion=canPlayChampion(s);const draft=prepareDeltaMatch(s,champion,'balanced',s.cleared===4&&champion?'glass':undefined);
  assert.ok(draft.draft);s=settleDeltaMatch(lockDeltaTactic(draft,'balanced'),'balanced');assert.equal(s.matchSeq,i+1);
  s=equipBest(s);const tier=archiveTier(s.cleared);
  if(archivePurchaseAllowed(s,tier,sport,s.archive.revision))s=equipBest(buyArchiveCase(s,tier,sport,s.archive.revision));
  chooseFixture(s,n);
 }
 fixtureRuns.push({n,seed:seedBase+n*seedStep,sets:s.matchSeq,cleared:s.cleared});
}
assert.equal(fixtures.size,stages.length,'Missing earned racket checkpoint');
function nativeAthlete(s,axesValue){
 const perk=s.equipped?DELTA_PERKS[s.equipped]:undefined;
 const baselineMastery={...s.athlete.perkMastery};
 if(!perk)for(const axis of s.learned){const id=DELTA_PERKS[axis];if(s.athlete.loadout.equippedPerkIds.includes(id))baselineMastery[id]={level:1,xp:0};}
 return {...s.athlete,axes:axesValue,selectedPartnerId:s.trialPartner||s.athlete.selectedPartnerId,
  readiness:{energy:80,nutrition:80,morale:80,fatigue:0},
  loadout:perk?{...s.athlete.loadout,equippedPerkIds:[perk]}:s.rpg?{...s.athlete.loadout,equippedPerkIds:[]}:s.athlete.loadout,
  perkMastery:perk?{...s.athlete.perkMastery,[perk]:deltaTechniqueRank(s,s.equipped)}:baselineMastery};
}
function projection(s,p){
 const id=s.archive.equipped.racket,m=archiveModel(id),scale=m.bonus.power/.90;
 const bonus=archiveBonus(s.archive.equipped);
 const values=Object.fromEntries(axes.map(k=>[k,round(s.athlete.axes[k]+bonus[k]+(s.preparedAxis===k?.8:0)+(profile[p][k]-profile.A[k])*scale)]));
 return {axes:values,scale,rawBudget:total(profile[p])*scale,nominalDelta:Object.fromEntries(axes.map(k=>[k,(profile[p][k]-profile.A[k])*scale]))};
}
function native(s,rival,plan,seed,p){
 const a=nativeAthlete(s,projection(s,p).axes);
 return simulatePracticeMatch(a,seed,rival,plan,plan,true,s.development&&s.equipped?{perkId:DELTA_PERKS[s.equipped],baseAxis:s.athlete.axes[s.equipped]}:undefined,
  Boolean(s.world&&(!s.world.integrated||s.world.finishImportedSeries)),s.sportingEngine,undefined,rpgMatchInput(s));
}
function stats(m){
 const n=m.events.length,won=m.events.filter(e=>e.winningPair==='player_pair').length;
 const events={};for(const e of m.events){const key=e.causalExchange?.action??e.shotType;const actor=e.causalExchange?.actor??'none';const k=key+':'+actor;const a=events[k]??=[0,0];a[0]++;a[1]+=Number(e.winningPair==='player_pair');}
 return {win:Number(m.winner==='player_pair'),games:[m.finalScore.gamesPlayer,m.finalScore.gamesOpponent],points:[won,n],share:won/n,errors:m.events.filter(e=>e.shotType==='unforced_error'&&e.winningPair==='opponent_pair').length,events};
}
function paired(rows,left,right,metric='share'){
 const v=rows.map(r=>r[left][metric]-r[right][metric]);const mean=v.reduce((a,b)=>a+b,0)/v.length;
 const sd=Math.sqrt(v.reduce((s,x)=>s+(x-mean)**2,0)/Math.max(1,v.length-1));const margin=1.96*sd/Math.sqrt(v.length);
 return {n:v.length,mean,ci95:[mean-margin,mean+margin],positive:v.filter(x=>x>0).length,negative:v.filter(x=>x<0).length,ties:v.filter(x=>x===0).length};
}
function summarize(rows){
 const p={};for(const key of Object.keys(profile)){const k=rows.map(r=>r[key]);const events={};for(const x of k)for(const [id,[n,w]] of Object.entries(x.events)){const y=events[id]??=[0,0];y[0]+=n;y[1]+=w;}
 p[key]={wins:k.reduce((a,b)=>a+b.win,0),meanPointShare:k.reduce((a,b)=>a+b.share,0)/k.length,points:k.reduce((a,b)=>[a[0]+b.points[0],a[1]+b.points[1]],[0,0]),errors:k.reduce((a,b)=>a+b.errors,0),events};}
 return {profiles:p,BA:paired(rows,'B','A'),CA:paired(rows,'C','A'),BC:paired(rows,'B','C'),winBA:paired(rows,'B','A','win'),winCA:paired(rows,'C','A','win'),winBC:paired(rows,'B','C','win')};
}
const contexts=[],raw=[],fixtureSummary=[],snapshots={};let parity=0;
for(const [stage,{s,n,raw:save}] of fixtures){
 snapshots[stage]=save;
 const racket=s.archive.equipped.racket;
 fixtureSummary.push({stage,n,seed:s.athlete.createdAtMs,seq:s.matchSeq,cleared:s.cleared,racket,otherGear:s.archive.equipped,permanent:s.athlete.axes,prepared:s.preparedAxis??null,pp:s.archive.ppHalf/2,owned:s.archive.owned,profiles:Object.fromEntries(Object.keys(profile).map(p=>[p,projection(s,p)]))});
 const partners=[{id:s.athlete.selectedPartnerId,side:s.athlete.preferredSide}];
 if(s.cleared>=1)partners.push({id:'partner_sofia',side:'left'});
 if(s.cleared>=2)partners.push({id:'partner_lucas',side:'left'});
 // At most two roles per fixture except late, where all three are included.
 const roles=stage==='early'?partners.slice(0,1):stage==='mid'?partners.slice(0,2):partners;
 for(const role of roles){
  let q=s;if(role.id!==s.athlete.selectedPartnerId){q=inviteDeltaTrial(s,role.id);assert.equal(q.trialPartner,role.id);q=selectDeltaSide(q,role.side);}
  assert.ok(deserializeDelta(serializeDelta(q)),'legal partner/side context');
  for(const rivalDef of deltaFrontier(q).ordinaryRivals)for(const plan of plans){
   const rival=deltaRival(q,false,'club',undefined,false,rivalDef.name);
   const context=stage+'|'+role.id+'|'+rival.name+'|'+plan;
   const nativeDraft=prepareDeltaMatch(q,false,plan,undefined,false,rival.name).draft;assert.ok(nativeDraft);
   assert.deepEqual(projection(q,'A').axes,effectiveAxes(q));
   const actual=native(q,rival,plan,q.athlete.createdAtMs+':delta:'+(q.matchSeq+1),'A');
   assert.deepEqual(actual,nativeDraft.choices[plan]);parity++;
   const p=Object.fromEntries(Object.keys(profile).map(p=>[p,projection(q,p)]));
   for(const key of ['B','C']){assert.ok(Math.abs(p[key].rawBudget-p.A.rawBudget)<1e-9);assert.equal(p[key].axes.agility,p.A.axes.agility);}
   contexts.push({context,stage,role:role.id,partnerArchetype:PARTNERS_CATALOG[role.id].archetype,side:q.athlete.preferredSide,rival:rival.name,style:rivalDef.style,rivalAxes:rival.axes,plan,profiles:p});
   for(const split of Object.keys(seedPrefix))for(let i=0;i<perSplit;i++){
    const seed=seedPrefix[split]+context+':'+i;
    const row={context,stage,role:role.id,plan,rival:rival.name,split,i,seed};
    for(const key of Object.keys(profile))row[key]=stats(native(q,rival,plan,seed,key));
    raw.push(row);
   }
  }
 }
}
const cellSummary=contexts.map(c=>({...c,splits:Object.fromEntries(Object.keys(seedPrefix).map(split=>[split,summarize(raw.filter(r=>r.context===c.context&&r.split===split))]))}));
const pooled=Object.fromEntries(Object.keys(seedPrefix).map(split=>[split,summarize(raw.filter(r=>r.split===split))]));
const groupSummary=[];for(const group of ['stage','role','plan'])for(const value of new Set(raw.map(r=>r[group])))groupSummary.push({group,value,splits:Object.fromEntries(Object.keys(seedPrefix).map(split=>[split,summarize(raw.filter(r=>r[group]===value&&r.split===split))]))});
// Predeclared practical threshold: paired average point share >=0.75pp, same direction
// in both splits, positive lower 95% normal approximation on holdout. A profile
// must also beat A in its niche in both splits; don't promote isolated seed/cell wins.
const threshold=.0075;
function qualifies(s,left){const key=left==='B'?'BA':'CA',sign=left==='B'?1:-1;
 const d=s.discovery,h=s.holdout;return sign*d.BC.mean>=threshold&&sign*h.BC.mean>=threshold&&(sign===1?h.BC.ci95[0]>0:h.BC.ci95[1]<0)&&d[key].mean>=threshold&&h[key].mean>=threshold&&h[key].ci95[0]>0;}
const niches={B:groupSummary.filter(g=>qualifies(g.splits,'B')).map(g=>[g.group,g.value]),C:groupSummary.filter(g=>qualifies(g.splits,'C')).map(g=>[g.group,g.value])};
const cellSigns={B:cellSummary.filter(g=>g.splits.discovery.BC.mean>0&&g.splits.holdout.BC.mean>0).length,C:cellSummary.filter(g=>g.splits.discovery.BC.mean<0&&g.splits.holdout.BC.mean<0).length};
const models=ARCHIVE_MODELS.filter(m=>m.slot==='racket').map(m=>({id:m.id,tier:m.tier,grade:m.grade,scale:m.bonus.power/.9,variants:Object.fromEntries(Object.keys(profile).map(p=>[p,Object.fromEntries(axes.map(k=>[k,round(profile[p][k]*m.bonus.power/.9)]))]))}));
const grades=['common','rare','epic','legendary'],vertical=[];
for(const m of models)for(const next of models.filter(x=>x.tier===m.tier&&grades.indexOf(x.grade)===grades.indexOf(m.grade)+1))for(const a of Object.keys(profile))for(const b of Object.keys(profile)){
 const old=m.variants[a],newer=next.variants[b];vertical.push({old:m.id,newer:next.id,a,b,nominalGain:2*(next.scale-m.scale),roundedGain:total(newer)-total(old),axisLoss:axes.filter(k=>newer[k]<old[k])});}
const overlaps=[];for(const old of models)for(const newer of models.filter(m=>m.tier===old.tier+1&&m.grade==='common'))if(old.scale+1e-9>=newer.scale)overlaps.push({old:old.id,newer:newer.id,oldScale:old.scale,newScale:newer.scale});
const result={baseline,head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),source:['src/experimental/w19/deltaEngine.ts','src/core/match/practiceMatch.ts','src/experimental/bplus/archive.ts'],seedBase,seedStep,seedPrefix,perSplit,fixtureLimit,maxSets,profile,threshold,method:'Native earned fixtures; exact native baseline prepareDeltaMatch parity at every context; hypothetical disposable effective-axis projection only, no settlement or ownership mutation; distinct discovery/holdout seeds; ordinary opponents, no champions.',fixtureRuns,fixtureSummary,contexts:contexts.length,matchedRows:raw.length,nativeSets:raw.length*3,parity,pooled,groupSummary,cellSummary,niches,cellSigns,vertical,overlaps,limitations:['One earned checkpoint per stage; role/side varied legally but no causal attribution to partner alone.','No champion or full career outcome comparison; no human preference or retention evidence.','Normal approximation intervals descriptive, no multiple testing correction; promote only stable group-level contextual advantages.','No runtime catalogue assignment or save changes.']};
const dir='docs/evidence/bplus-racket-specialization';mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/summary.json',JSON.stringify(result,null,2)+'\n');writeFileSync(dir+'/raw.json',JSON.stringify(raw)+'\n');writeFileSync(dir+'/fixtures.json',JSON.stringify(snapshots)+'\n');
const compact=x=>({profiles:Object.fromEntries(Object.entries(x.profiles).map(([k,v])=>[k,{wins:v.wins,meanPointShare:v.meanPointShare,errors:v.errors,events:v.events}])),BA:x.BA,CA:x.CA,BC:x.BC,winBA:x.winBA,winCA:x.winCA,winBC:x.winBC});
console.log('RACKET_SCREEN '+JSON.stringify({baseline,head:result.head,fixtureRuns,fixtureSummary,contexts:result.contexts,matchedRows:result.matchedRows,nativeSets:result.nativeSets,parity,pooled:Object.fromEntries(Object.entries(pooled).map(([k,v])=>[k,compact(v)])),groups:groupSummary.map(g=>({group:g.group,value:g.value,splits:Object.fromEntries(Object.entries(g.splits).map(([k,v])=>[k,{BA:v.BA,CA:v.CA,BC:v.BC,winBC:v.winBC}]))})),niches,cellSigns,vertical:{comparisons:vertical.length,axisLoss:vertical.filter(v=>v.axisLoss.length).length,nominalLoss:vertical.filter(v=>v.nominalGain<=0).length,roundedLoss:vertical.filter(v=>v.roundedGain<=0).length},overlaps}));
