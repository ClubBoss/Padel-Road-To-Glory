import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {careerVariant,PR41_KEY} from '../src/experimental/v8c/variant';
import {createDelta,prepareDeltaMatch} from '../src/experimental/w19/deltaEngine';
import {serializeDelta} from '../src/experimental/w19/deltaStorage';
import {initializeEquipment} from '../src/experimental/v10b/rewards';

const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.V10C_OUTPUT??'artifacts/v10c';
await mkdir(out,{recursive:true});
const results=[],errors=[],screens=[];
const seed=Array.from({length:150},(_,i)=>1796600000000+i).find(n=>prepareDeltaMatch(createDelta(n),false,'balanced').draft?.choices.balanced.winner==='player_pair');
assert.ok(seed);
const snapshot=async(p,name)=>{await p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});screens.push(name+'.png');};
async function run({base=false,width=393,ru=false,large=false,legacy,fallback=false}={},fn){
 const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:process.env.V10C_SINGLE_PROCESS==='1'?['--single-process','--disable-gpu']:['--enable-unsafe-swiftshader']});
 try{
 const context=await b.newContext({viewport:{width,height:852},hasTouch:width<800,isMobile:width<800,reducedMotion:'reduce',deviceScaleFactor:1});
 if(fallback)await context.addInitScript(()=>Object.defineProperty(navigator,'locks',{configurable:true,value:undefined}));
 const p=await context.newPage();p.setDefaultTimeout(10000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const query=(base?'v10b=1':'v10c=1')+(ru?'&lang=ru':'')+(legacy?'&import=pr41':'');
 const key=careerVariant(query).key;
 const url=(base?(process.env.V10C_BASELINE_URL??'http://127.0.0.1:4390'):(process.env.SMOKE_URL??'http://127.0.0.1:4391'))+'/delta/?'+query;
 if(legacy)await p.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key:PR41_KEY,raw:serializeDelta(legacy)});
 await p.clock.setFixedTime(new Date(seed));await p.goto(url);await p.getByTestId('w19-delta').waitFor();
 if(large)await p.evaluate(()=>document.documentElement.style.fontSize='150%');
 const read=()=>p.evaluate(k=>localStorage.getItem(k)?JSON.parse(JSON.parse(localStorage.getItem(k)).payload):null,key);
 const wait=async(path,value)=>p.waitForFunction(({key,path,value})=>{const r=localStorage.getItem(key);return r&&path.reduce((x,k)=>x?.[k],JSON.parse(JSON.parse(r).payload))===value;},{key,path,value});
 const tap=async loc=>width<800?loc.tap():loc.click();
 const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
 return await fn({p,read,wait,tap,button,url,overflow,key,context});
 }finally{await b.close();}
}
async function play(r){await r.tap(r.button('Head to court'));await r.tap(r.p.getByTestId('delta-play'));await r.tap(r.button('See result'));await r.p.getByTestId('delta-receipt').waitFor();return r.read();}
try{
 const first=await run({base:true},async r=>{await snapshot(r.p,'pr41-home-393');const s=await play(r);await snapshot(r.p,'pr41-result-393');return s;});
 await run({},async r=>{
  await snapshot(r.p,'v10c-home-393');const s=await play(r);
  assert.deepEqual(s.last,first.last);assert.deepEqual(s.equipment,first.equipment);assert.equal(s.athlete.economy.cashCents,first.athlete.economy.cashCents);
  await snapshot(r.p,'v10c-result-393');
  await r.tap(r.button('Open case'));await r.p.getByTestId('v10b-case-result').waitFor();
  await r.tap(r.button('Compare racket'));await r.tap(r.button('Equip racket'));const item=(await r.read()).equipment.cases[0].receipt.item;await r.wait(['equipment','equipped'],item);
  await r.p.goto(r.url);await r.p.getByTestId('v10c-train-anchor').waitFor();await r.tap(r.p.getByTestId('v10c-train-anchor'));
  const panel=r.p.getByTestId('v10c-development');await panel.waitFor();
  await r.tap(panel.getByRole('button',{name:/Power/}));
  await r.tap(r.p.getByTestId('v10c-start-home'));await r.wait(['development','home','axis'],'power');
  await snapshot(r.p,'v10c-training-393');
  await r.tap(panel.locator('summary').filter({hasText:'Coach Elena'}));await r.tap(r.p.getByTestId('v10c-start-coach'));await r.wait(['development','appointments'],1);
  await snapshot(r.p,'v10c-coaching-393');
  await r.p.clock.setFixedTime(new Date(seed+90_000));await r.p.reload();await r.wait(['development','coach'],null);await r.wait(['development','home'],null);
  const trained=await r.read();assert.ok(trained.athlete.axes.power>s.athlete.axes.power||trained.development.effort.power>0);
  await r.tap(r.p.getByTestId('v10c-train-anchor'));await r.tap(panel.getByRole('button',{name:/Power/}));await r.tap(panel.locator('summary').filter({hasText:'Improve your training corner'}));await r.tap(r.p.getByTestId('v10c-buy-training-equipment'));
  await r.wait(['development','equipment',0],'power');
  const bought=await r.read();assert.equal(trained.athlete.economy.cashCents-bought.athlete.economy.cashCents,2000);
  await r.p.getByTestId('v10c-home-training-art').scrollIntoViewIfNeeded();await snapshot(r.p,'v10c-investment-393');
  assert.ok(await r.overflow());await r.p.reload();await r.wait(['development','equipment',0],'power');
  assert.equal((await r.read()).athlete.axes.power,bought.athlete.axes.power);await play(r);assert.equal((await r.read()).matchSeq,2);
  results.push({matchedFirst:s.last,frame:item,trainingBefore:s.athlete.axes,trainingAfter:trained.athlete.axes,homeEquipment:bought.development.equipment,nextMatch:true});
 });
 for(const width of [320,375,393,430,1440])await run({width,ru:width===320||width===430,large:width===320},async r=>{
  const anchor=r.p.getByTestId('v10c-train-anchor');await anchor.focus();await r.p.keyboard.press('Enter');
  await r.p.getByTestId('v10c-development').waitFor();
  const box=await anchor.boundingBox();assert.ok(box.width>=44&&box.height>=44);assert.ok(await r.overflow());
  await snapshot(r.p,'v10c-width-'+width);results.push({width,keyboard:true,overflow:false,locale:width===320||width===430?'ru':'en'});
 });
 await run({legacy:first},async r=>{
  await r.p.clock.setFixedTime(new Date(seed+1000));await r.wait(['matchSeq'],first.matchSeq);const copied=await r.read();assert.deepEqual(copied.equipment,first.equipment);assert.deepEqual(copied.athlete.axes,first.athlete.axes);assert.equal(copied.xp,first.xp);assert.equal(copied.athlete.economy.cashCents,first.athlete.economy.cashCents);
  const old=await r.p.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload),PR41_KEY);assert.deepEqual(old,first);results.push({migration:true});
 });
 await run({},async r=>{
  const other=await r.context.newPage();await other.clock.setFixedTime(new Date(seed));await other.goto(r.url);await other.getByTestId('w19-delta').waitFor();
  await r.tap(r.p.getByTestId('v10c-train-anchor'));await r.tap(r.p.getByTestId('v10c-start-home'));await r.wait(['development','home','axis'],'control');
  await other.getByText(/Delta changed in another tab/).first().waitFor();
  await r.p.clock.setFixedTime(new Date(seed+60_000));await r.wait(['development','home'],null);
  const once=await r.read();assert.equal(once.development.effort.control,12);
  await other.reload();await other.clock.setFixedTime(new Date(seed+60_000));await other.getByTestId('w19-delta').waitFor();
  assert.equal((await r.read()).development.effort.control,12);await other.close();results.push({concurrentTabs:true,progressExactlyOnce:true});
 });
 for(const fallback of [false,true])await run({fallback},async r=>{
  await r.tap(r.p.getByTestId('v10c-train-anchor'));
  const panel=r.p.getByTestId('v10c-development');
  await r.tap(panel.locator('summary').filter({hasText:'Improve your training corner'}));
  const second=await r.context.newPage();await second.clock.setFixedTime(new Date(seed));await second.goto(r.url);
  await second.getByTestId('v10c-train-anchor').tap();
  await second.getByTestId('v10c-development').locator('summary').filter({hasText:'Improve your training corner'}).tap();
  const original=(await r.read())?.athlete.economy.cashCents??18500;
  await Promise.allSettled([r.p.getByTestId('v10c-buy-training-equipment').tap({timeout:2500}),second.getByTestId('v10c-buy-training-equipment').tap({timeout:2500})]);
  await r.wait(['development','equipment',0],'control');
  const saved=await r.read();assert.equal(saved.athlete.economy.cashCents,original-2000);assert.deepEqual(saved.development.equipment,['control']);
  await second.close();await r.p.reload();await r.wait(['development','equipment',0],'control');assert.equal((await r.read()).athlete.economy.cashCents,original-2000);
  results.push({concurrentPurchase:true,lock:fallback?'indexedDB':'web locks',cashDebit:2000});
 });
 await run({},async r=>{
   await r.tap(r.p.getByTestId('v10c-train-anchor'));await r.tap(r.p.getByTestId('v10c-start-extended'));await r.wait(['development','home','durationMs'],1800000);
   const before=await r.read();await r.p.clock.setFixedTime(new Date(seed+8*3600000));await r.p.reload();await r.wait(['development','home'],null);
   const after=await r.read();assert.ok(after.athlete.axes.control>before.athlete.axes.control);assert.equal(after.xp,before.xp);
   await r.p.reload();assert.deepEqual((await r.read()).athlete.axes,after.athlete.axes);
   results.push({extendedReturn:true,axesBefore:before.athlete.axes,axesAfter:after.athlete.axes});
 });
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/browser.json',JSON.stringify({results,errors,screens},null,2));}
console.log('V10.C browser PASS',results.length,'scenarios',screens.length,'screenshots');
