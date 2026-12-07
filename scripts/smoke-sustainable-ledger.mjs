import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {careerVariant} from '../src/experimental/v8c/variant';
import {deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {openEquipmentCase} from '../src/experimental/v10b/rewards';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.RENEWAL_BROWSER_OUTPUT??'artifacts/sustainable-ledger';
await mkdir(out,{recursive:true});
const raw=await readFile(process.env.RENEWAL_BROWSER_FIXTURE,'utf8');
const fixture=deserializeDelta(raw);assert.ok(fixture);
const pending=fixture.equipment.cases.find(c=>!c.receipt);assert.ok(pending);
assert.ok(fixture.equipment.cases.length>64);
const expected=openEquipmentCase(fixture,pending.id);
const errors=[],results=[];
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
try{
 for(const ru of [false,true]){
  const query='v10f=1'+(ru?'&lang=ru':'');
  const key=careerVariant(query).key;
  const url=(process.env.SMOKE_URL??'http://127.0.0.1:4695')+'/delta/?'+query;
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
   const p=await ctx.newPage();p.setDefaultTimeout(12000);
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await p.clock.setFixedTime(new Date(fixture.clockMs));await p.goto(url);
   await p.getByTestId('w19-delta').waitFor();
   await p.getByRole('button',{name:ru?'Спортсмен':'Athlete',exact:true}).tap();
   const locker=p.getByTestId('v10b-locker');await locker.waitFor();
   await locker.locator('summary').filter({hasText:ru?'Неоткрытые кейсы':'Unopened racket cases'}).tap();
   const card=locker.locator('[data-case-id="'+pending.id+'"]');
   await card.getByRole('button',{name:ru?'Без анимации':'Quick open',exact:true}).tap();
   await card.getByTestId('v10b-case-result').waitFor();
   await p.waitForFunction(({key,id})=>{
    const data=JSON.parse(JSON.parse(localStorage.getItem(key)).payload);
    return data.equipment.packedCases.some(row=>row[0]===id&&row[4]!==null);
   },{key,id:pending.id});
   const saved=await p.evaluate(k=>localStorage.getItem(k),key);
   const state=deserializeDelta(saved);assert.ok(state);
   assert.deepEqual(state.equipment,expected.equipment);
   assert.equal(state.equipment.cases.length,fixture.equipment.cases.length);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   await card.scrollIntoViewIfNeeded();
   await p.screenshot({path:out+'/'+(ru?'ru':'en')+'-packed-open.png',animations:'disabled'});
   await p.reload();await p.getByTestId('w19-delta').waitFor();
   const after=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));assert.ok(after);
   assert.deepEqual(after.equipment,state.equipment);
   results.push({locale:ru?'ru':'en',cases:after.equipment.cases.length,points:after.equipment.points,caseId:pending.id,once:true,reload:true});
  }finally{await ctx.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/browser.json',JSON.stringify({results,errors},null,2));}
console.log('packed ledger browser PASS',results);
