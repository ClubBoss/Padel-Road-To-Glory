// Bounded native sporting agency screen, research only. No runtime mutations.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,deltaFrontier,deltaRival,effectiveAxes,inviteDeltaTrial,DELTA_PERKS,deltaTechniqueRank} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {archiveTier,archiveModel,archiveBonus,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel} from '../src/experimental/bplus/archive';
import {rpgMatchInput} from '../src/experimental/v10i/rpg';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {worldRivalProfile} from '../src/experimental/v10d/rivals';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
const baseline='c4df2ce89633bb9111da623c8f2854dcc64a6a0d',seedBase=1796700000800,step=7919;
const axes=['power','agility','control'],plans=['balanced','net_pressure','patient_defense'],styles=['net_crushers','glass_retrievers','all_round'];
const styleNames={'net_crushers':'Inez & Dani','glass_retrievers':'Nora & Sam','all_round':'Mia & Leo'};
const splitSeeds={discovery:[31,32,33],holdout:[34,35,36]},stageTargets=[0,2,3],nMain=128,nSubset=64,maxCareer=48;
const thresholds={point:.01,win:.03,interaction:.01,alpha:.05};
const sum=x=>axes.reduce((n,k)=>n+x[k],0),round=x=>Math.round(x*100)/100;
const sport={kind:'sport'},fixtures=[],fixtureRaw={};
function equipBest(s){for(const id of s.archive.owned){const m=archiveModel(id),old=s.archive.equipped[m.slot];if(!old||sum(m.bonus)>sum(archiveModel(old).bonus))s=equipArchiveModel(s,id,s.archive.revision);}return s;}
for(const [split,ns] of Object.entries(splitSeeds))for(let i=0;i<ns.length;i++){
 const n=ns[i],target=stageTargets[i],seed=seedBase+n*step;
 let s=createArchiveCareer(seed,'sport-stable');
 for(let seq=0;seq<maxCareer;seq++){
  if(s.cleared===target&&canPlayChampion(s))break;
  const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];
  s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
  const d=prepareDeltaMatch(s,canPlayChampion(s),'balanced');assert.ok(d.draft);
  s=settleDeltaMatch(lockDeltaTactic(d,'balanced'),'balanced');assert.equal(s.matchSeq,seq+1);
  s=equipBest(s);const t=archiveTier(s.cleared);
  if(archivePurchaseAllowed(s,t,sport,s.archive.revision))s=equipBest(buyArchiveCase(s,t,sport,s.archive.revision));
 }
 assert.equal(s.cleared,target);assert.ok(canPlayChampion(s));const save=serializeDelta(s);assert.ok(deserializeDelta(save));
 const id=split+'-'+target;fixtureRaw[id]=save;fixtures.push({id,split,target,n,seed,s});
}
function athlete(s,champion=false){
 const perk=s.equipped?DELTA_PERKS[s.equipped]:undefined,mastery={...s.athlete.perkMastery};
 if(!perk)for(const axis of s.learned){const id=DELTA_PERKS[axis];if(s.athlete.loadout.equippedPerkIds.includes(id))mastery[id]={level:1,xp:0};}
 return {...s.athlete,axes:effectiveAxes(s),selectedPartnerId:!champion&&s.trialPartner?s.trialPartner:s.athlete.selectedPartnerId,readiness:{energy:80,nutrition:80,morale:80,fatigue:0},
  loadout:perk?{...s.athlete.loadout,equippedPerkIds:[perk]}:s.rpg?{...s.athlete.loadout,equippedPerkIds:[]}:s.athlete.loadout,
  perkMastery:perk?{...s.athlete.perkMastery,[perk]:deltaTechniqueRank(s,s.equipped)}:mastery};
}
function native(s,rival,initial,final,seed,champion=false,projection){
 return simulatePracticeMatch(projection?.athlete??athlete(s,champion),seed,rival,initial,final,true,s.development&&s.equipped?{perkId:DELTA_PERKS[s.equipped],baseAxis:s.athlete.axes[s.equipped]}:undefined,
  Boolean(s.world&&(!s.world.integrated||s.world.finishImportedSeries)),s.sportingEngine,undefined,projection?.rpg??rpgMatchInput(s));
}
const add=(obj,key,n=1)=>obj[key]=(obj[key]??0)+n;
const cutoff=m=>m.events.findIndex(e=>e.scoreAfter.gamesPlayer+e.scoreAfter.gamesOpponent===2)+1;
function stats(m,start=0){
 const ev=m.events.slice(start),points=ev.length,w=ev.filter(e=>e.winningPair==='player_pair').length;
 const counts={points,won:w,rallyStrokes:0,causal:0,errorsPlayer:0,errorsRival:0,longRallies:0};
 for(const e of ev){
  const x=e.causalExchange,net=x?.net;counts.rallyStrokes+=e.rallyLength;counts.longRallies+=Number(e.rallyLength>=6);
  add(counts,'terminal:'+e.shotType);if(e.shotType==='unforced_error')add(counts,e.winningPair==='opponent_pair'?'errorsPlayer':'errorsRival');
  if(!net)continue;counts.causal++;
  // Evaluated actions only (setup, steps); not illustrative closing reply.
  for(const st of [net.setup,...net.steps]){
   const pair=st.actor==='player_pair'?'P':'O',key=pair+':'+st.action;
   add(counts,pair+':actions');add(counts,key);if(st.roll.success)add(counts,key+':success');
   add(counts,key+':'+st.quality);if(st.before.net!==st.actor&&st.after.net===st.actor)add(counts,pair+':netGain');
   if(st.before.net===st.actor&&st.after.net!==st.actor)add(counts,pair+':netLoss');
   if(st.legal.includes('smash'))add(counts,pair+':smashOpportunity');
   if(st.action==='smash'&&st.terminal===st.actor)add(counts,pair+':smashConverted');
   if(st.action==='volley'&&st.terminal===st.actor)add(counts,pair+':volleyConverted');
   if(st.action==='lob'&&st.roll.success&&st.after.ball==='deep_lob')add(counts,pair+':deepLob');
   if(st.action==='glass_return'&&st.quality==='excellent')add(counts,pair+':excellentRecovery');
   if(st.after.ball==='high'&&st.after.net!==st.actor)add(counts,pair+':highBallConceded');
  }
  if(net.closing){const pair=net.closing.attackPair==='player_pair'?'P':'O';add(counts,pair+':closingAttack');if(net.closing.roll.success)add(counts,pair+':closingConverted');}
 }
 return {win:Number(m.winner==='player_pair'),share:w/points,games:[m.finalScore.gamesPlayer,m.finalScore.gamesOpponent],counts};
}
function paired(rows,a,b,metric='share'){
 const ds=rows.map(r=>r[a][metric]-r[b][metric]),mean=ds.reduce((x,y)=>x+y,0)/ds.length;
 const sd=Math.sqrt(ds.reduce((x,y)=>x+(y-mean)**2,0)/Math.max(1,ds.length-1)),margin=1.96*sd/Math.sqrt(ds.length);
 return {n:ds.length,mean,ci95:[mean-margin,mean+margin],pos:ds.filter(x=>x>0).length,neg:ds.filter(x=>x<0).length,ties:ds.filter(x=>x===0).length};
}
function summary(rows,keys=plans){
 const cells={};for(const p of keys){let k=rows.map(r=>r[p]),counts={};for(const x of k)for(const [a,v] of Object.entries(x.counts))add(counts,a,v);
 cells[p]={n:k.length,wins:k.reduce((n,x)=>n+x.win,0),winRate:k.reduce((n,x)=>n+x.win,0)/k.length,pointShare:k.reduce((n,x)=>n+x.share,0)/k.length,counts};}
 const contrasts={};for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){const a=keys[i],b=keys[j];contrasts[a+'-'+b]={point:paired(rows,a,b),win:paired(rows,a,b,'win')};}
 return {cells,contrasts};
}
const splitKeys=['discovery','holdout'],main=[],named=[],switchRows=[],buildRows=[],partnerRows=[],traceExamples=[],contexts=[],parity=[];
const seedFor=(scope,f,i)=>'sporting-agency-v1:'+scope+':'+f.split+':'+f.n+':'+i;
// Same seed across ALL plans and equal-axis opponent styles, permitting paired interaction contrasts.
function baselineParity(f,rival,champion){
 for(const plan of plans){
  const d=prepareDeltaMatch(f.s,champion,plan,undefined,false,champion?undefined:rival.name).draft;assert.ok(d);
  for(const final of plans){
   const x=native(f.s,rival,plan,final,f.seed+':delta:'+(f.s.matchSeq+1),champion);
   assert.deepEqual(x,d.choices[final]);parity.push({fixture:f.id,rival:rival.name,plan,final});
  }
 }
}
function verifyPrefix(base,alt){
 const n=cutoff(base);assert.ok(n>0);assert.equal(cutoff(alt),n);
 assert.deepEqual(base.events.slice(0,n),alt.events.slice(0,n));return n;
}
function contextFor(f,rival,scope,champion=false){
 const p=getRivalProfile(rival.name,rival.axes),u=worldRivalProfile(rival.name,rival.axes);assert.equal(p.styleKind,u.styleKind);assert.equal(p.recommendedPlan,u.recommendedPlan);
 const id=scope+'|'+f.id+'|'+rival.name;
 contexts.push({id,fixture:f.id,scope,champion,name:rival.name,axes:rival.axes,style:p.styleKind,recommendedPlan:u.recommendedPlan});
 return {id,p};
}
let prefixes=0,causalStyleChecks=0,settlementChecks=0;
for(const f of fixtures){
 const s=f.s,ordinary=deltaFrontier(s).ordinaryRivals.map(r=>deltaRival(s,false,'club',undefined,false,r.name)),champ=deltaRival(s,true);
 const rivals=[...ordinary,champ],value=Math.round(rivals.reduce((n,r)=>n+sum(r.axes),0)/9);
 for(const style of styles){
  const rival={name:styleNames[style],axes:{power:value,agility:value,control:value}},c=contextFor(f,rival,'equal');
  assert.equal(c.p.styleKind,style);
  for(let i=0;i<nMain;i++){
   const seed=seedFor('equal',f,i),row={context:c.id,fixture:f.id,split:f.split,style,i,seed};
   const matches={};for(const p of plans){const m=native(s,rival,p,p,seed);matches[p]=m;row[p]=stats(m);
    const expected=style==='net_crushers'?'net_pressure':style==='glass_retrievers'?'patient_defense':'balanced';
    for(const e of m.events)if(e.causalExchange?.calibration){assert.equal(e.causalExchange.calibration.input.rivalPlan,expected);causalStyleChecks++;}
   }
   if(i===0&&f.target===2)traceExamples.push({scope:'equal-first-seed',context:c.id,seed,matches});
   main.push(row);
  }
 }
 for(const [j,rival] of rivals.entries()){
  const champion=j===2,c=contextFor(f,rival,'named',champion);baselineParity(f,rival,champion);
  // One exact native lock/settle + serialized roundtrip for each legal fixture/opponent.
  const d=prepareDeltaMatch(s,champion,'balanced',undefined,false,champion?undefined:rival.name);
  const locked=lockDeltaTactic(d,c.p.recommendedPlan);assert.deepEqual(deserializeDelta(serializeDelta(locked))?.draft,locked.draft);
  const settled=settleDeltaMatch(locked,c.p.recommendedPlan);assert.deepEqual(settled.last.match,locked.draft.choices[c.p.recommendedPlan]);assert.equal(settled.matchSeq,s.matchSeq+1);
  assert.equal(settleDeltaMatch(settled,c.p.recommendedPlan),settled);assert.ok(deserializeDelta(serializeDelta(settled)));settlementChecks++;
  for(let i=0;i<nMain;i++){
   const seed=seedFor('named',f,i),row={context:c.id,fixture:f.id,split:f.split,style:c.p.styleKind,champion,i,seed};
   const keep=Object.fromEntries(plans.map(p=>[p,native(s,rival,p,p,seed,champion)]));
   for(const p of plans)row[p]=stats(keep[p]);
   named.push(row);
   for(const initial of plans){
    const m=keep[initial],n=cutoff(m),at=m.events[n-1].scoreAfter;
    const switchRow={context:c.id,fixture:f.id,split:f.split,style:c.p.styleKind,champion,i,seed,initial,checkpoint:[at.gamesPlayer,at.gamesOpponent],prefixLength:n,keep:stats(m,n),keepFull:stats(m),recommended:c.p.recommendedPlan};
    const alternate={};for(const final of plans){const alt=final===initial?m:native(s,rival,initial,final,seed,champion);assert.equal(verifyPrefix(m,alt),n);prefixes++;switchRow[final]=stats(alt,n);switchRow[final+'Full']=stats(alt);alternate[final]=alt;}
    // Non-oracle rule: at the existing 2-game checkpoint, if trailing and advice differs, follow style advice.
    const chosen=at.gamesPlayer<at.gamesOpponent?c.p.recommendedPlan:initial;
    switchRow.chosen=chosen;switchRow.policy=switchRow[chosen];switchRow.policyFull=switchRow[chosen+'Full'];
    switchRow.advice=switchRow[c.p.recommendedPlan];switchRow.adviceFull=switchRow[c.p.recommendedPlan+'Full'];
    switchRows.push(switchRow);
    if(i===0&&initial==='balanced'&&champion)traceExamples.push({scope:'named-champion-first-seed',context:c.id,seed,checkpoint:n,matches:alternate});
   }
  }
 }
}
// Matched nominal permanent-stat budget, disposable projections on earned mid states.
// Not asserted to be earned alternative careers. All gear, skills, talents, side, chemistry
// and opponent axes held constant; competence follows the projected permanent axes.
for(const f of fixtures.filter(f=>f.target===2)){
 const s=f.s,budget=sum(s.athlete.axes),basic=Object.fromEntries(axes.map((k,i)=>[k,Math.floor(budget/3)+Number(i<budget%3)]));
 const shapes={balanced:basic};for(const a of axes){shapes[a]=Object.fromEntries(axes.map(k=>[k,basic[k]+(k===a?4:-2)]));assert.equal(sum(shapes[a]),budget);}
 const val=Math.round(sum(deltaRival(s,false).axes)/3);
 for(const style of styles){
  const rival={name:styleNames[style],axes:{power:val,agility:val,control:val}};
  for(const [build,permanent] of Object.entries(shapes)){
   assert.ok(axes.every(a=>permanent[a]>=1&&permanent[a]<=30));
   const aa={...athlete(s),axes:Object.fromEntries(axes.map(k=>[k,round(permanent[k]+archiveBonus(s.archive.equipped)[k]+(s.preparedAxis===k?.8:0))]))};
   const rg={...rpgMatchInput(s),permanent,competence:Object.fromEntries(axes.map(k=>[k,permanent[k]+(s.preparedAxis===k?.8:0)]))};
   for(let i=0;i<nSubset;i++){
    const seed=seedFor('build',f,i),r={fixture:f.id,split:f.split,style,build,permanent,effective:aa.axes,i,seed};
    for(const p of plans)r[p]=stats(native(s,rival,p,p,seed,false,{athlete:aa,rpg:rg}));
    buildRows.push(r);
   }
  }
  // Partner identity isolated at fixed existing court side; no automatic side compensation.
  for(const id of Object.keys(PARTNERS_CATALOG)){
   const q=id===s.athlete.selectedPartnerId?s:inviteDeltaTrial(s,id);if(id!==s.athlete.selectedPartnerId)assert.equal(q.trialPartner,id);
   for(let i=0;i<nSubset;i++){
    const seed=seedFor('partner',f,i),r={fixture:f.id,split:f.split,style,partner:id,side:q.athlete.preferredSide,natural:q.athlete.preferredSide!==PARTNERS_CATALOG[id].preferredSide,i,seed};
    for(const p of plans)r[p]=stats(native(q,rival,p,p,seed));partnerRows.push(r);
   }
  }
 }
}
const byStyle=rows=>Object.fromEntries(styles.map(style=>[style,Object.fromEntries(splitKeys.map(split=>[split,summary(rows.filter(r=>r.style===style&&r.split===split))]))]));
const equal=byStyle(main),namedMatrix={};for(const c of contexts.filter(c=>c.scope==='named'))namedMatrix[c.id]=summary(named.filter(r=>r.context===c.id));
const namedByStyle={};for(const style of styles){namedByStyle[style]={};for(const split of splitKeys){const rows=named.filter(r=>r.style===style&&r.split===split);if(rows.length)namedByStyle[style][split]=summary(rows);}}
const equalByState=Object.fromEntries(contexts.filter(c=>c.scope==='equal').map(c=>[c.id,summary(main.filter(r=>r.context===c.id))]));
// Difference in paired plan contrasts between two equal-axis opponent styles, matched within state/seed.
const interaction=[];for(let a=0;a<styles.length;a++)for(let b=a+1;b<styles.length;b++)for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++)for(const split of splitKeys){
 const l=main.filter(r=>r.split===split&&r.style===styles[a]),right=new Map(main.filter(r=>r.split===split&&r.style===styles[b]).map(r=>[r.seed,r]));
 const rr=l.map(r=>({left:{share:r[plans[i]].share-r[plans[j]].share},right:{share:right.get(r.seed)[plans[i]].share-right.get(r.seed)[plans[j]].share}}));
 interaction.push({styles:[styles[a],styles[b]],plans:[plans[i],plans[j]],split,point:paired(rr,'left','right')});
}
const buildSummary=[],partnerSummary=[];
for(const split of splitKeys)for(const style of styles){for(const build of ['balanced',...axes])buildSummary.push({split,style,build,summary:summary(buildRows.filter(r=>r.split===split&&r.style===style&&r.build===build))});for(const partner of Object.keys(PARTNERS_CATALOG))partnerSummary.push({split,style,partner,summary:summary(partnerRows.filter(r=>r.split===split&&r.style===style&&r.partner===partner))});}
const adaptive=[];for(const split of splitKeys)for(const initial of plans){
 const rows=switchRows.filter(r=>r.split===split&&r.initial===initial),changed=rows.filter(r=>r.chosen!==initial),adviceChanged=rows.filter(r=>r.recommended!==initial);
 const contrasts={};for(const final of plans.filter(p=>p!==initial))contrasts[final]={suffix:paired(rows,final,'keep'),full:paired(rows,final+'Full','keepFull'),win:paired(rows,final+'Full','keepFull','win')};
 adaptive.push({split,initial,n:rows.length,changed:changed.length,adviceChanged:adviceChanged.length,policy:{suffix:paired(rows,'policy','keep'),full:paired(rows,'policyFull','keepFull'),win:paired(rows,'policyFull','keepFull','win'),changedOnly:changed.length?paired(changed,'policy','keep'):null},styleAdvice:{suffix:paired(rows,'advice','keep'),full:paired(rows,'adviceFull','keepFull'),win:paired(rows,'adviceFull','keepFull','win')},contrasts});
}
const recommendation=[];for(const c of contexts.filter(c=>c.scope==='named')){
 const rows=named.filter(r=>r.context===c.id),p=c.recommendedPlan;
 recommendation.push({context:c.id,style:c.style,champion:c.champion,plan:p,versus:Object.fromEntries(plans.filter(x=>x!==p).map(x=>[x,{point:paired(rows,p,x),win:paired(rows,p,x,'win')}]))});
}
const profiles=fixtures.map(({s,...f})=>({...f,matchSeq:s.matchSeq,permanent:s.athlete.axes,effective:effectiveAxes(s),gear:s.archive.equipped,partner:s.athlete.selectedPartnerId,side:s.athlete.preferredSide,cleared:s.cleared,champion:deltaRival(s,true)}));
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const evidence={baseline,head,thresholds,seedBase,step,splitSeeds,nMain,nSubset,stageTargets,profiles,contexts,parity:parity.length,prefixes,causalStyleChecks,settlementChecks,nativeSets:main.length*3+named.length*9+buildRows.length*3+partnerRows.length*3,counts:{main:main.length,named:named.length,switches:switchRows.length,build:buildRows.length,partner:partnerRows.length},equal,equalByState,namedMatrix,namedByStyle,interaction,buildSummary,partnerSummary,adaptive,recommendation,limitations:['Independent career and match seeds in holdout, only three states per split; intervals conditional on sampled states and seed-level normal approximation.','Opponent name selects existing native style; equal axes diagnostic does not claim named career equal strength.','Build subset equal nominal permanent budget disposable projection, not earned alternative careers; partner identity fixed court side includes natural-fit effect.','No oracle; adaptation triggered by trailing at existing changeover plus style advice.','Action rates counted on evaluated net trace, not illustrative fallback strokes; no human readability/retention proof.']};
const dir='docs/evidence/bplus-sporting-agency';mkdirSync(dir,{recursive:true});
for(const [file,data] of Object.entries({summary:evidence,raw:{main,named,switchRows,buildRows,partnerRows},fixtures:fixtureRaw,traces:traceExamples}))writeFileSync(dir+'/'+file+'.json',JSON.stringify(data)+'\n');
const compact=x=>({cells:Object.fromEntries(Object.entries(x.cells).map(([p,c])=>[p,{n:c.n,wins:c.wins,winRate:c.winRate,pointShare:c.pointShare,counts:c.counts}])),contrasts:x.contrasts});
const brief=x=>({cells:Object.fromEntries(Object.entries(x.cells).map(([p,c])=>[p,{n:c.n,wins:c.wins,pointShare:c.pointShare}])),contrasts:Object.fromEntries(Object.entries(x.contrasts).map(([k,v])=>[k,{point:v.point,win:v.win}]))});
const lean=x=>Object.fromEntries(Object.entries(x.cells).map(([k,c])=>[k,[c.wins,c.n,c.pointShare]]));
console.log('AGENCY_CORE '+JSON.stringify({baseline,head,profiles,contexts,parity:parity.length,prefixes,causalStyleChecks,settlementChecks,nativeSets:evidence.nativeSets,counts:evidence.counts,equal:Object.fromEntries(styles.map(s=>[s,Object.fromEntries(splitKeys.map(k=>[k,compact(equal[s][k])]))])),named:Object.fromEntries(Object.entries(namedMatrix).map(([k,v])=>[k,brief(v)])),interaction,adaptive,recommendation}));
console.log('AGENCY_SUBSET '+JSON.stringify({build:buildSummary.map(x=>({split:x.split,style:x.style,build:x.build,cells:lean(x.summary)})),partner:partnerSummary.map(x=>({split:x.split,style:x.style,partner:x.partner,cells:lean(x.summary)}))}));
const examples=[];for(const x of traceExamples){const m=x.matches.balanced,n=x.matches.net_pressure,k=x.checkpoint??0;
 const index=m.events.findIndex((e,i)=>i>=k&&n.events[i]&&JSON.stringify(e.causalExchange?.net?.steps?.map(s=>s.action))!==JSON.stringify(n.events[i].causalExchange?.net?.steps?.map(s=>s.action))&&e.causalExchange?.net&&n.events[i].causalExchange?.net);
 if(index>=0){const point=e=>({winner:e.winningPair,steps:e.causalExchange.net.steps.map(s=>({actor:s.actor,action:s.action,before:s.before,after:s.after,quality:s.quality,terminal:s.terminal})),closing:e.causalExchange.net.closing});examples.push({context:x.context,scope:x.scope,seed:x.seed,checkpoint:k,index,balanced:point(m.events[index]),netPressure:point(n.events[index]),score:[m.finalScore.gamesPlayer,m.finalScore.gamesOpponent,n.finalScore.gamesPlayer,n.finalScore.gamesOpponent]});}}
console.log('AGENCY_TRACES '+JSON.stringify(examples));
