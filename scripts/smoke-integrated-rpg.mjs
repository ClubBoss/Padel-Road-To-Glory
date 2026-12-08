import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {prepareDeltaMatch} from '../src/experimental/w19/deltaEngine';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.CAUSAL_OUTPUT??'docs/evidence/integrated-rpg';
await mkdir(out,{recursive:true});
const key=careerVariant('?sportfirst=7').key,xKey=careerVariant('?sportfirst=6').key,ixKey=careerVariant('?sportfirst=5').key,oldKey=careerVariant('?sportfirst=3').key,viiiKey=careerVariant('?sportfirst=4').key;
const seed=1796600000800,old=serializeDelta(createSportFirst(seed,true,true)),viii=serializeDelta(createSportFirst(seed,true,true,true)),ix=serializeDelta(createSportFirst(seed,true,true,'causal_v2')),x=serializeDelta(createSportFirst(seed,true,true,'causal_v3'));
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const results=[],errors=[];
try{
 for(const ru of [false,true]){
  const width=ru?320:393;
  const ctx=await b.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({oldKey,old,viiiKey,viii,ixKey,ix,xKey,x})=>{if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);if(!localStorage.getItem(viiiKey))localStorage.setItem(viiiKey,viii);if(!localStorage.getItem(ixKey))localStorage.setItem(ixKey,ix);if(!localStorage.getItem(xKey))localStorage.setItem(xKey,x);},{oldKey,old,viiiKey,viii,ixKey,ix,xKey,x});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const url=(process.env.SMOKE_URL??'http://127.0.0.1:4698')+'/delta/?sportfirst=7'+(ru?'&lang=ru':'');
   await p.clock.setFixedTime(new Date(seed));await p.goto(url);
   await p.getByTestId('v10e-home-play').tap();await p.getByTestId('rally-court').waitFor();
   const cue=p.getByTestId('causal-exchange-live');
   await p.getByTestId('speed-1x').tap();
   const play=p.getByTestId('match-play-pause');
   // Reduced-motion starts paused. Play actual strokes instead of skipping the
   // evaluated cue, which can otherwise jump directly to the bench changeover.
   await play.tap();
   await cue.waitFor({timeout:45000});
   await play.tap();
   const cueText=await cue.textContent();assert.ok(cueText);assert.ok(await p.getByTestId('net-possession-live').isVisible());
   await cue.scrollIntoViewIfNeeded();
   await p.screenshot({path:out+'/'+(ru?'ru320':'en393')+'-match.png',animations:'disabled'});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   const draft=await read();assert.ok(draft?.draft);
   await p.reload();
   const reload=await read();assert.deepEqual(reload.draft,draft.draft);
   const resume=p.getByTestId('v10e-home-play');if(await resume.isVisible())await resume.tap();
   await p.getByTestId('rally-court').waitFor();
   await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).tap();
   await p.getByTestId('delta-receipt').waitFor();
   const settled=await read();assert.equal(settled.matchSeq,1);assert.ok(settled.last.match.events.some(e=>e.causalExchange?.version==='causal_v4'));
   await p.reload();assert.equal((await read()).matchSeq,1);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),viiiKey),viii);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),ixKey),ix);assert.equal(await p.evaluate(k=>localStorage.getItem(k),xKey),x);
   results.push({locale:ru?'ru':'en',width,cue:cueText,draftReload:true,settledOnce:true,comparatorUnchanged:true});
  }finally{await ctx.close();}
 }

 for(const ru of [false,true]){
  const width=ru?320:393,ctx=await b.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   const raw=await readFile('/tmp/mcxi-barrier-save.json','utf8'),initial=deserializeDelta(raw);assert.ok(initial?.last?.champion);
   await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date(initial.clockMs));
   const url=(process.env.SMOKE_URL??'http://127.0.0.1:4699')+'/delta/?sportfirst=7'+(ru?'&lang=ru':'');
   await p.goto(url);
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const started=Date.now();
   await p.getByRole('button',{name:ru?'Спортсмен':'Athlete',exact:true}).tap();
   const evidence=p.getByTestId('rpg-defeat-evidence');await evidence.waitFor();
   await evidence.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+(ru?'ru320':'en393')+'-defeat.png',animations:'disabled'});
   await p.getByTestId('v10f-comeback-train').tap();
   await p.waitForFunction(k=>{const v=localStorage.getItem(k);return v&&JSON.parse(JSON.parse(v).payload).development.home!==null;},key);
   const train=await read();assert.ok(train.development.home);
   await p.clock.setFixedTime(new Date(initial.clockMs+300000));
   await p.waitForFunction(k=>{const v=localStorage.getItem(k);return v&&JSON.parse(JSON.parse(v).payload).development.home===null;},key);
   const trained=await read();assert.ok(trained.athlete.axes.agility>initial.athlete.axes.agility);
   const tree=p.getByTestId('rpg-talents');await tree.locator('summary').tap();
   await p.getByTestId('rpg-branch-agility').tap();
   await p.getByTestId('rpg-minor').tap();await p.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).rpg.active.includes('agility'),key);
   await p.getByTestId('rpg-signature').tap();await p.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).equipped==='agility',key);
   const learned=await read();assert.deepEqual(learned.rpg.active,['agility']);assert.equal(learned.equipped,'agility');assert.equal(learned.xp,trained.xp-45);assert.deepEqual(learned.last,initial.last);
   await p.getByTestId('rpg-branch-control').tap();assert.ok(await p.getByTestId('rpg-minor').isDisabled());
   await p.getByTestId('rpg-branch-agility').tap();
   await tree.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+(ru?'ru320':'en393')+'-talents.png',animations:'disabled'});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   await p.reload();await p.getByRole('button',{name:ru?'Спортсмен':'Athlete',exact:true}).tap();
   const again=p.getByTestId('rpg-talents');await again.locator('summary').tap();await p.getByTestId('rpg-branch-agility').tap();
   await p.getByTestId('rpg-minor').tap();await p.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).rpg.active.length===0,key);assert.deepEqual((await read()).rpg.learned,['agility']);await p.getByTestId('rpg-minor').tap();await p.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).rpg.active.includes('agility'),key);assert.equal((await read()).xp,learned.xp);
   const uiElapsedMs=Date.now()-started;
   await p.getByRole('button',{name:ru?'Корт':'Court',exact:true}).tap();await p.getByTestId('delta-champion').tap();await p.getByTestId('rally-court').waitFor();
   const draft=await read();assert.equal(draft.draft.rivalName,initial.last.match.opponentName);assert.deepEqual(draft.draft.rivalAxes,initial.last.rivalAxes);assert.equal(draft.draft.choices.balanced.rpg.signature,'agility');assert.equal(draft.draft.choices.balanced.rpg.activeMask,2);
   await p.reload();assert.deepEqual((await read()).draft,draft.draft);
   await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).tap();await p.getByTestId('delta-receipt').waitFor();
   assert.equal((await read()).matchSeq,initial.matchSeq+1);
   results.push({locale:ru?'ru':'en',width,earnedBarrier:true,observedDefeat:true,freePreparation:true,modeledPrepMs:300000,uiElapsedMs,talentXp:45,sharedCapacityEnforced:true,learnedKnowledgeRetained:true,freeReactivation:true,unchangedRival:true,frozenTalentReload:true,settledOnce:true});
  }finally{await ctx.close();}
 }

 // Two same-origin tabs load the same saved, already selected encounter. Both
 // request completion in a race. Verify one durable settlement, not two awards.
 {
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   const fresh=deserializeDelta(await readFile('/tmp/mcxi-prepared-save.json','utf8'));assert.ok(fresh?.rpg?.active.length&&fresh.equipped);
   const {lockDeltaTactic}=await import('../src/experimental/w19/deltaEngine');
   const draft=lockDeltaTactic(prepareDeltaMatch(fresh,true,'balanced'),'balanced');
   const raw=serializeDelta(draft);
   await ctx.addInitScript(({key,raw,oldKey,old,viiiKey,viii,ixKey,ix,xKey,x})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);
    if(!localStorage.getItem(viiiKey))localStorage.setItem(viiiKey,viii);
    if(!localStorage.getItem(ixKey))localStorage.setItem(ixKey,ix);if(!localStorage.getItem(xKey))localStorage.setItem(xKey,x);
   },{key,raw,oldKey,old,viiiKey,viii,ixKey,ix,xKey,x});
   const p=await ctx.newPage(),q=await ctx.newPage();
   for(const page of [p,q]){page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date(fresh.clockMs));}
   const url=(process.env.SMOKE_URL??'http://127.0.0.1:4698')+'/delta/?sportfirst=7';
   await Promise.all([p.goto(url),q.goto(url)]);
   await Promise.all([p.getByTestId('rally-court').waitFor(),q.getByTestId('rally-court').waitFor()]);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),raw);
   await Promise.all([p.getByRole('button',{name:'See result',exact:true}).click(),q.getByRole('button',{name:'See result',exact:true}).click()]);
   await p.waitForFunction(({k,seq})=>{const v=localStorage.getItem(k);return v&&JSON.parse(JSON.parse(v).payload).matchSeq===seq;},{k:key,seq:fresh.matchSeq+1});
   const settled=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const {settleDeltaMatch}=await import('../src/experimental/w19/deltaEngine');
   const expected=deserializeDelta(serializeDelta(settleDeltaMatch(draft,'balanced')));
   assert.deepEqual(settled,expected);
   await Promise.all([p.reload(),q.reload()]);
   const after=await p.evaluate(k=>localStorage.getItem(k),key);
   assert.deepEqual(deserializeDelta(after),expected);
   assert.equal(await q.evaluate(k=>localStorage.getItem(k),key),after);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),viiiKey),viii);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),ixKey),ix);assert.equal(await p.evaluate(k=>localStorage.getItem(k),xKey),x);
   results.push({race:'same selected match concurrent result',matchSeq:settled.matchSeq,cash:settled.athlete.economy.cashCents,xp:settled.xp,points:settled.equipment.points,entitlements:settled.equipment.cases.length,exactExpectedSettlement:true,comparatorsUnchanged:true});
  }finally{await ctx.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/browser.json',JSON.stringify({results,errors},null,2));}
console.log(JSON.stringify(results));
