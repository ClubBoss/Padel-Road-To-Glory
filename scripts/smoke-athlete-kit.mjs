import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {openEquipmentCase,buyKnownTarget,pointPurchaseEligibility} from '../src/experimental/v10b/rewards';
import {frameIds} from '../src/experimental/v10b/catalog';
import {ownedAccessories,equipAccessory} from '../src/experimental/v10h/athleteKit';
import {prepareDeltaMatch,settleDeltaMatch,canPlayChampion,advanceDelta,startDeltaStudy,improveDeltaAxis,effectiveAxes} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.KIT_OUTPUT??'artifacts/athlete-kit';
await mkdir(out,{recursive:true});
const key=careerVariant('?sportfirst=3').key,oldKey=careerVariant('?sportfirst=2').key,a4Key=careerVariant('?sportfirst=1').key;
const seed=Array.from({length:100},(_,i)=>1796600000700+i).find(n=>prepareDeltaMatch(createSportFirst(n,true,true),false,'balanced').draft.choices.balanced.winner==='player_pair');
const old=serializeDelta(createSportFirst(seed,true)),a4=serializeDelta(createSportFirst(seed));
let fixture=createSportFirst(1796600000800,true,true);
for(let i=0;i<100&&fixture.cleared<2;i++){
 const axis=['power','agility','control'][i%3];
 if(i%4===0)fixture=advanceDelta(startDeltaStudy(startHomeProgram(fixture,axis,true)),fixture.clockMs+300000);
 fixture=settleDeltaMatch(prepareDeltaMatch(fixture,canPlayChampion(fixture),'balanced'),'balanced');
 for(const c of fixture.equipment.cases.filter(c=>!c.receipt))fixture=openEquipmentCase(fixture,c.id);
 fixture=improveDeltaAxis(fixture,axis);
}
assert.ok(fixture.cleared>=2&&ownedAccessories(fixture).includes('shoe-stable'));
let targetFixture,targetId;
for(let n=0;n<12&&!targetFixture;n++){
 let x=createSportFirst(1796600000800+n,true,true);
 for(let i=0;i<100;i++){
  const axis=['power','agility','control'][i%3];
  if(i%4===0)x=advanceDelta(startDeltaStudy(startHomeProgram(x,axis,true)),x.clockMs+300000);
  x=settleDeltaMatch(prepareDeltaMatch(x,canPlayChampion(x),'balanced'),'balanced');
  for(const c of x.equipment.cases.filter(c=>!c.receipt))x=openEquipmentCase(x,c.id);
  x=improveDeltaAxis(x,axis);
  const id=frameIds(true).find(id=>pointPurchaseEligibility(x,x.equipment.revision,{item:id}).allowed);
  if(id){targetFixture=x;targetId=id;break;}
 }
}
assert.ok(targetFixture&&targetId);
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const results=[],errors=[],screens=[];
const base=process.env.SMOKE_URL??'http://127.0.0.1:4699';
try{
 for(const ru of [false,true]){
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({oldKey,old,a4Key,a4})=>{if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);if(!localStorage.getItem(a4Key))localStorage.setItem(a4Key,a4)},{oldKey,old,a4Key,a4});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await p.clock.setFixedTime(new Date(seed));
   const url=base+'/delta/?sportfirst=3'+(ru?'&lang=ru':'');
   const button=(en,r)=>p.getByRole('button',{name:ru?r:en,exact:true});
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const wait=(path,value)=>p.waitForFunction(({key,path,value})=>{const raw=localStorage.getItem(key);return raw&&path.reduce((x,k)=>x?.[k],JSON.parse(JSON.parse(raw).payload))===value},{key,path,value});
   const snap=async(name)=>{await p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});screens.push(name+'.png');};
   await p.goto(url);await button('Athlete','Спортсмен').tap();
   const panel=p.getByTestId('athlete-kit');await panel.waitFor();
   assert.equal(await panel.locator('.kit-slot').count(),6);await snap((ru?'ru':'en')+'-starter');
   await button('Home','Дом').tap();await p.getByTestId('v10e-home-play').tap();await p.getByTestId('rally-court').waitFor();
   await button('See result','Показать итог').tap();await p.getByTestId('delta-receipt').waitFor();
   await wait(['matchSeq'],1);
   await button('Quick open','Без анимации').tap();await p.getByTestId('v10b-case-result').waitFor();
   assert.ok(await p.getByTestId('kit-reward-bonus').count());
   const got=await read();assert.ok(ownedAccessories(got).includes('shoe-club'));assert.equal(got.athleteKit.active.shoes,'shoe-start');
   await p.goto(url);await button('Athlete','Спортсмен').tap();
   await panel.getByTestId('kit-slot-shoes').tap();await panel.getByTestId('kit-item-shoe-club').tap();
   await panel.getByTestId('kit-equip').tap();await wait(['athleteKit','active','shoes'],'shoe-club');
   const after=await read();assert.equal(effectiveAxes(after).agility,effectiveAxes(got).agility+.8);
   assert.deepEqual(after.athlete.economy,got.athlete.economy);assert.equal(after.equipment.points,got.equipment.points);
   await snap((ru?'ru':'en')+'-shoes');
   await panel.getByTestId('kit-slot-racket').tap();const racket=got.equipment.cases[0].receipt.item;
   await panel.getByTestId('kit-item-'+racket).tap();await panel.getByTestId('kit-equip').tap();await wait(['equipment','equipped'],racket);
   await p.reload();await button('Athlete','Спортсмен').tap();
   assert.equal((await read()).athleteKit.active.shoes,'shoe-club');assert.equal((await read()).equipment.equipped,racket);
   await p.getByRole('link',{name:ru?'English':'Русский',exact:true}).tap();await p.getByRole('button',{name:ru?'Athlete':'Спортсмен',exact:true}).tap();
   await panel.waitFor();assert.equal((await read()).athleteKit.active.shoes,'shoe-club');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);assert.equal(await p.evaluate(k=>localStorage.getItem(k),a4Key),a4);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   results.push({locale:ru?'ru':'en',slots:6,firstMatch:true,earnedShoe:true,shoeEffect:.8,racket,save:true,localeSwitch:true,comparatorsUnchanged:true});
  }finally{await ctx.close();}
 }
 // Actual earned multi-item collection fixture, not fabricated inventory. Test both tabs against same kit revision.
 for(const ru of [false,true]){
  const ctx=await b.newContext({viewport:{width:ru?320:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw)},{key,raw:serializeDelta(fixture)});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await p.clock.setFixedTime(new Date(fixture.clockMs));
   const url=base+'/delta/?sportfirst=3'+(ru?'&lang=ru':'');
   const name=ru?'Спортсмен':'Athlete';
   await p.goto(url);await p.getByRole('button',{name,exact:true}).tap();
   const panel=p.getByTestId('athlete-kit');
   await panel.getByTestId('kit-slot-shoes').tap();await panel.getByTestId('kit-item-shoe-stable').tap();
   const other=await ctx.newPage();await other.clock.setFixedTime(new Date(fixture.clockMs));await other.goto(url);await other.getByRole('button',{name,exact:true}).tap();
   const op=other.getByTestId('athlete-kit');await op.getByTestId('kit-slot-shoes').tap();await op.getByTestId('kit-item-shoe-stable').tap();
   await Promise.all([panel.getByTestId('kit-equip').evaluate(e=>e.click()),op.getByTestId('kit-equip').evaluate(e=>e.click())]);
   await p.waitForFunction(({key})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).athleteKit.active.shoes==='shoe-stable',{key});
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const state=await read(),expected=equipAccessory(fixture,'shoe-stable',fixture.athleteKit.revision);
   assert.deepEqual(state.athleteKit,expected.athleteKit);assert.deepEqual(state.equipment,fixture.equipment);assert.deepEqual(state.athlete.economy,fixture.athlete.economy);
   await other.close();await p.reload();await p.getByRole('button',{name,exact:true}).tap();
   await panel.getByTestId('kit-slot-apparel').tap();await panel.getByTestId('kit-item-apparel-club').tap();await panel.getByTestId('kit-equip').tap();
   await p.waitForFunction(({key})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).athleteKit.active.apparel==='apparel-club',{key});
   assert.deepEqual(effectiveAxes(await read()),effectiveAxes(state));
   await panel.getByTestId('kit-slot-shoes').tap();
   await panel.getByRole('button',{name:ru?'Все модели':'All models',exact:true}).tap();
   await panel.getByTestId('kit-item-shoe-legend').tap();assert.equal(await panel.getByTestId('kit-equip').isEnabled(),false);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   await panel.scrollIntoViewIfNeeded();
   const file=(ru?'ru-320':'en')+'-collection.png';await p.screenshot({path:out+'/'+file,animations:'disabled'});screens.push(file);
   results.push({locale:ru?'ru':'en',viewport:ru?320:393,earnedFixtureSets:fixture.matchSeq,owned:ownedAccessories(state).length,crossTab:true,cosmeticNoPower:true,lockedItem:true});
  }finally{await ctx.close();}
 }
 const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
 try{
  await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw)},{key,raw:serializeDelta(targetFixture)});
  const p=await ctx.newPage();p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.clock.setFixedTime(new Date(targetFixture.clockMs));await p.goto(base+'/delta/?sportfirst=3');
  await p.getByRole('button',{name:'Athlete',exact:true}).tap();
  const locker=p.getByTestId('v10b-locker');await locker.locator('summary').filter({hasText:'Padel Points exchange'}).tap();
  const button=locker.getByTestId('sport-first-target-'+targetId);assert.equal(await button.isEnabled(),true);await button.tap();
  await p.waitForFunction(({key,id})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipment.owned.includes(id),{key,id:targetId});
  const state=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key)),expected=buyKnownTarget(targetFixture,targetId,targetFixture.equipment.revision);
  assert.deepEqual(state.equipment,expected.equipment);assert.deepEqual(state.athleteKit,targetFixture.athleteKit);
  assert.deepEqual(state.athlete.economy,targetFixture.athlete.economy);
  assert.deepEqual(ownedAccessories(state),ownedAccessories(targetFixture));
  await p.reload();assert.deepEqual(deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key)).equipment,state.equipment);
  results.push({earnedTarget:targetId,sets:targetFixture.matchSeq,exactReceipt:true,noAccessoryBonus:true,pp:state.equipment.points,save:true});
 }finally{await ctx.close();}
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/browser.json',JSON.stringify({results,errors,screens},null,2));}
console.log('Athlete kit browser PASS',results.length,'scenarios',screens.length,'screenshots');
