import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createArchiveCareer,createSportFirst} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4789';
const out='docs/evidence/bplus/browser';mkdirSync(out,{recursive:true});
const seed=1796700000800, axes=['power','agility','control'];
const legacyKey=careerVariant('?sportfirst=9').key,legacy=serializeDelta(createSportFirst(seed,true,true,'causal_v4'));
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
 for(const [mode,width,ru,large] of [['sport',393,false,false],['focus',320,true,true]]){
  const route='?sportfirst=bplus-'+mode+(ru?'&lang=ru':''),key=careerVariant(route).key;
  const s=earned(mode), raw=serializeDelta(s);assert.ok(deserializeDelta(raw));
  const ctx=await b.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  await ctx.tracing.start({screenshots:true,snapshots:true,sources:false});
  await ctx.addInitScript(({key,raw,legacyKey,legacy,large})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);if(!localStorage.getItem(legacyKey))localStorage.setItem(legacyKey,legacy);if(large)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{key,raw,legacyKey,legacy,large});
  const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));
  await p.goto(root+'/delta/'+route);await p.getByTestId('archive-pp').waitFor();await overflow(p);await snap(p,mode+'-home');
  await nav(p,ru?'Магазин':'Shop');await p.getByTestId('archive-shop').waitFor();await overflow(p);await snap(p,mode+'-shop');
  const old=await get(p,key);const first=p.locator('[data-testid=archive-shop] details').first();if(!(await first.evaluate(e=>e.open)))await first.locator('summary').click();
  const button=first.getByRole('button',{name:mode==='focus'?(ru?'Купить и открыть целевой':'Buy & open Focus'):(ru?'Купить и открыть спортивный':'Buy & open Sport'),exact:true});
  if(mode==='focus'){
   const sel=first.locator('select');for(const slot of ['racket','shoes','jersey','shorts','overgrip','wristband']){await sel.selectOption(slot);if(await button.isEnabled())break;}
  }
  assert.ok(await button.isEnabled());await button.click();const price=(mode==='focus'?28:12);
  const bought=await wait(p,key,x=>x.archive.cases.length===old.archive.cases.length+1);
  assert.equal(bought.archive.ppHalf,old.archive.ppHalf-2*price);await snap(p,mode+'-reward');await overflow(p);
  await nav(p,ru?'Спортсмен':'Athlete');await p.getByTestId('archive-locker').waitFor();await overflow(p);
  const equip=p.getByTestId('archive-locker').getByRole('button',{name:ru?/^Экипировать /:/^Equip /}).first();
  await equip.click();const equipped=await wait(p,key,x=>Object.keys(x.archive.equipped).length>0);await snap(p,mode+'-collection');await overflow(p);
  await p.reload();const restored=await wait(p,key,x=>x.archive.revision===equipped.archive.revision);assert.deepEqual(restored.archive,equipped.archive);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacyKey),legacy);
  await nav(p,ru?'Дом':'Home');await p.getByTestId('v10e-home-play').click();await p.getByTestId('rally-court').waitFor();await overflow(p);await snap(p,mode+'-court');
  const frozen=await wait(p,key,x=>Boolean(x.draft)); await p.reload(); await p.getByTestId('rally-court').waitFor();
  const resumed=await wait(p,key,x=>Boolean(x.draft));assert.deepEqual(resumed.draft,frozen.draft);assert.deepEqual(resumed.archive,frozen.archive);
  await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).click();
  const played=await wait(p,key,x=>x.matchSeq===s.matchSeq+1&&!x.draft);assert.ok(played.last.archiveLoadout);
  await snap(p,mode+'-settled');await p.reload();assert.equal((await wait(p,key,x=>x.matchSeq===played.matchSeq)).archive.cases.length,played.archive.cases.length);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacyKey),legacy);
  results.push({mode,width,ru,large,checkpointSeq:s.matchSeq,purchased:price,equipped:Object.keys(equipped.archive.equipped),reloaded:true,nativeSet:played.matchSeq,legacyUnchanged:true});
  await ctx.tracing.stop({path:out+'/'+mode+'-trace.zip'});await ctx.close();
 }
 // Concurrent same-revision purchases, same origin and real shared storage.
 {
  const key=careerVariant('?sportfirst=bplus-sport').key,s=earned('sport'),raw=serializeDelta(s);
  const ctx=await b.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
  await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
  const pages=await Promise.all([ctx.newPage(),ctx.newPage()]);
  const buttons=[];
  for(const p of pages){p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));await p.goto(root+'/delta/?sportfirst=bplus-sport');await nav(p,'Shop');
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
 // Clean, unseeded browser boot (not the earned checkpoint smoke).
 const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));const key=careerVariant('?sportfirst=bplus-sport').key;
 await p.goto(root+'/delta/?sportfirst=bplus-sport');const fresh=await wait(p,key,s=>s.matchSeq===0);assert.equal(fresh.archive.ppHalf,0);
 await p.getByTestId('v10e-home-play').click();await p.getByTestId('rally-court').waitFor();
 await p.getByRole('button',{name:'See result',exact:true}).click();const first=await wait(p,key,s=>s.matchSeq===1&&!s.draft);
 await snap(p,'fresh-first-set');results.push({fresh:true,firstSet:first.matchSeq,winner:first.last.match.winner});await ctx.close();
 assert.deepEqual(errors,[]);
}finally{writeFileSync(out+'/result.json',JSON.stringify({results,errors},null,2));await b.close();}
console.log(JSON.stringify({results,errors}));
