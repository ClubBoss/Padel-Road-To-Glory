import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {prepareDeltaMatch} from '../src/experimental/w19/deltaEngine';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.CAUSAL_OUTPUT??'docs/evidence/net-initiative';
await mkdir(out,{recursive:true});
const key=careerVariant('?sportfirst=6').key,ixKey=careerVariant('?sportfirst=5').key,oldKey=careerVariant('?sportfirst=3').key,viiiKey=careerVariant('?sportfirst=4').key;
const seed=1796600000800,old=serializeDelta(createSportFirst(seed,true,true)),viii=serializeDelta(createSportFirst(seed,true,true,true)),ix=serializeDelta(createSportFirst(seed,true,true,'causal_v2'));
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const results=[],errors=[];
try{
 for(const ru of [false,true]){
  const width=ru?320:393;
  const ctx=await b.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({oldKey,old,viiiKey,viii,ixKey,ix})=>{if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);if(!localStorage.getItem(viiiKey))localStorage.setItem(viiiKey,viii);if(!localStorage.getItem(ixKey))localStorage.setItem(ixKey,ix);},{oldKey,old,viiiKey,viii,ixKey,ix});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const url=(process.env.SMOKE_URL??'http://127.0.0.1:4698')+'/delta/?sportfirst=6'+(ru?'&lang=ru':'');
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
   await p.screenshot({path:out+'/'+(ru?'ru320':'en393')+'-net.png',animations:'disabled'});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   const draft=await read();assert.ok(draft?.draft);
   await p.reload();
   const reload=await read();assert.deepEqual(reload.draft,draft.draft);
   const resume=p.getByTestId('v10e-home-play');if(await resume.isVisible())await resume.tap();
   await p.getByTestId('rally-court').waitFor();
   await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).tap();
   await p.getByTestId('delta-receipt').waitFor();
   const settled=await read();assert.equal(settled.matchSeq,1);assert.ok(settled.last.match.events.some(e=>e.causalExchange?.version==='causal_v3'));
   await p.reload();assert.equal((await read()).matchSeq,1);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),viiiKey),viii);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),ixKey),ix);
   results.push({locale:ru?'ru':'en',width,cue:cueText,draftReload:true,settledOnce:true,comparatorUnchanged:true});
  }finally{await ctx.close();}
 }
 // Two same-origin tabs load the same saved, already selected encounter. Both
 // request completion in a race. Verify one durable settlement, not two awards.
 {
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   const fresh=createSportFirst(seed+17,true,true,'causal_v3');
   const {lockDeltaTactic}=await import('../src/experimental/w19/deltaEngine');
   const draft=lockDeltaTactic(prepareDeltaMatch(fresh,false,'balanced'),'balanced');
   const raw=serializeDelta(draft);
   await ctx.addInitScript(({key,raw,oldKey,old,viiiKey,viii,ixKey,ix})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);
    if(!localStorage.getItem(viiiKey))localStorage.setItem(viiiKey,viii);
    if(!localStorage.getItem(ixKey))localStorage.setItem(ixKey,ix);
   },{key,raw,oldKey,old,viiiKey,viii,ixKey,ix});
   const p=await ctx.newPage(),q=await ctx.newPage();
   for(const page of [p,q]){page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date(seed+17));}
   const url=(process.env.SMOKE_URL??'http://127.0.0.1:4698')+'/delta/?sportfirst=6';
   await Promise.all([p.goto(url),q.goto(url)]);
   await Promise.all([p.getByTestId('rally-court').waitFor(),q.getByTestId('rally-court').waitFor()]);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),raw);
   await Promise.all([p.getByRole('button',{name:'See result',exact:true}).click(),q.getByRole('button',{name:'See result',exact:true}).click()]);
   await p.waitForFunction(k=>{const v=localStorage.getItem(k);return v&&JSON.parse(JSON.parse(v).payload).matchSeq===1;},key);
   const settled=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const {settleDeltaMatch}=await import('../src/experimental/w19/deltaEngine');
   const expected=settleDeltaMatch(draft,'balanced');
   assert.deepEqual(settled,expected);
   await Promise.all([p.reload(),q.reload()]);
   const after=await p.evaluate(k=>localStorage.getItem(k),key);
   assert.deepEqual(deserializeDelta(after),expected);
   assert.equal(await q.evaluate(k=>localStorage.getItem(k),key),after);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),viiiKey),viii);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),ixKey),ix);
   results.push({race:'same selected match concurrent result',matchSeq:settled.matchSeq,cash:settled.athlete.economy.cashCents,xp:settled.xp,points:settled.equipment.points,entitlements:settled.equipment.cases.length,exactExpectedSettlement:true,comparatorsUnchanged:true});
  }finally{await ctx.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/browser.json',JSON.stringify({results,errors},null,2));}
console.log(JSON.stringify(results));
