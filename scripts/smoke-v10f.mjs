import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
import {careerVariant,PR44_KEY} from '../src/experimental/v8c/variant';
import {initializeCareerWorld,initializeIntegratedWorld,initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,equipFrame,availablePool} from '../src/experimental/v10b/rewards';
import {FRAMES,CASE_POINT_PRICE} from '../src/experimental/v10b/catalog';
import {initializeDevelopment,startHomeProgram} from '../src/experimental/v10c/development';
import {advanceDelta,improveDeltaHome,incomeCapacity,buyHomeTrainingEquipment,canPlayChampion,createDelta,deltaRival,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour} from '../src/experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.V10F_OUTPUT??'artifacts/v10f';await mkdir(out,{recursive:true});
const results=[],errors=[],screens=[];
const base=n=>initializeDevelopment(initializeEquipment(createDelta(n)));
const fresh=n=>initializeFunctionalWorld(base(n));
const seed=Array.from({length:150},(_,i)=>1796600000000+i).find(n=>prepareDeltaMatch(base(n),false,'balanced').draft?.choices.balanced.winner==='player_pair');
const lossSeed=Array.from({length:150},(_,i)=>1796600000000+i).find(n=>prepareDeltaMatch(base(n),false,'balanced').draft?.choices.balanced.winner==='opponent_pair');
assert.ok(seed&&lossSeed);
function improve(s){
 const axis=['power','agility','control'].reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
 s=buyHomeTrainingEquipment(s,axis);s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+1800000);s=improveDeltaAxis(s,axis);
 for(const c of s.equipment.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 const frame=s.equipment.owned.find(id=>['kingfisher','overhead','placement','club-drive'].includes(id));
 return frame?equipFrame(s,frame):s;
}
function play(s,champion=canPlayChampion(s),event,elite=false){
 const r=deltaRival(s,champion,'club',event,elite),plan=getRivalProfile(r.name,r.axes).recommendedPlan;
 const tactic=event&&s.tour?.active?.format==='styles'?(deltaTourAllowedPlans(s.tour,event)[0]??plan):plan;
 const next=settleDeltaMatch(prepareDeltaMatch(s,champion,plan,event,elite),tactic);
 assert.equal(next.matchSeq,s.matchSeq+1);assert.ok(deserializeDelta(serializeDelta(next)));return next;
}
let title,progressed,crown,late,legacy;
let s=fresh(seed+5);
const clubs=[];
for(let i=0;i<180&&s.cleared<4;i++){
 if(!title&&s.cleared===0&&canPlayChampion(s)&&prepareDeltaMatch(s,true,'balanced').draft?.choices.balanced.winner==='player_pair')title=s;
 s=improve(play(s));
 if(s.cleared>0&&!clubs[s.cleared-1])clubs[s.cleared-1]=s;
}
assert.ok(title);progressed=clubs[0];crown=clubs[3];assert.ok(crown);
const cups=['glass','overhead','precision'];
for(const event of cups)for(let i=0;i<70&&!s.arenaMedals?.includes(event);i++)s=improve(play(s,canPlayChampion(s),canPlayChampion(s)?event:undefined));
assert.equal(s.arenaMedals.length,3);
for(const elite of [false,true]){
 s=startDeltaTour(s,'styles',elite);assert.ok(s.tour.active);
 for(let i=0;i<160&&s.tour?.active;i++){const event=cups.find(e=>!s.tour.active.rounds.some(r=>r.event===e));s=improve(play(s,canPlayChampion(s),canPlayChampion(s)?event:undefined,elite&&canPlayChampion(s)));}
 assert.equal(s.tour.active,undefined);
}
late=s;assert.equal(late.tour.eliteCompleted.styles,1);
s=initializeCareerWorld(base(seed+5));
for(let i=0;i<120&&!legacy;i++){
 if(s.cleared===0&&s.world.series.won===1&&prepareDeltaMatch(s,true,'balanced').draft?.choices.balanced.winner==='player_pair')legacy=prepareDeltaMatch(s,true,'balanced');
 else s=improve(play(s));
}
assert.ok(legacy);legacy=initializeIntegratedWorld(legacy);
const snapshot=async(p,name)=>{await p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});screens.push(name+'.png');};
async function run({control=false,width=393,ru=false,large=false,fixture,imported,fallback=false,now:fixed,reduce=true}={},fn){
 const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:process.env.V10F_SINGLE_PROCESS==='1'?['--single-process','--disable-gpu']:['--enable-unsafe-swiftshader']});
 try{
 const context=await b.newContext({viewport:{width,height:852},hasTouch:width<800,isMobile:width<800,reducedMotion:reduce?'reduce':'no-preference',deviceScaleFactor:1});
 if(fallback)await context.addInitScript(()=>Object.defineProperty(navigator,'locks',{configurable:true,value:undefined}));
 const p=await context.newPage();p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const query=(control?'v10e=1':'v10f=1')+(ru?'&lang=ru':'')+(imported?'&import=pr44':'');
 const key=careerVariant(query).key;
 const url=(control?(process.env.V10F_BASELINE_URL??'http://127.0.0.1:4591'):(process.env.SMOKE_URL??'http://127.0.0.1:4691'))+'/delta/?'+query;
 const start=fixture??imported;
 if(start)await context.addInitScript(({k,raw})=>{if(!localStorage.getItem(k))localStorage.setItem(k,raw);},{k:imported?PR44_KEY:key,raw:serializeDelta(start)});
 const now=fixed??start?.clockMs??seed;
 await p.clock.setFixedTime(new Date(now));const t0=performance.now();await p.goto(url);await p.getByTestId('w19-delta').or(p.getByTestId('rally-court')).first().waitFor();
 if(large)await p.evaluate(()=>document.documentElement.style.fontSize='150%');
 const read=()=>p.evaluate(k=>localStorage.getItem(k)?JSON.parse(JSON.parse(localStorage.getItem(k)).payload):null,key);
 const wait=async(path,value)=>p.waitForFunction(({key,path,value})=>{const r=localStorage.getItem(key);return r&&path.reduce((x,k)=>x?.[k],JSON.parse(JSON.parse(r).payload))===value;},{key,path,value});
 let taps=0;const tap=async loc=>{taps++;return width<800?loc.tap():loc.click();};
 const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
 return await fn({p,read,wait,tap,button,url,overflow,key,context,now,ru,control,taps:()=>taps,elapsed:()=>Math.round(performance.now()-t0)});
 }finally{await b.close();}
}
const court=async r=>r.tap(r.button(r.ru?'Корт':'Court'));
const result=async r=>{await r.tap(r.button('See result'));await r.p.getByTestId('delta-receipt').waitFor();return r.read();};
const view=async(r,name)=>{await r.p.evaluate(async()=>{document.activeElement?.blur();scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));scrollTo(0,0)});await snapshot(r.p,name);};
try{
 const first=await run({control:true},async r=>{
  await view(r,'pr44-home');await r.tap(r.p.getByTestId('v10e-home-play'));await r.p.getByTestId('rally-court').waitFor();await snapshot(r.p,'pr44-match');
  const matchMs=r.elapsed(),state=await result(r);await view(r,'pr44-reward');
  const resultMs=r.elapsed();const firstTaps=r.taps();
  await r.tap(r.button('Open case'));await r.p.getByTestId('v10b-case-result').waitFor();await r.tap(r.button('Compare racket'));await r.tap(r.button('Equip racket'));await r.wait(['equipment','equipped'],(await r.read()).equipment.cases[0].receipt.item);
  results.push({version:'PR44',firstMatchMs:matchMs,firstResultMs:resultMs,firstResultTaps:firstTaps,equippedTaps:r.taps()});
  return state;
 });
 await run({},async r=>{
  await view(r,'v10f-home');await r.tap(r.p.getByTestId('v10e-home-play'));await r.p.getByTestId('rally-court').waitFor();
  assert.equal(await r.p.locator('[data-actor]').count(),4);await snapshot(r.p,'v10f-match');const matchMs=r.elapsed(),state=await result(r);await view(r,'v10f-reward');
  assert.deepEqual(state.last,first.last);assert.deepEqual(state.equipment,first.equipment);assert.deepEqual(state.athlete,first.athlete);
  const resultMs=r.elapsed(),firstTaps=r.taps();
  await r.tap(r.button('Open case'));await r.p.getByTestId('v10b-case-result').waitFor();await snapshot(r.p,'v10f-reveal');
  await r.tap(r.button('Compare racket'));await r.tap(r.button('Equip racket'));const item=(await r.read()).equipment.cases[0].receipt.item;await r.wait(['equipment','equipped'],item);await snapshot(r.p,'v10f-racket-comparison');
  const equipTaps=r.taps();
  await r.p.goto(r.url);const journal=r.p.getByTestId('v10f-story');
  await r.tap(journal.locator('summary').first());await r.tap(r.p.getByTestId('v10f-chapter-0').locator('summary'));await snapshot(r.p,'v10f-story-opening');
  await r.tap(journal.getByTestId('v10f-read'));await r.wait(['world','functional','storyRead'],1);
  await r.tap(r.p.getByTestId('v10f-chapter-1').locator('summary'));await r.tap(journal.getByTestId('v10f-read'));await r.wait(['world','functional','storyRead'],2);
  await r.tap(r.p.getByTestId('v10c-train-anchor'));const panel=r.p.getByTestId('v10c-development');
  await r.tap(panel.getByRole('button',{name:/Power/}));await r.tap(r.p.getByTestId('v10c-start-extended'));await r.wait(['development','home','durationMs'],300000);
  await r.tap(panel.locator('summary').filter({hasText:'Coach Elena'}));await r.tap(r.p.getByTestId('v10c-start-coach'));await r.wait(['development','appointments'],1);
  await r.p.clock.setFixedTime(new Date(seed+330000));await r.p.reload();await r.wait(['development','coach'],null);await r.wait(['development','home'],null);
  const trained=await r.read();assert.ok(trained.athlete.axes.power>state.athlete.axes.power||trained.development.effort.power>0);
  await r.tap(r.p.getByTestId('v10c-train-anchor'));await r.tap(panel.getByRole('button',{name:/Power/}));await r.tap(panel.locator('summary').filter({hasText:'Improve your training corner'}));await r.tap(r.p.getByTestId('v10c-buy-training-equipment'));await r.wait(['development','equipment',0],'power');
  await r.p.getByTestId('v10e-home-diorama').scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-home-investment');await r.tap(r.button('Athlete'));await r.p.getByTestId('v10b-equipment-locker').or(r.p.getByTestId('v10e-club-diorama')).first().waitFor();await view(r,'v10f-athlete');const guide=r.p.getByTestId('v10f-gear-guide');await r.tap(guide.locator('summary').first());await guide.getByTestId('v10f-access-kingfisher').scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-gear-access');
  const saved=await r.read();assert.equal(saved.athlete.economy.cashCents,trained.athlete.economy.cashCents-2000);
  results.push({version:'V10F',matchedFirst:true,firstMatchMs:matchMs,firstResultMs:resultMs,firstResultTaps:firstTaps,equippedTaps:equipTaps,connectedTaps:r.taps(),homeInvestment:true,storyRead:saved.world.functional.storyRead,extended5min:true,trainedAxes:trained.athlete.axes,item});
 });
 await run({},async r=>{await court(r);await r.p.getByTestId('v10d-road').waitFor();await view(r,'v10f-court');results.push({courtDiscovery:true,taps:r.taps()});});
 await run({},async r=>{
  await court(r);const rivals=r.p.getByTestId('v10f-rivals');await r.tap(rivals.locator('summary').first());
  const choice=rivals.getByTestId('v10f-rival-Nora & Sam');await r.tap(choice);assert.equal(await choice.getAttribute('aria-pressed'),'true');
  await choice.scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-rival-choice');
  assert.match(await r.p.getByTestId('delta-play').innerText(),/Nora & Sam/);await r.tap(r.p.getByTestId('delta-play'));await r.wait(['draft','rivalName'],'Nora & Sam');
  await r.p.reload();await r.button('See result').waitFor();const settled=await result(r);
  assert.equal(settled.last.match.opponentName,'Nora & Sam');assert.equal(settled.world.rivals['Nora & Sam'].played,1);
  await r.p.goto(r.url);await court(r);await r.tap(r.p.getByTestId('v10f-rivals').locator('summary').first());await snapshot(r.p,'v10f-rival-history');
  results.push({namedRival:true,resumed:true,won:settled.world.rivals['Nora & Sam'].won,history:true});
 });
 await run({reduce:false},async r=>{
  await r.tap(r.p.getByTestId('v10e-home-play'));const ball=r.p.getByTestId('rally-ball-core');await ball.waitFor();
  const mute=r.p.getByRole('button',{name:'Mute match sound'});if(await mute.count()){await r.tap(mute);await r.p.getByRole('button',{name:'Unmute match sound'}).waitFor();}
  const pos=await ball.evaluate(e=>e.getAttribute('cx')+','+e.getAttribute('cy'));
  await r.p.waitForFunction(pos=>{const e=document.querySelector('[data-testid="rally-ball-core"]');return e&&e.getAttribute('cx')+','+e.getAttribute('cy')!==pos},pos);
  await snapshot(r.p,'v10f-rally-motion');assert.equal(await r.p.locator('[data-actor]').count(),4);
  const saved=await result(r);assert.equal(saved.matchSeq,1);
  await r.tap(r.button('Replay same set'));await r.p.getByTestId('rally-court').waitFor();await result(r);const replayed=await r.read();
  assert.equal(replayed.matchSeq,saved.matchSeq);assert.deepEqual(replayed.equipment,saved.equipment);assert.equal(replayed.athlete.economy.cashCents,saved.athlete.economy.cashCents);
  results.push({motion:true,mute:true,actors:4,replayExactlyOnce:true,settled:saved.matchSeq});
 });
 await run({now:lossSeed},async r=>{
  await court(r);await r.tap(r.p.getByTestId('delta-play'));const state=await result(r);assert.equal(state.last.match.winner,'opponent_pair');
  await view(r,'v10f-loss');await r.tap(r.p.getByTestId('post-match-next-step'));await r.p.getByTestId('delta-comeback-prep').waitFor();
  await r.tap(r.p.getByTestId('v10f-comeback-train'));await r.wait(['development','home','durationMs'],60000);await r.tap(r.p.getByTestId('delta-comeback-review'));await r.wait(['study','paused'],false);await snapshot(r.p,'v10f-free-recovery');results.push({actualLoss:true,freeRecovery:true});
 });
 for(const width of [320,375,393,430,1440])await run({width,ru:width===320||width===430,large:width===320},async r=>{
  await court(r);const road=r.p.getByTestId('v10d-road');await road.waitFor();const summary=road.locator('summary').first();await summary.focus();await r.p.keyboard.press('Enter');
  await road.locator('.career-stop').first().waitFor();assert.ok(await r.overflow());assert.ok((await summary.boundingBox()).height>=44);
  await road.scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-road-'+width);results.push({width,locale:r.ru?'ru':'en',largeText:width===320,keyboard:true,overflow:false});
 });
 await run({width:320,ru:true,large:true},async r=>{
  const j=r.p.getByTestId('v10f-story');const summary=j.locator('summary').first();await summary.focus();await r.p.keyboard.press('Enter');
  await r.tap(j.getByTestId('v10f-chapter-0').locator('summary'));assert.ok(await r.overflow());
  assert.equal(await j.getByTestId('v10f-chapter-1').count(),0);await j.getByTestId('v10f-chapter-0').scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-story-ru320');
  results.push({storyRU:true,width:320,largeText:true,keyboard:true,overflow:false});
 });
 await run({fixture:title},async r=>{
  await court(r);await r.tap(r.p.getByTestId('delta-champion'));await r.wait(['draft','seq'],title.matchSeq+1);
  await r.p.reload();await r.button('See result').waitFor();const won=await result(r);assert.equal(won.cleared,1);assert.equal(won.equipment.cases.filter(c=>c.id==='milestone:title:1').length,1);
  await view(r,'v10f-title');await r.p.goto(r.url);await r.tap(r.p.getByTestId('v10f-story').locator('summary').first());await r.tap(r.p.getByTestId('v10f-chapter-2').locator('summary'));await snapshot(r.p,'v10f-story-northglass');assert.equal(await r.p.getByTestId('v10f-chapter-3').count(),0);await court(r);await view(r,'v10f-northglass');results.push({singleTitle:true,resumed:true,club:1,sets:won.matchSeq});
 });
 await run({imported:legacy},async r=>{
  await r.button('See result').waitFor();const won=await result(r);assert.equal(won.cleared,1);assert.equal(won.world.finishImportedSeries,undefined);assert.equal(won.world.lastSeries.won,2);
  const old=await r.p.evaluate(k=>localStorage.getItem(k),PR44_KEY);assert.equal(old,serializeDelta(legacy));results.push({importedInFlight:true,legacySeriesHonored:true,sourceUnchanged:true});
 });
 const importedTraining=startHomeProgram(first,'control',true);
 assert.equal(importedTraining.development.home.durationMs,1800000);
 await run({imported:importedTraining},async r=>{
  await r.p.clock.setFixedTime(new Date(r.now+300000));await r.p.reload();await r.wait(['development','home','remainingMs'],1500000);
  const next=await r.read();assert.equal(next.world.functional.storyRead,0);assert.deepEqual(next.equipment,first.equipment);
  const old=await r.p.evaluate(k=>localStorage.getItem(k),PR44_KEY);assert.equal(old,serializeDelta(importedTraining));
  results.push({progressedPR44Import:true,legacyTrainingRemaining:next.development.home.remainingMs,sourceUnchanged:true});
 });
 await run({fixture:progressed},async r=>{
  const old=progressed.athlete.selectedPartnerId,candidate=old==='partner_sofia'?'partner_mateo':'partner_sofia';
  const panel=async()=>{await r.tap(r.button('Athlete'));await r.tap(r.p.locator('summary').filter({hasText:'Pair and court side'}));return r.p.getByTestId('v7-partner-'+candidate).locator('..');};
  let card=await panel();await card.scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-partners');await r.tap(card.getByRole('button',{name:'Invite to club set'}));await r.wait(['trialPartner'],candidate);
  await r.p.goto(r.url);await court(r);await r.tap(r.p.getByTestId('delta-play'));const trial=await result(r);assert.equal(trial.athlete.story.pairHistory[candidate].played,1);
  await r.p.goto(r.url);card=await panel();await r.tap(card.getByRole('button',{name:'Choose as partner'}));await r.wait(['athlete','selectedPartnerId'],candidate);
  assert.deepEqual((await r.read()).athlete.story.pairHistory[old],progressed.athlete.story.pairHistory[old]);results.push({partnerTrial:true,switched:true,history:true});
 });
 await run({fixture:late},async r=>{
  await r.tap(r.button('Athlete'));const locker=r.p.getByTestId('v10b-locker');await locker.waitFor();
  const before=await r.read();assert.ok(before.equipment.points>=CASE_POINT_PRICE);
  await r.tap(locker.locator('summary').filter({hasText:'Padel Points exchange'}));await r.tap(locker.getByRole('button',{name:'Get and open case',exact:true}));await r.wait(['equipment','purchases'],before.equipment.purchases+1);
  const after=await r.read(),receipt=after.equipment.cases.find(c=>c.id==='pp:'+after.equipment.purchases).receipt;
  assert.equal(after.equipment.points,before.equipment.points-CASE_POINT_PRICE+receipt.points);assert.deepEqual(after.athlete,before.athlete);
  const id=after.equipment.owned.find(id=>id!==after.equipment.equipped&&FRAMES[id].value>0);
  assert.ok(id);await r.tap(locker.locator('.v10b-frame-strip').getByRole('button').filter({hasText:FRAMES[id].name[0]}));
  const card=locker.getByTestId('v10b-racket-'+id).first();await r.tap(card.getByRole('button',{name:/Trade in/}));await card.getByText(/Getting it back is not guaranteed/).waitFor();
  await card.scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-trade-warning');
  await r.tap(card.getByRole('button',{name:'Confirm trade',exact:true}));await r.wait(['equipment','points'],after.equipment.points+FRAMES[id].value);
  const final=await r.read();assert.ok(!final.equipment.owned.includes(id));assert.ok(final.equipment.discovered.includes(id));
  assert.equal(final.equipment.equipped,after.equipment.equipped);assert.deepEqual(final.athlete,after.athlete);
  results.push({ppExchange:true,trade:true,protectedEquipped:true,discoveryPreserved:true,receipt:receipt.item});
 });
 for(const fallback of [false,true])await run({fixture:title,fallback},async r=>{
  const other=await r.context.newPage();await other.clock.setFixedTime(new Date(r.now));await other.goto(r.url);await other.getByTestId('w19-delta').waitFor();await court(r);await other.getByRole('button',{name:'Court',exact:true}).tap();
  await r.tap(r.p.getByTestId('delta-champion'));await r.wait(['draft','seq'],title.matchSeq+1);await other.getByText(/Delta changed in another tab/).first().waitFor();
  const won=await result(r);assert.equal(won.cleared,1);await other.reload();await other.getByTestId('w19-delta').waitFor();assert.equal((await r.read()).equipment.cases.filter(c=>c.id==='milestone:title:1').length,1);await other.close();results.push({concurrentTitle:true,lock:fallback?'indexedDB':'web locks',once:true});
 });
 for(const [i,fixture] of clubs.entries())if(i>0)await run({fixture},async r=>{await court(r);await r.p.getByTestId('v10e-club-diorama').waitFor();await view(r,'v10f-club-'+fixture.cleared);results.push({earnedClubFixture:fixture.cleared,sets:fixture.matchSeq});});
 // Real earned late-career cash funds the existing three home upgrades.
 let furnished=late;
 for(let tier=1;tier<=3;tier++){
  const prev=furnished;furnished=improveDeltaHome(furnished);assert.equal(furnished.housing,tier);assert.ok(furnished.athlete.economy.cashCents<prev.athlete.economy.cashCents);
  await run({fixture:furnished},async r=>{const room=r.p.getByTestId('v10e-home-diorama');await room.waitFor();assert.equal(await room.getAttribute('data-tier'),String(tier));await view(r,'v10f-home-tier-'+tier);results.push({earnedHousingTier:tier,cash:furnished.athlete.economy.cashCents});});
 }
 await run({fixture:furnished},async r=>{
  await r.p.clock.setFixedTime(new Date(furnished.clockMs+24*3600000));await r.p.reload();await r.p.getByTestId('w19-delta').waitFor();const next=await r.read();
  assert.ok(next.bankCents<=incomeCapacity(next));assert.deepEqual(next.equipment,furnished.equipment);assert.equal(next.housing,3);
  results.push({returnAfter24h:true,cappedIncome:true,homePreserved:true});
 });
 await run({fixture:late},async r=>{await r.tap(r.p.getByTestId('v10f-story').locator('summary').first());await r.tap(r.p.getByTestId('v10f-chapter-5').locator('summary'));await r.p.getByTestId('v10f-chapter-5').scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-story-resolution');await r.tap(r.p.getByTestId('v10f-chapter-6').locator('summary'));await r.p.getByTestId('v10f-chapter-6').scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-story-epilogue');await r.tap(r.p.getByTestId('v10f-read-through-6'));await r.wait(['world','functional','storyRead'],7);await court(r);await r.p.getByTestId('v10d-elite-rewards').waitFor();await view(r,'v10f-post-title');await r.p.getByTestId('v10d-elite-rewards').scrollIntoViewIfNeeded();await snapshot(r.p,'v10f-elite-eligibility');const x=await r.read();assert.equal(x.tour.eliteCompleted.styles,1);assert.equal(x.equipment.cases.filter(c=>c.id.startsWith('milestone:elite:')).length,1);results.push({earnedLateFixture:true,sets:late.matchSeq,elite:1,storyRead:7});});
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/browser.json',JSON.stringify({results,errors,screens},null,2));}
console.log('V10.F browser PASS',results.length,'scenarios',screens.length,'screenshots');
