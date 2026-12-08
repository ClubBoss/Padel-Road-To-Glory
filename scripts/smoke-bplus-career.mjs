import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,deltaRival,inviteDeltaTrial,switchDeltaPartner,selectDeltaSide,chooseDeltaPerk} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {archiveModel,buyArchiveCase,archivePurchaseAllowed,archiveTier,equipArchiveModel,ARCHIVE_MODELS} from '../src/experimental/bplus/archive';
import {toggleMinor,usedCapacity} from '../src/experimental/v10i/rpg';
import {worldRivalProfile} from '../src/experimental/v10d/rivals';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
import {getPartnerGrowth} from '../src/core/progression/partnerGrowth';
const out='docs/evidence/bplus-player-experience/career-browser';mkdirSync(out,{recursive:true});
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const sport={kind:'sport'};const axes=['power','agility','control'];const sum=x=>x.power+x.agility+x.control;
const equip=s=>{for(const id of s.archive.owned){const m=archiveModel(id),p=s.archive.equipped[m.slot];if(!p||sum(m.bonus)>sum(archiveModel(p).bonus))s=equipArchiveModel(s,id,s.archive.revision);}return s};
const buy=(s,t)=>archivePurchaseAllowed(s,t,sport,s.archive.revision)?buyArchiveCase(s,t,sport,s.archive.revision):s;
const settle=(s,ch,event,plan='balanced',name)=>settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,ch,plan,event,false,name),plan),plan);
const prep=s=>{const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);return improveDeltaAxis(s,a)};
let crown,glass,large;const compare=[];
if(existsSync(out+'/fixtures.json')){const x=JSON.parse(readFileSync(out+'/fixtures.json','utf8'));crown={before:deserializeDelta(x.crown.before),after:deserializeDelta(x.crown.after)};glass={before:deserializeDelta(x.glass.before),after:deserializeDelta(x.glass.after)};large=deserializeDelta(x.large);compare.push(...JSON.parse(readFileSync(out+'/prep.json','utf8')));}
const points=m=>m.events.filter(e=>e.winningPair==='player_pair').length/m.events.length;
if(!crown)for(let j=0;j<4;j++){
 let s=createArchiveCareer(1796800400000+j*7919,'sport-stable'), did=false;
 for(let i=0;i<(j===0?250:70);i++){
  if(s.cleared===3&&canPlayChampion(s)&&!did){
   did=true;const rival=deltaRival(s,true),profile=worldRivalProfile(rival.name,rival.axes),plan=profile.recommendedPlan;
   const b=prepareDeltaMatch(s,true,'balanced').draft.choices.balanced;
   let q=s;const focus=[...axes].sort((a,b)=>q.athlete.axes[a]-q.athlete.axes[b])[0];const start=s.clockMs;
   for(let x=0;x<3;x++)q=advanceDelta(startHomeProgram(q,focus,true),q.clockMs+300000);
   const xp0=q.xp;q=improveDeltaAxis(q,focus);if(usedCapacity(q)<3)q=toggleMinor(q,focus);
   const eligible=Object.values(PARTNERS_CATALOG).filter(p=>q.athlete.story.pairHistory?.[p.id]?.played);
   const best=eligible.sort((a,b)=>sum(getPartnerGrowth(q.athlete,b.id).effectiveAxes)-sum(getPartnerGrowth(q.athlete,a.id).effectiveAxes))[0];
   if(best&&best.id!==q.athlete.selectedPartnerId)q=switchDeltaPartner(q,best.id);
   const p=PARTNERS_CATALOG[q.athlete.selectedPartnerId];q=selectDeltaSide(q,p.preferredSide==='left'?'right':'left');
   const g=prepareDeltaMatch(q,true,plan).draft.choices[plan];
   assert.equal(b.seed,g.seed);assert.equal(b.opponentName,g.opponentName);assert.deepEqual(deltaRival(s,true).axes,deltaRival(q,true).axes);
   compare.push({seed:j,seq:s.matchSeq,focus,plan,basePlan:'balanced',baseAxes:s.athlete.axes,guidedAxes:q.athlete.axes,xpSpent:xp0-q.xp,timeMs:q.clockMs-start,basePartner:s.athlete.selectedPartnerId,guidedPartner:q.athlete.selectedPartnerId,baseTalents:s.rpg.active,guidedTalents:q.rpg.active,baseWin:b.winner==='player_pair',guidedWin:g.winner==='player_pair',baseShare:points(b),guidedShare:points(g),baseScore:b.finalScore.gamesPlayer+':'+b.finalScore.gamesOpponent,guidedScore:g.finalScore.gamesPlayer+':'+g.finalScore.gamesOpponent});
  }
  s=prep(s);if(s.cleared>0&&s.rpg.active.length<3)s=toggleMinor(s,[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]);

  const ch=canPlayChampion(s),ev=ch&&s.cleared===4?'glass':undefined,prev=s;
  s=settle(s,ch,ev);if(!crown&&prev.cleared===3&&s.cleared===4)crown={before:prev,after:s};
  if(!glass&&ev&&s.arenaMedals?.includes('glass')&&!prev.arenaMedals?.includes('glass'))glass={before:prev,after:s};
  s=equip(buy(s,s.cleared===4&&s.archive.owned.length<20?1:archiveTier(s.cleared)));
  if(s.cleared===4&&s.archive.owned.length>=20&&!large)large=s;
  if(did&&s.cleared===4&&j>0)break;
  if(did&&crown&&glass&&large)break;
 }
 console.log('seed-end',j,s.matchSeq,s.cleared,s.archive.owned.length,s.arenaMedals,!!crown,!!glass,!!large);
}
assert.ok(crown&&glass&&large);for(const x of [crown.before,crown.after,glass.before,glass.after,large])assert.ok(deserializeDelta(serializeDelta(x)));
writeFileSync(out+'/prep.json',JSON.stringify(compare,null,2));writeFileSync(out+'/fixtures.json',JSON.stringify({crown:{before:serializeDelta(crown.before),after:serializeDelta(crown.after)},glass:{before:serializeDelta(glass.before),after:serializeDelta(glass.after)},large:serializeDelta(large)}));
console.log('NATIVE',JSON.stringify({crown:crown.after.matchSeq,glass:glass.after.matchSeq,owned:large.archive.owned.length,cash:large.athlete.economy.cashCents,compare}));
const which='new',route='?sportfirst=bplus-sport-career-consolidation';
const root=process.env.SMOKE_URL??'http://127.0.0.1:4173';
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const results=[],errors=[];const save=()=>writeFileSync(out+'/'+which+'.json',JSON.stringify({results,errors},null,2));
async function open(s,ru=false){const key=careerVariant(route).key,raw=serializeDelta(s);const oldKeys=['stable','refinement'].map(v=>careerVariant('?sportfirst=bplus-sport-'+v).key);const ctx=await b.newContext({viewport:{width:ru?320:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await ctx.addInitScript(({key,raw,ru,oldKeys})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);for(const k of oldKeys)if(!localStorage.getItem(k))localStorage.setItem(k,raw);if(ru)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%')},{key,raw,ru,oldKeys});const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));await p.goto(root+'/delta/'+route+(ru?'&lang=ru':''));await p.getByTestId('archive-pp').waitFor();return {p,ctx,key,oldKeys,raw,snap:name=>p.screenshot({path:out+'/'+which+'-'+name+(ru?'-ru':'')+'.png',animations:'disabled'})};}
async function result(f,name,ru){const {p,ctx,key,oldKeys,raw,snap}=await open(f.before,ru);try{await p.getByRole('button',{name:ru?'Корт':'Court',exact:true}).click();if(name==='glass'){const det=p.getByTestId('delta-arena-cups');if(!(await det.evaluate(e=>e.open)))await det.locator('summary').click();await p.getByTestId('delta-cup-glass').click();}await p.getByTestId('delta-champion').click();await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).click();await p.getByTestId('archive-set-feedback').waitFor();const heading=p.locator('.sunny-result-title');await heading.waitFor();const h=await heading.boundingBox(),a=await p.getByTestId('delta-result-scene').boundingBox();const ink=await heading.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(v=>({x:v.x,y:v.y,width:v.width,height:v.height}))});const overlap=ink.some(h=>h.x+h.width>a.x&&a.x+a.width>h.x&&h.y+h.height>a.y&&a.y+a.height>h.y);const headingTxt=await heading.innerText();const context=await p.getByTestId('practice-match').locator('h2').first().innerText();const q=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));assert.deepEqual(q.last.match,f.after.last.match);assert.deepEqual(q.archive,f.after.archive);assert.equal(q.last.cashCents,f.after.last.cashCents);assert.equal(q.last.xp,f.after.last.xp);for(const k of oldKeys)assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),raw);await snap(name+'-result');const row={name,ru,heading:headingTxt,context,overlap,headingBox:h,sceneBox:a,exactNative:true};if(which!=='old'){assert.ok(!overlap);if(name==='glass')assert.match(context,ru?/Кубок стекла/:/Glass Cup/);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));}results.push(row);console.log(JSON.stringify(row));save()}finally{await ctx.close()}}
async function athlete(s,name,ru){const {p,ctx,snap}=await open(s,ru);try{const cash=p.getByTestId('delta-cash');const rect=await cash.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return {text:e.textContent,lines:r.getClientRects().length,overflow:e.scrollWidth>e.clientWidth+1}});await snap(name+'-home');await p.getByRole('button',{name:ru?'Спортсмен':'Athlete',exact:true}).click();await snap(name+'-athlete');let positions={};if(which==='old'){const talents=p.getByTestId('rpg-talents');if(await talents.count())positions.talents=(await talents.boundingBox()).y;const pair=p.getByText(ru?'Напарник и сторона корта':'Pair and court side',{exact:true});if(await pair.count())positions.partner=(await pair.boundingBox()).y;}else{for(const view of ['gear','collection','talents','partner']){const btn=p.getByTestId('athlete-view-'+view);const r=await btn.boundingBox();assert.ok(r.y>=0&&r.y+r.height<738);await btn.click();await p.getByTestId('athlete-panel-'+view).waitFor();if(view==='collection'){const series=p.getByTestId('archive-six-piece-series');await series.waitFor();const first=series.getByRole('button').first();await first.click();assert.equal(await series.getByRole('list').getByRole('listitem').count(),6);}if(view==='talents'&&s.cleared>0)await p.getByTestId('rpg-talents').waitFor();if(view==='partner'&&s.cleared>0)await p.getByTestId('delta-side-choice').waitFor();await snap(name+'-'+view);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));}assert.equal(rect.lines,1);assert.equal(rect.overflow,false);}
 const row={name,ru,owned:s.archive.owned.length,cash:rect,positions};results.push(row);console.log(JSON.stringify(row));save()}finally{await ctx.close()}}
async function fullCollectionDiagnostic(ru){
 const {p,ctx,snap}=await open(large,ru);
 try {
  const css=await p.evaluate(()=>Array.from(document.styleSheets).map(s=>s.href).filter(Boolean));
  // Full ownership is a presentation-only diagnostic. Never serialize or store the synthetic view.
  const markup=readFileSync(out+'/complete-'+(ru?'ru':'en')+'.html','utf8');
  await p.setContent('<html lang="'+(ru?'ru':'en')+'" style="'+(ru?'font-size:150%':'')+'"><head>'+css.map(h=>'<link rel="stylesheet" href="'+h+'">').join('')+'</head><body><main data-v10a data-v10a2 data-v10e class="max-w-[460px] mx-auto bg-[var(--padel-ink)] text-[var(--padel-paper)] p-3">'+markup+'</main></body></html>');
  const series=p.getByTestId('archive-six-piece-series');await series.waitFor();
  assert.equal(await series.getByRole('button').count(),4);
  for(const text of await series.getByRole('button').allTextContents())assert.match(text,/6\/6/);
  assert.match(await p.getByTestId('archive-locker').innerText(),/84\s*\/\s*84/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  await snap('complete-collection-diagnostic');
  results.push({name:'complete-collection-diagnostic',ru,owned:84,series:4,viewOnly:true});save();
 }finally{await ctx.close()}
}
try{for(const ru of [false,true]){await result(crown,'crown',ru);await result(glass,'glass',ru);await athlete(large,'large',ru);await athlete(createArchiveCareer(1796700000800,'sport-stable'),'fresh',ru);await fullCollectionDiagnostic(ru)}assert.deepEqual(errors,[]);}finally{save();await b.close()}
