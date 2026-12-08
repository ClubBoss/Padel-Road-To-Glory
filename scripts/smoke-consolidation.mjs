import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4698';
const out='docs/evidence/consolidation',key=careerVariant('?sportfirst=8').key,oldKey=careerVariant('?sportfirst=7').key;
const seed=1796700000800,old=serializeDelta(createSportFirst(seed,true,true,'causal_v4'));
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const results=[],errors=[];
try{
 for(const ru of [false,true]){
  const width=ru?320:393,ctx=await b.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try{
   const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
   await ctx.addInitScript(({oldKey,old})=>{if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);},{oldKey,old});
   await p.clock.setFixedTime(new Date(seed));
   await p.goto(root+'/delta/?sportfirst=8'+(ru?'&lang=ru':''));
   await p.getByTestId('v10e-home-play').waitFor();
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   await p.getByRole('button',{name:ru?'Спортсмен':'Athlete',exact:true}).tap();
   await p.getByTestId('kit-slot-racket').tap();
   await p.getByTestId('kit-item-borrowed').tap();
   const dialog=p.getByRole('dialog');await dialog.waitFor();assert.ok(await dialog.isVisible());
   await p.screenshot({path:out+'/'+(ru?'ru320':'en393')+'-equipment.png',animations:'disabled'});
   await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   await p.getByRole('button',{name:ru?'Закрыть':'Close',exact:true}).count();
   await p.goto(root+'/delta/?sportfirst=8'+(ru?'&lang=ru':''));
   await p.getByTestId('v10e-home-play').tap();await p.getByTestId('rally-court').waitFor();
   const d=await read();assert.ok(d?.draft);
   await p.screenshot({path:out+'/'+(ru?'ru320':'en393')+'-match.png',animations:'disabled'});
   await p.reload();assert.deepEqual((await read()).draft,d.draft);
   const resume=p.getByTestId('v10e-home-play');if(await resume.isVisible())await resume.tap();
   await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).tap();
   await p.getByTestId('delta-receipt').waitFor();
   const settled=await read();assert.equal(settled.matchSeq,1);
   await p.reload();assert.equal((await read()).matchSeq,1);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
   results.push({locale:ru?'ru':'en',width,dialog:true,escape:true,comparator:true,frozenReload:true,settledOnce:true});
  }finally{await ctx.close();}
 }
 for(const kind of ['deep','short']){
  const p=await b.newPage({viewport:{width:728,height:396},deviceScaleFactor:1});
  await p.goto(root+'/delta/?sportfirst=8');
  await p.setContent(await readFile(resolve(out,kind+'.html'),'utf8'),{waitUntil:'networkidle'});
  assert.equal(await p.locator('svg[data-testid="rally-court"]').count(),2);
  assert.equal(await p.locator('[data-lob-depth="'+kind+'"]').count(),1);
  assert.equal(await p.getByTestId('active-shot-badge').count(),0);
  await p.screenshot({path:out+'/'+kind+'-replay.png'});await p.close();
  results.push({replay:kind,recordedTwoFrames:true,captionFree:true});
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/browser.json',JSON.stringify({results,errors},null,2));}
console.log(JSON.stringify(results));
