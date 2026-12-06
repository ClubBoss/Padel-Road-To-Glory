// Dedicated V6 late-career browser coverage. Fixture setup is explicitly accelerated;
// every tour round, purchase, preparation and replay below uses the real browser UI.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import {
  advanceDelta, buyDeltaGear, canPlayChampion, collectDelta, createDelta, DELTA_ARENA_EVENTS, DELTA_CAP_MS,
  deltaRival, improveDeltaEdition, playDeltaMatch, prepareDeltaMatch, settleDeltaMatch,
} from '../src/experimental/w19/deltaEngine.ts';
import { serializeDelta } from '../src/experimental/w19/deltaStorage.ts';
import { applyEarnedPrize, enableLoot, lootState } from '../src/experimental/v8b/earnedLoot.ts';
import { careerVariant } from '../src/experimental/v8c/variant.ts';
import { earnedFrames, enableEarnedFrames, settleCareerAwards } from '../src/experimental/v9a/earnedFrames.ts';
const v9a=process.env.V9A_TOURS==='1';
const v8d=process.env.V8D_TOURS==='1';
const v8c=process.env.V8C_TOURS==='1';
const v8a=process.env.V8A_TOURS==='1';
const variant=careerVariant(v9a?'?v9a=1&prep=auto&gear=earned':v8d?'?v8d=1':v8c?'?v8c=1':v8a?'?v8a=1':process.env.PADEL_LOOT_MODE?'?loot='+process.env.PADEL_LOOT_MODE:'');
const mode=variant.mode;

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const url = process.env.SMOKE_URL ?? 'http://127.0.0.1:4173';
const out = v9a ? 'artifacts/masterclass-v9a/tours' : v8d ? 'artifacts/masterclass-v8d/tours' : v8c ? 'artifacts/masterclass-v8c/tours' : v8a ? 'artifacts/masterclass-v8a/tours' : mode ? 'artifacts/masterclass-v8b/tours-'+mode : 'artifacts/masterclass-v6/tours';
const key = variant.key;
const canonical = 'padel_road_to_glory_save_v1';
const plans = { glass:'balanced', overhead:'net_pressure', precision:'patient_defense' };
const masteryPlans = { glass:'patient_defense', overhead:'net_pressure', precision:'balanced' };
const labels = { balanced:'Balanced', net_pressure:'Press the net', patient_defense:'Defend deep' };
const cupNames = { glass:'Glass Cup', overhead:'Overhead Cup', precision:'Precision Cup' };
const report = { status:'RUNNING', fixture:'Accelerated attributes; real engine-earned frontier and cups. No tour credit seeded.', checks:[], rounds:[], errors:[] };
await mkdir(out,{recursive:true});
let fixture = createDelta(1765200000000);
fixture = {...fixture, athlete:{...fixture.athlete,axes:{power:30,agility:30,control:30}}};
if(mode)fixture=enableLoot(fixture,mode);
if(v9a)fixture=enableEarnedFrames(fixture,'direct');
for(let i=0;i<120 && fixture.cleared<4;i++) fixture=(v9a?settleCareerAwards:applyEarnedPrize)(fixture,playDeltaMatch(fixture,canPlayChampion(fixture),'balanced'));
assert.equal(fixture.cleared,4);
for(const event of DELTA_ARENA_EVENTS){
  for(let i=0;i<90&&!fixture.arenaMedals?.includes(event);i++){
    fixture=canPlayChampion(fixture)
      ?settleDeltaMatch(prepareDeltaMatch(fixture,true,masteryPlans[event],event),masteryPlans[event])
      :playDeltaMatch(fixture,false,'balanced');
  }
  assert.ok(fixture.arenaMedals?.includes(event));
}
// Cash is obtained through the normal capped contract transition. Leave carbon at
// entry level so its bulk upgrade is exercised in the browser, not in the fixture.
for(let i=0;i<60;i++)fixture=buyDeltaGear(collectDelta(advanceDelta(fixture,fixture.clockMs+DELTA_CAP_MS)),100);
fixture=collectDelta(advanceDelta(fixture,fixture.clockMs+DELTA_CAP_MS));
if(fixture.workshop?.placement===undefined)fixture=improveDeltaEdition(fixture,'placement');
if(fixture.workshop?.overhead===undefined)fixture=improveDeltaEdition(fixture,'overhead');
assert.equal(fixture.workshop?.placement,0);
assert.equal(fixture.workshop?.overhead,0);
assert.ok(!fixture.tour?.active);
const origin=new URL(url).origin;
const browser=await chromium.launch({headless:true, executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
const page=await context.newPage();
page.on('pageerror',e=>report.errors.push(e.message));
page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===origin)report.errors.push(r.status()+' '+r.url());});
const read=()=>page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),key);
const waitState=(fn,arg)=>page.waitForFunction(fn,{key,...arg});
const tab=name=>page.getByRole('navigation',{name:'Career',exact:true}).getByRole('button',{name,exact:true}).click();
const shot=name=>page.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled'});
async function details(testId){
  const loc=page.getByTestId(testId);await loc.waitFor();
  if(!await loc.evaluate(el=>el.open))await loc.locator('summary').click();
  return loc;
}
async function selectPlan(plan){
  const select=page.locator('#delta-plan');
  if(!await select.isVisible())await page.locator('summary').filter({hasText:'Game plan:'}).click();
  await select.selectOption(plan);
}
async function settle(){
  await page.getByTestId('practice-match').waitFor();
  await waitState(({key})=>Boolean(JSON.parse(JSON.parse(localStorage.getItem(key)).payload).draft),{});
  const before=await read();
  assert.ok(before.draft);
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  await waitState(({key,seq})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).matchSeq===seq,{seq:before.matchSeq+1});
  const after=await read();
  assert.equal(after.athlete.economy.cashCents-before.athlete.economy.cashCents,after.last.cashCents);
  assert.equal(after.draft,null);
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  return after;
}
async function qualify(){
  for(let i=0;i<30&&(await read()).localWins<2;i++){
    await page.getByTestId('delta-play').click();await settle();
  }
  assert.ok((await read()).localWins>=2,'real club qualification');
}
async function equip(event){
  await tab('Workshop');
  const frame=event==='overhead'?'Overhead Carbon':'Placement Carbon';
  const card=page.getByTestId('delta-carbon-workshop').locator('div.rounded-lg').filter({has:page.getByText(frame,{exact:true})});
  const button=card.getByRole('button',{name:'Equip frame',exact:true});
  if(await button.isEnabled())await button.click();
  await tab('Athlete');
  const pairing=page.getByText('Pair and court side',{exact:true});
  if (!(await pairing.evaluate(e=>e.parentElement.open))) await pairing.click();
  const side=page.getByTestId('delta-side-choice').getByRole('button',{name:new RegExp(event==='overhead'?'^Left':'^Right')});
  if(await side.isEnabled())await side.click();
  await tab('Court');
}
async function start(format,elite){
  await details('delta-tour');
  await page.getByTestId('delta-start-'+(elite?'elite-':'tour-')+format).click();
  await waitState(({key,format,elite})=>{const a=JSON.parse(JSON.parse(localStorage.getItem(key)).payload).tour?.active;return a?.format===format&&Boolean(a.elite)===elite;},{format,elite});
  await shot((elite?'elite-':'normal-')+format+'-start');
}
async function round(event,format,elite){
  await equip(event);
  const plan=format==='styles'?plans[event]:masteryPlans[event];
  await details('delta-arena-cups');
  await page.getByTestId('delta-cup-'+event).click();
  if(format==='styles'){
    const legal=page.getByTestId('delta-tour-legal-plans');
    await legal.waitFor();
    assert.match(await legal.innerText(),new RegExp(labels[plan]));
  }
  await selectPlan(plan);
  for(let i=0;i<40;i++){
    const s=await read();
    if(!s.tour?.active||s.tour.active.rounds.some(r=>r.event===event))break;
    await qualify();
    await page.getByTestId('delta-champion').click();
    await page.getByRole('heading',{name:(elite?'Elite · ':'')+cupNames[event],exact:true}).waitFor();
    await waitState(({key})=>Boolean(JSON.parse(JSON.parse(localStorage.getItem(key)).payload).draft),{});
    const draft=(await read()).draft;
    assert.equal(Boolean(draft.arenaElite),elite);
    assert.deepEqual(draft.rivalAxes,deltaRival(fixture,true,'club',event,elite).axes);
    if(i===0)await shot((elite?'elite-':'normal-')+format+'-'+event+'-live');
    const after=await settle();
    report.rounds.push({event,format,elite,seq:after.matchSeq,winner:after.last.match.winner,credited:!after.tour.active||after.tour.active.rounds.some(r=>r.event===event)});
  }
  const s=await read();
  assert.ok(!s.tour?.active||s.tour.active.rounds.some(r=>r.event===event),event+' tour credit');
  await shot((elite?'elite-':'normal-')+format+'-'+event+'-credit');
}
try{
  await page.clock.setFixedTime(new Date(fixture.clockMs));
  // Seed once on a same-origin blank document; reload must use the browser-written save.
  const probe=new URL('/__v6_fixture',url).href;
  await page.route(probe,route=>route.fulfill({body:'<!doctype html><title>Fixture setup</title>',contentType:'text/html'}));
  await page.goto(probe);
  await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw:serializeDelta(fixture)});
  await page.goto(new URL(v9a?'/delta?v9a=1&prep=auto&gear=earned':v8d?'/delta?v8d=1':v8c?'/delta?v8c=1':v8a?'/delta?v8a=1':'/delta'+(mode?'?loot='+mode:''),url).href,{waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();
  await tab('Workshop');
  for(const edition of ['placement','overhead']){
    const bulk=page.getByTestId('delta-carbon-'+edition+'-bulk-5');
    const before=await read();
    await bulk.click();
    await waitState(({key,edition,level})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).workshop?.[edition]===level,{edition,level:before.workshop[edition]+5});
    await page.getByTestId('delta-carbon-'+edition+'-bulk-13').click();
    await waitState(({key,edition})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).workshop?.[edition]===12,{edition});
  }
  report.checks.push('Carbon x5 and max affordable reached 12 on both frames via actual UI');
  await shot('carbon-bulk');
  await tab('Athlete');
  await page.getByText('Court drills',{exact:true}).click();
  const coach=page.getByTestId('delta-coach-prep');
  const beforeCoach=await read();
  await coach.getByRole('button',{name:/Control/}).click();
  await waitState(({key})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).preparedAxis==='control',{});
  const prepared=await read();
  assert.equal(prepared.athlete.economy.cashCents,beforeCoach.athlete.economy.cashCents-2500);
  assert.equal(prepared.xp,beforeCoach.xp);
  await shot('coach-preparation');
  report.checks.push('Coach charges exact cash; no XP granted');
  await tab('Court');
  await start('styles',false);
  for(const event of DELTA_ARENA_EVENTS)await round(event,'styles',false);
  assert.equal((await read()).tour.completed.styles,1);
  await start('mastery',false);
  for(const event of DELTA_ARENA_EVENTS)await round(event,'mastery',false);
  assert.equal((await read()).tour.completed.mastery,1);
  await start('styles',true);
  await details('delta-arena-cups');
  await page.getByTestId('delta-cup-glass').click();
  await selectPlan('balanced');
  await qualify();
  await page.getByTestId('delta-normal-cup').click();
  await page.getByRole('heading',{name:'Glass Cup',exact:true}).waitFor();
  assert.equal((await read()).draft.arenaElite,undefined);
  const normal=await settle();
  assert.equal(normal.tour.active.rounds.length,0);
  report.checks.push('Normal cup fallback cannot credit Elite tour');
  for(const event of DELTA_ARENA_EVENTS)await round(event,'styles',true);
  assert.equal((await read()).tour.eliteCompleted.styles,1);
  await start('mastery',true);
  for(const event of DELTA_ARENA_EVENTS)await round(event,'mastery',true);
  const completed=await read();
  assert.equal(completed.tour.eliteCompleted.mastery,1);
  assert.deepEqual(completed.tour.completed,{styles:1,mastery:1});
  if(v9a) assert.deepEqual(earnedFrames(completed),earnedFrames(fixture));
  if(mode){assert.deepEqual(lootState(completed).prizes,lootState(fixture).prizes);report.checks.push('Normal and Elite repeated sporting rounds create no extra loot');}
  await page.getByRole('button',{name:/Replay last (win|defeat)/}).click();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  assert.equal((await read()).matchSeq,completed.matchSeq);
  assert.deepEqual((await read()).tour,completed.tour);
  assert.equal((await read()).athlete.economy.cashCents,completed.athlete.economy.cashCents);
  await page.reload({waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();
  assert.deepEqual((await read()).tour,completed.tour);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),canonical),null);
  await tab('Court');await details('delta-tour');
  await shot('tour-records-after-reload');
  assert.deepEqual(report.errors,[]);
  report.checks.push('Normal and Elite records independent; replay and reload preserve records; canonical save untouched');
  report.status='PASS';
}catch(error){
  report.status='FAIL';report.error=String(error);
  await shot('failure').catch(()=>{});
  throw error;
}finally{
  await writeFile(out+'/report.json',JSON.stringify(report,null,2));
  await browser.close();
}
