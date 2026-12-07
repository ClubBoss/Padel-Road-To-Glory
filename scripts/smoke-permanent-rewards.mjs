import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeDevelopment,startHomeProgram} from '../src/experimental/v10c/development';
import {initializeEquipment,openEquipmentCase,equipFrame,buyKnownTarget,pointPurchaseEligibility} from '../src/experimental/v10b/rewards';
import {FRAMES,frameIds} from '../src/experimental/v10b/catalog';
import {advanceDelta,collectDelta,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,startDeltaStudy,incomeCapacity} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.PERMANENT_OUTPUT??'artifacts/permanent-rewards';
await mkdir(out,{recursive:true});
const results=[],errors=[],screens=[];
const key=careerVariant('?sportfirst=2').key;
const baselineKey=careerVariant('?v10f=1').key;
const a4Key=careerVariant('?sportfirst=1').key;
const seed=Array.from({length:100},(_,i)=>1796600000700+i).find(n=>prepareDeltaMatch(createSportFirst(n,true),false,'balanced').draft?.choices.balanced.winner==='player_pair');
assert.ok(seed);
const a4=serializeDelta(createSportFirst(seed));
const baseline=serializeDelta(initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(seed)))));
let targetFixture,targetId,late,duplicateFixture,duplicateId;
const cups=['glass','overhead','precision'];
for(let n=0;n<36&&(!targetFixture||!late||!duplicateFixture);n++){
 let s=createSportFirst(1796600000090+n,true);
 for(let m=0;m<144;m++){
  const axis=['power','agility','control'].reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
  if(m%4===0)s=collectDelta(advanceDelta(startDeltaStudy(startHomeProgram(s,axis,true)),s.clockMs+300000));
  if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
  const champ=canPlayChampion(s),event=champ&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour.active.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
  const elite=Boolean(event&&s.tour?.active?.elite);
  const r=deltaRival(s,champ,'club',event,elite),plan=getRivalProfile(r.name,r.axes).recommendedPlan;
  const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[];
  const draft=prepareDeltaMatch(s,champ,plan,event,elite);
  assert.ok(deserializeDelta(serializeDelta(draft)));
  s=settleDeltaMatch(draft,allowed[0]??plan);
  for(const c of s.equipment.cases.filter(c=>!c.receipt)){const next=openEquipmentCase(s,c.id);if(!duplicateFixture&&next.equipment.cases.find(x=>x.id===c.id).receipt.duplicate){duplicateFixture=s;duplicateId=c.id;}s=next;}
  s=improveDeltaAxis(s,axis);
  const preferred=[...s.equipment.owned].sort((a,b)=>FRAMES[b].axes[axis]-FRAMES[a].axes[axis])[0];
  s=equipFrame(s,preferred);
  assert.ok(deserializeDelta(serializeDelta(s)));
  const missing=frameIds(true).find(id=>pointPurchaseEligibility(s,s.equipment.revision,{item:id}).allowed);
  if(!targetFixture&&missing){targetFixture=s;targetId=missing;}
  if(!late&&s.tour?.eliteCompleted?.styles)late=s;
  if(targetFixture&&late&&duplicateFixture)break;
 }
}
assert.ok(targetFixture&&targetId&&late&&duplicateFixture&&duplicateId,'earned fixtures required');
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
try{
 for(const ru of [false,true]){
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({key,raw,a4Key,a4})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);if(!localStorage.getItem(a4Key))localStorage.setItem(a4Key,a4)},{key:baselineKey,raw:baseline,a4Key,a4});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await p.clock.setFixedTime(new Date(seed));
   const url=(process.env.SMOKE_URL??'http://127.0.0.1:4699')+'/delta/?sportfirst=2'+(ru?'&lang=ru':'');
   const button=(en,rus)=>p.getByRole('button',{name:ru?rus:en,exact:true});
   const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
   const wait=(path,value)=>p.waitForFunction(({key,path,value})=>{const raw=localStorage.getItem(key);return raw&&path.reduce((x,k)=>x?.[k],JSON.parse(JSON.parse(raw).payload))===value},{key,path,value});
   const snap=async name=>{await p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});screens.push(name+'.png');};
   await p.goto(url);await p.getByTestId('w19-delta').waitFor();await p.getByTestId('sport-first-home').waitFor();
   await snap(ru?'ru-home':'en-home');
   await p.getByTestId('v10e-home-play').tap();await p.getByTestId('rally-court').waitFor();
   await button('See result','Показать итог').tap();await p.getByTestId('delta-receipt').waitFor();
   await wait(['matchSeq'],1);const settled=await read();assert.ok(settled.equipment.cases.length);
   await button('Quick open','Без анимации').tap();await p.getByTestId('v10b-case-result').waitFor();
   await button('Compare racket','Сравнить ракетку').tap();await button('Equip racket','Экипировать').tap();
   const item=(await read()).equipment.cases[0].receipt.item;await wait(['equipment','equipped'],item);
   assert.equal((await read()).gearLevel,0);await snap(ru?'ru-reward':'en-reward');
   await p.goto(url);await button('Shop','Магазин').tap();await p.getByTestId('sport-first-complete').waitFor();
   assert.equal(await p.getByTestId('delta-investment').count(),0);
   assert.equal(await p.getByTestId('delta-gear-next').count(),0);await snap(ru?'ru-shop':'en-shop');
   await button('Home','Дом').tap();const prep=p.getByTestId('v10a2-preparation');
   await prep.locator('summary').first().tap();const home=await read();await prep.getByTestId('delta-improve-home').tap();
   await wait(['housing'],home.housing+1);
   await p.getByTestId('v10c-train-anchor').tap();const panel=p.getByTestId('v10c-development');
   await panel.getByTestId('v10c-start-extended').tap();await wait(['development','home','durationMs'],300000);
   await p.clock.setFixedTime(new Date(seed+300000));await p.reload();await wait(['development','home'],null);
   const earned=await read();assert.equal(earned.equipment.equipped,item);assert.equal(earned.gearLevel,0);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),baselineKey),baseline);assert.equal(await p.evaluate(k=>localStorage.getItem(k),a4Key),a4);
   await p.clock.setFixedTime(new Date(seed+86400000));await p.reload();
   await p.getByTestId('delta-rate').waitFor();
   await p.waitForFunction(({key,cap})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).bankCents===cap,{key,cap:incomeCapacity(earned)});
   const beforeCollect=await read();
   await p.getByTestId('delta-collect').tap();await wait(['bankCents'],0);
   const returned=await read();assert.equal(returned.athlete.economy.cashCents,beforeCollect.athlete.economy.cashCents+beforeCollect.bankCents);
   assert.equal(returned.matchSeq,1);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   await p.getByRole('link',{name:ru?'English':'Русский',exact:true}).tap();
   await p.getByTestId('sport-first-home').waitFor();assert.equal((await read()).equipment.equipped,item);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),baselineKey),baseline);assert.equal(await p.evaluate(k=>localStorage.getItem(k),a4Key),a4);
   results.push({locale:ru?'ru':'en',directMatch:true,reward:true,equipped:item,noTuning:true,home:true,training:true,contract8h:true,reload:true,languageSwitch:true,baselineUnchanged:true});
  }finally{await ctx.close();}
 }
 const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
 try{
  const p=await ctx.newPage();p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw)},{key,raw:serializeDelta(targetFixture)});
  await p.clock.setFixedTime(new Date(targetFixture.clockMs));
  const url=(process.env.SMOKE_URL??'http://127.0.0.1:4699')+'/delta/?sportfirst=2';
  await p.goto(url);await p.getByRole('button',{name:'Athlete',exact:true}).tap();
  const locker=p.getByTestId('v10b-locker');await locker.waitFor();
  await locker.locator('summary').filter({hasText:'Padel Points exchange'}).tap();
  const target=locker.getByTestId('sport-first-target-'+targetId);await target.waitFor();
  const other=await ctx.newPage();await other.clock.setFixedTime(new Date(targetFixture.clockMs));await other.goto(url);
  await other.getByRole('button',{name:'Athlete',exact:true}).tap();
  await other.getByTestId('v10b-locker').locator('summary').filter({hasText:'Padel Points exchange'}).tap();
  const same=other.getByTestId('sport-first-target-'+targetId);await same.waitFor();
  assert.equal(await target.isEnabled(),true);assert.equal(await same.isEnabled(),true);
  // Dispatch both UI click handlers before either tab is reloaded or closed.
  await Promise.all([target.evaluate(el=>el.click()),same.evaluate(el=>el.click())]);
  await p.waitForFunction(({key,id})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipment.owned.includes(id),{key,id:targetId});
  await other.close();await p.reload();await p.getByRole('button',{name:'Athlete',exact:true}).tap();
  const got=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
  assert.deepEqual(got.equipment,buyKnownTarget(targetFixture,targetId,targetFixture.equipment.revision).equipment);assert.deepEqual(got.athlete.economy,targetFixture.athlete.economy);
  await locker.locator('.v10b-frame-strip').getByRole('button').filter({hasText:FRAMES[targetId].name[0]}).tap();
  const card=locker.getByTestId('v10b-racket-'+targetId).first();assert.equal(await card.getByRole('button',{name:/Trade in/}).count(),0);
  await card.getByRole('button',{name:'Equip racket',exact:true}).tap();
  await p.waitForFunction(({key,id})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipment.equipped===id,{key,id:targetId});
  await p.screenshot({path:out+'/earned-target.png',animations:'disabled'});screens.push('earned-target.png');
  results.push({target:targetId,earnedFixtureSets:targetFixture.matchSeq,knownPrice:pointPurchaseEligibility(targetFixture,targetFixture.equipment.revision,{item:targetId}).price,protectedRare:true,exactReceipt:true,crossTab:true});
  await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw:serializeDelta(late)});
  await p.clock.setFixedTime(new Date(late.clockMs));await p.reload();await p.getByRole('button',{name:'Court',exact:true}).tap();
  await p.getByTestId('sport-first-elite-rule').waitFor();
  await p.screenshot({path:out+'/elite-rule.png',animations:'disabled'});screens.push('elite-rule.png');
  results.push({earnedEliteFixture:late.matchSeq,calibration:'fixed +4',save:true});
 }finally{await ctx.close();}
 for(const ru of [false,true]){
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
  try{
   await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw)},{key,raw:serializeDelta(duplicateFixture)});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await p.clock.setFixedTime(new Date(duplicateFixture.clockMs));await p.goto((process.env.SMOKE_URL??'http://127.0.0.1:4699')+'/delta/?sportfirst=2'+(ru?'&lang=ru':''));
   await p.getByRole('button',{name:ru?'Спортсмен':'Athlete',exact:true}).tap();
   const locker=p.getByTestId('v10b-locker');await locker.locator('summary').filter({hasText:ru?'Неоткрытые кейсы':'Unopened racket cases'}).tap();
   const card=locker.locator('[data-case-id="'+duplicateId+'"]');
   await card.getByRole('button',{name:ru?'Без анимации':'Quick open',exact:true}).tap();
   await card.getByTestId('v10b-case-result').waitFor();
   const expected=openEquipmentCase(duplicateFixture,duplicateId);
   const raw=await p.evaluate(k=>localStorage.getItem(k),key),got=deserializeDelta(raw);
   assert.deepEqual(got.equipment,expected.equipment);assert.deepEqual(got.athlete.economy,expected.athlete.economy);
   const receipt=got.equipment.cases.find(x=>x.id===duplicateId).receipt;assert.ok(receipt.duplicate&&receipt.cash>0);
   assert.equal(await locker.getByRole('button',{name:ru?/Обменять/:/Trade in/}).count(),0);
   await card.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+(ru?'ru':'en')+'-duplicate.png',animations:'disabled'});screens.push((ru?'ru':'en')+'-duplicate.png');
   await p.reload();const saved=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));assert.deepEqual(saved.equipment,got.equipment);assert.deepEqual(saved.athlete.economy,got.athlete.economy);
   results.push({locale:ru?'ru':'en',earnedDuplicateSet:duplicateFixture.matchSeq,receipt,once:true,reload:true,permanent:true});
  }finally{await ctx.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/browser.json',JSON.stringify({results,errors,screens},null,2));}
console.log('Permanent rewards browser PASS',results.length,'scenarios',screens.length,'screenshots');
