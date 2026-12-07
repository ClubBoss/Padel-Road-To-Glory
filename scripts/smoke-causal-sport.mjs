import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {prepareDeltaMatch} from '../src/experimental/w19/deltaEngine';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.CAUSAL_OUTPUT??'docs/evidence/causal-sport';
await mkdir(out,{recursive:true});
const key=careerVariant('?sportfirst=4').key,oldKey=careerVariant('?sportfirst=3').key;
const seed=1796600000800,old=serializeDelta(createSportFirst(seed,true,true));
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const results=[],errors=[];
try{
 for(const ru of [false,true]){
  const width=ru?320:393;
  const ctx=await b.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({oldKey,old})=>{if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old)},{oldKey,old});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const url=(process.env.SMOKE_URL??'http://127.0.0.1:4698')+'/delta/?sportfirst=4'+(ru?'&lang=ru':'');
   await p.clock.setFixedTime(new Date(seed));await p.goto(url);
   await p.getByTestId('v10e-home-play').tap();await p.getByTestId('rally-court').waitFor();
   await p.getByTestId('match-play-pause').tap();
   const cue=p.getByTestId('causal-exchange-live');
   for(let i=0;i<14&&!await cue.isVisible();i++){
    const next=p.getByRole('button',{name:ru?/^(Далее|Момент)$/:/^(Next|Next key)$/});
    if(await next.isEnabled())await next.tap();else break;
   }
   if(!await cue.isVisible()){
    await p.getByTestId('match-play-pause').tap();await cue.waitFor({timeout:20000});
   }
   const cueText=await cue.textContent();assert.ok(cueText);
   await cue.scrollIntoViewIfNeeded();
   await p.screenshot({path:out+'/'+(ru?'ru320':'en393')+'-causal.png',animations:'disabled'});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   const draft=await read();assert.ok(draft?.draft);
   await p.reload();
   const reload=await read();assert.deepEqual(reload.draft,draft.draft);
   const resume=p.getByTestId('v10e-home-play');if(await resume.isVisible())await resume.tap();
   await p.getByTestId('rally-court').waitFor();
   await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).tap();
   await p.getByTestId('delta-receipt').waitFor();
   const settled=await read();assert.equal(settled.matchSeq,1);assert.ok(settled.last.match.events.some(e=>e.causalExchange));
   await p.reload();assert.equal((await read()).matchSeq,1);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
   results.push({locale:ru?'ru':'en',width,cue:cueText,draftReload:true,settledOnce:true,comparatorUnchanged:true});
  }finally{await ctx.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/browser.json',JSON.stringify({results,errors},null,2));}
console.log(JSON.stringify(results));
