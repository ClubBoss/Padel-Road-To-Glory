import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {careerVariant} from '../src/experimental/v8c/variant';
import {archiveModel,ARCHIVE_SLOTS,buyArchiveCase} from '../src/experimental/bplus/archive';
import {createArchiveCareer,createSportFirst} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4789';
const quality=process.env.BPLUS_ART_QUALITY==='1';
const artSlice=quality||process.env.BPLUS_ART_SLICE==='1';
const finalUx=artSlice||process.env.BPLUS_FINAL_UX==='1';
const accessibility=finalUx||process.env.BPLUS_COLLECTION==='1';
const career=accessibility||process.env.BPLUS_CAREER==='1';
const candidate=quality?'bplus-sport-art-quality':artSlice?'bplus-sport-art-slice':finalUx?'bplus-sport-final-ux':accessibility?'bplus-sport-collection-accessibility':career?'bplus-sport-career-consolidation':'bplus-sport-refinement';
const routeQuery='?sportfirst='+candidate;
const out=quality?'docs/evidence/bplus-art-quality/regression':artSlice?'docs/evidence/bplus-art-slice/regression':finalUx?'docs/evidence/bplus-final-ux/regression':accessibility?'docs/evidence/bplus-collection-accessibility/browser':career?'docs/evidence/bplus-player-experience/career-regression':'docs/evidence/bplus-player-experience/browser';mkdirSync(out,{recursive:true});
const seed=1796700000800, axes=['power','agility','control'];
const legacyKey=careerVariant('?sportfirst=9').key,legacy=serializeDelta(createSportFirst(seed,true,true,'causal_v4'));
const checkpointKeys=['sport','focus'].map(m=>[careerVariant('?sportfirst=bplus-'+m).key,serializeDelta(createArchiveCareer(seed,m))]);
if(quality)checkpointKeys.push([careerVariant('?sportfirst=bplus-sport-art-slice').key,serializeDelta(createArchiveCareer(seed,'sport-stable'))]);
if(artSlice)checkpointKeys.push([careerVariant('?sportfirst=bplus-sport-final-ux').key,serializeDelta(createArchiveCareer(seed,'sport-stable'))]);
if(finalUx)checkpointKeys.push([careerVariant('?sportfirst=bplus-sport-collection-accessibility').key,serializeDelta(createArchiveCareer(seed,'sport-stable'))]);
if(accessibility)checkpointKeys.push([careerVariant('?sportfirst=bplus-sport-career-consolidation').key,serializeDelta(createArchiveCareer(seed,'sport-stable'))]);
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const results=[],errors=[];
const get=async(p,k)=>deserializeDelta(await p.evaluate(key=>localStorage.getItem(key),k)??'');
const wait=async(p,k,fn)=>{for(let i=0;i<100;i++){const s=await get(p,k);if(s&&fn(s))return s;await p.waitForTimeout(100);}throw Error('save predicate timeout '+p.url());};
const nav=async(p,name)=>p.getByRole('button',{name,exact:true}).click();
const snap=async(p,name)=>p.screenshot({path:out+'/'+name+'.png',animations:'disabled',fullPage:true});
const overflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'horizontal overflow');
function earned(mode){let s=createArchiveCareer(seed,mode);for(let i=0;i<64;i++){
 const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];
 s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
 s=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced'),'balanced');
 if(s.cleared>=1&&s.archive.ppHalf>=56)return s;
}throw Error('No affordable native checkpoint');}
try{
 for(const [mode,width,ru,large] of [['sport-stable',393,false,false],['sport-stable',320,true,true]]){
  const route=routeQuery+(ru?'&lang=ru':''),key=careerVariant(route).key;
  const s=earned(mode), raw=serializeDelta(s);assert.ok(deserializeDelta(raw));
  const ctx=await b.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  await ctx.tracing.start({screenshots:true,snapshots:true,sources:false});
  await ctx.addInitScript(({key,raw,legacyKey,legacy,large,checkpointKeys})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);if(!localStorage.getItem(legacyKey))localStorage.setItem(legacyKey,legacy);for(const [k,v] of checkpointKeys)if(!localStorage.getItem(k))localStorage.setItem(k,v);if(large)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{key,raw,legacyKey,legacy,large,checkpointKeys});
  const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));
  await p.goto(root+'/delta/'+route);await p.getByTestId('archive-pp').waitFor();await overflow(p);await snap(p,mode+(ru?'-ru':'-en')+'-home');
  await nav(p,ru?'Магазин':'Shop');await p.getByTestId('archive-shop').waitFor();await overflow(p);await snap(p,mode+(ru?'-ru':'-en')+'-shop');
  const old=await get(p,key);const first=p.locator('[data-testid=archive-shop] details').first();if(!(await first.evaluate(e=>e.open)))await first.locator('summary').click();
  const button=first.getByRole('button',{name:mode==='focus'?(ru?'Купить и открыть целевой':'Buy & open Focus'):(ru?'Купить и открыть спортивный':'Buy & open Sport'),exact:true});
  if(mode==='focus'){
   const sel=first.locator('select');for(const slot of ['racket','shoes','jersey','shorts','overgrip','wristband']){await sel.selectOption(slot);if(await button.isEnabled())break;}
  }
  assert.ok(await button.isEnabled());await button.click();const price=(mode==='focus'?28:12);
  const bought=await wait(p,key,x=>x.archive.cases.length===old.archive.cases.length+1);
  assert.equal(bought.archive.ppHalf,old.archive.ppHalf-2*price);
  if(accessibility)assert.deepEqual(bought.archive,buyArchiveCase(old,1,{kind:'sport'},old.archive.revision).archive);await snap(p,mode+(ru?'-ru':'-en')+'-reward');await overflow(p);
  const reveal=p.getByTestId('archive-item-reveal');await reveal.waitFor();
  const rect=await reveal.boundingBox();assert.ok(rect&&rect.y>=0&&rect.y+rect.height<=852,'purchased identity outside viewport');
  await p.screenshot({path:out+'/'+mode+(ru?'-ru':'-en')+'-reward-viewport.png',animations:'disabled'});
  let equip=p.getByTestId('archive-direct-equip');
  if(career){const draw=bought.archive.cases.at(-1).draws[0];assert.equal(draw.duplicate,false);assert.equal(await equip.count(),1);}
  if(!(await equip.count())){await nav(p,ru?'Спортсмен':'Athlete');await p.getByTestId('archive-locker').waitFor();equip=p.getByTestId('archive-locker').getByRole('button',{name:ru?/^Экипировать /:/^Equip /}).first();}
  await equip.click();const equipped=await wait(p,key,x=>Object.keys(x.archive.equipped).length>0);if(career){const id=bought.archive.cases.at(-1).draws[0].id;assert.ok(Object.values(equipped.archive.equipped).includes(id));}if(!(await p.getByTestId('archive-locker').count()))await nav(p,ru?'Спортсмен':'Athlete');if(career)await p.getByTestId('athlete-view-collection').click();await p.getByTestId('archive-series-progress').waitFor();
  if(accessibility){
   for(const t of [1,2,3,4]){
    const expected=ARCHIVE_SLOTS.filter(slot=>equipped.archive.owned.some(id=>archiveModel(id).tier===t&&archiveModel(id).slot===slot)).length;
    const chip=p.getByTestId('archive-basic-tier-'+t);
    assert.match(await chip.innerText(),new RegExp(expected+'/6'));
    await chip.locator('..').click();
    const basic=p.getByTestId('archive-basic-collection');
    assert.equal(await basic.locator('[data-owned=true]').count(),expected);
    assert.equal(await basic.getByRole('listitem').count(),6);
    assert.equal(await basic.getByTestId('archive-basic-complete').count(),Number(expected===6));
    const prestige=p.getByTestId('archive-six-piece-series');
    assert.equal(await prestige.getByRole('button').count(),t<3?3:4);
    await prestige.getByRole('button').first().click();
    assert.equal(await prestige.getByRole('listitem').count(),6);
    await overflow(p);
   }
   assert.deepEqual((await get(p,key)).archive,equipped.archive);
  }
  await snap(p,mode+(ru?'-ru':'-en')+'-collection');await overflow(p);
  await p.reload();const restored=await wait(p,key,x=>x.archive.revision===equipped.archive.revision);assert.deepEqual(restored.archive,equipped.archive);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacyKey),legacy);for(const [k,v] of checkpointKeys)assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
  await nav(p,ru?'Дом':'Home');await p.getByTestId('v10e-home-play').click();await p.getByTestId('rally-court').waitFor();await overflow(p);await snap(p,mode+(ru?'-ru':'-en')+'-court');
  const frozen=await wait(p,key,x=>Boolean(x.draft)); await p.reload(); await p.getByTestId('rally-court').waitFor();
  const resumed=await wait(p,key,x=>Boolean(x.draft));assert.deepEqual(resumed.draft,frozen.draft);assert.deepEqual(resumed.archive,frozen.archive);
  await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).click();
  const played=await wait(p,key,x=>x.matchSeq===s.matchSeq+1&&!x.draft);assert.ok(played.last.archiveLoadout);
  await p.getByTestId('archive-set-feedback').waitFor();
  await snap(p,mode+(ru?'-ru':'-en')+'-settled');await p.reload();assert.equal((await wait(p,key,x=>x.matchSeq===played.matchSeq)).archive.cases.length,played.archive.cases.length);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacyKey),legacy);for(const [k,v] of checkpointKeys)assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
  results.push({mode,width,ru,large,checkpointSeq:s.matchSeq,purchased:price,equipped:Object.keys(equipped.archive.equipped),reloaded:true,nativeSet:played.matchSeq,legacyUnchanged:true,collectionAccessibility:accessibility});
  await ctx.tracing.stop({path:out+'/'+mode+(ru?'-ru':'-en')+'-trace.zip'});await ctx.close();
 }
 // Concurrent same-revision purchases, same origin and real shared storage.
 {
  const key=careerVariant(routeQuery).key,s=earned('sport-stable'),raw=serializeDelta(s);
  const ctx=await b.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
  await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
  const pages=await Promise.all([ctx.newPage(),ctx.newPage()]);
  const buttons=[];
  for(const p of pages){p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));await p.goto(root+'/delta/'+routeQuery);await nav(p,'Shop');
   const first=p.locator('[data-testid=archive-shop] details').first();if(!(await first.evaluate(e=>e.open)))await first.locator('summary').click();
   const button=first.getByRole('button',{name:'Buy & open Sport',exact:true});assert.ok(await button.isEnabled());buttons.push(button);}
  const old=await get(pages[0],key);
  await Promise.allSettled(buttons.map(b=>b.click({timeout:3000})));
  const after=await wait(pages[0],key,x=>x.archive.cases.length>=old.archive.cases.length+1);
  await pages[0].waitForTimeout(500);
  const final=await get(pages[0],key);assert.ok(final);assert.equal(final.archive.cases.length,old.archive.cases.length+1);
  assert.equal(final.archive.ppHalf,old.archive.ppHalf-24);assert.equal(final.archive.revision,old.archive.revision+1);
  assert.deepEqual(final.archive,after.archive);results.push({crossTab:true,attempts:2,settled:1,exactPP:true});await ctx.close();
 }
 // Two tabs resolving the same persisted encounter: exactly one settlement.
 {
  const s=earned('sport-stable'),key=careerVariant(routeQuery).key;
  const draft=prepareDeltaMatch(s,canPlayChampion(s),'balanced'),raw=serializeDelta(draft);
  const ctx=await b.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
  await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
  const pages=await Promise.all([ctx.newPage(),ctx.newPage()]);
  for(const p of pages){p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));await p.goto(root+'/delta/'+routeQuery);await p.getByTestId('rally-court').waitFor();}
  await Promise.allSettled(pages.map(p=>p.getByRole('button',{name:'See result',exact:true}).click({timeout:3000})));
  const after=await wait(pages[0],key,x=>x.matchSeq===s.matchSeq+1&&!x.draft);
  const expected=settleDeltaMatch(lockDeltaTactic(draft,'balanced'),'balanced');
  await pages[0].waitForTimeout(500);
  const final=await get(pages[0],key);
  assert.equal(final.matchSeq,s.matchSeq+1);assert.deepEqual(final.archive,expected.archive);assert.equal(final.athlete.economy.cashCents,expected.athlete.economy.cashCents);assert.equal(final.xp,expected.xp);assert.deepEqual(final.archive,after.archive);
  results.push({crossTabSettlement:true,attempts:2,settled:1,exactPP:true,exactCash:true,exactXP:true});await ctx.close();
 }
 // Clean, unseeded browser boot (not the earned checkpoint smoke).
 const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));const key=careerVariant(routeQuery).key;
 await p.goto(root+'/delta/'+routeQuery);const fresh=await wait(p,key,s=>s.matchSeq===0);assert.equal(fresh.archive.ppHalf,0);
 await p.getByTestId('v10e-home-play').click();await p.getByTestId('rally-court').waitFor();
 await p.getByRole('button',{name:'See result',exact:true}).click();const first=await wait(p,key,s=>s.matchSeq===1&&!s.draft);
 await snap(p,'fresh-first-set');results.push({fresh:true,firstSet:first.matchSeq,winner:first.last.match.winner});await ctx.close();
 // Deterministic fresh native seeds for a win, close loss and severe loss.
 for(const scenario of ['win','close','decisive']){
  let s;
  for(let i=0;i<200;i++){
   const q=createArchiveCareer(seed+i*7919,'sport-stable');
   const d=prepareDeltaMatch(q,false,'balanced').draft;
   const m=d.choices.balanced, gp=m.finalScore.gamesPlayer,go=m.finalScore.gamesOpponent;
   if(scenario==='win'?m.winner==='player_pair':m.winner==='opponent_pair'&&(scenario==='close'?gp>=3&&go-gp<=1:go-gp>=3)){s=q;break;}
  }
  assert.ok(s,scenario);
  const key=careerVariant(routeQuery).key,raw=serializeDelta(s);
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
  const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));
  await p.goto(root+'/delta/'+routeQuery);
  await p.getByTestId('v10e-home-play').click();await p.getByTestId('rally-court').waitFor();
  await p.getByRole('button',{name:'See result',exact:true}).click();
  const first=await wait(p,key,q=>q.matchSeq===1&&!q.draft);await snap(p,'journey-'+scenario+'-result');await overflow(p);
  if(scenario==='win'){
   assert.equal(first.last.match.winner,'player_pair');assert.ok(first.archive.cases.length);
   await p.getByTestId('archive-item-reveal').waitFor();
   await p.getByTestId('archive-direct-equip').click();
   const equipped=await wait(p,key,q=>Object.keys(q.archive.equipped).length>0);await snap(p,'journey-win-equipped');
   await p.getByTestId('post-match-next-step').click();await p.getByTestId('rally-court').waitFor();
   const next=await wait(p,key,q=>Boolean(q.draft));assert.equal(next.matchSeq,1);assert.deepEqual(next.archive.equipped,equipped.archive.equipped);
   results.push({journey:scenario,earned:first.archive.cases.length,equipped:Object.keys(equipped.archive.equipped),nextDraft:true});
  }else if(scenario==='close'){
   assert.equal(first.last.match.winner,'opponent_pair');
   await p.getByTestId('archive-set-feedback').waitFor();
   assert.match(await p.getByTestId('archive-set-feedback').innerText(),/\+1 eligible set/);
   await p.getByRole('button',{name:/Rematch now/}).first().click();await p.getByTestId('rally-court').waitFor();
   const next=await wait(p,key,q=>Boolean(q.draft));assert.equal(next.draft.rivalName,first.last.match.opponentName);
   results.push({journey:scenario,rematch:true,cash:first.last.cashCents,xp:first.last.xp});
  }else{
   assert.equal(first.last.match.winner,'opponent_pair');
   await p.getByRole('button',{name:/Prepare for the next set/}).first().click();
   await p.getByTestId('v10f-comeback-train').click();
   await wait(p,key,q=>Boolean(q.development?.home));await snap(p,'journey-decisive-free-training');
   results.push({journey:scenario,freeTraining:true,cash:first.last.cashCents,xp:first.last.xp});
  }
  await ctx.close();
 }
 assert.deepEqual(errors,[]);
}finally{writeFileSync(out+'/result.json',JSON.stringify({results,errors},null,2));await b.close();}
console.log(JSON.stringify({results,errors}));
