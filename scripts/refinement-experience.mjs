import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
import {careerVariant} from '../src/experimental/v8c/variant';
import {deserializeDelta,serializeDelta} from '../src/experimental/w19/deltaStorage';
import {advanceDelta,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,canPlayChampion,deltaFrontier,deltaRival} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {openEquipmentCase,equipFrame} from '../src/experimental/v10b/rewards';
import {equipAccessory,ownedAccessories} from '../src/experimental/v10h/athleteKit';
import {permanentProgress,eligibleMissing} from '../src/experimental/v10b/permanentRewards';
import {CASE_POOLS} from '../src/experimental/v10b/catalog';
import {highlightPoints} from '../src/core/match/highlights';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4700',out='docs/evidence/refinement';
const readSave=async n=>deserializeDelta(await readFile('docs/evidence/consolidation/checkpoints/'+n+'.json','utf8'));
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true}),results=[],errors=[];
const axes=['power','agility','control'];
const fresh=await readSave('fresh');
let s=fresh,titleDraft;
for(let n=0;n<20;n++){
 const a=[...axes].sort((x,y)=>s.athlete.axes[x]-s.athlete.axes[y])[0];
 s=improveDeltaAxis(advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000),a);
 const d=lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced');
 s=settleDeltaMatch(d,'balanced');
 if(s.last.advanced){titleDraft=d;break;}
 for(const c of s.equipment.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 if(s.equipment.equipped==='borrowed'&&s.equipment.owned.includes('club-touch'))s=equipFrame(s,'club-touch');
}
assert.ok(titleDraft&&s.cleared===1);const titleReceipt=s;
const titleCase=s.equipment.cases.find(c=>c.id==='milestone:title:1');assert.ok(titleCase&&!titleCase.receipt);
const progress=permanentProgress(s.equipment.cases),missing=eligibleMissing(titleCase.pool,progress.owned);
const expectedOpened=openEquipmentCase(s,titleCase.id),received=expectedOpened.equipment.cases.find(c=>c.id===titleCase.id).receipt;
const title={match:s.matchSeq,ownedBefore:[...progress.owned],eligibleMissing:missing,rareMisses:progress.rareMisses,baseDuplicateOdds:CASE_POOLS[titleCase.pool].filter(([id])=>progress.owned.has(id)).reduce((a,[,w])=>a+w,0),actualReceipt:received,earnedJersey:ownedAccessories(expectedOpened).includes('apparel-club')};
assert.ok(title.earnedJersey);
const stats=[];
for(const name of ['fresh','near','intermediate','gap','advanced']){
 const x=await readSave(name);const d=prepareDeltaMatch(x,canPlayChampion(x),'balanced').draft,m=d.choices.balanced;
 let hero=0,partner=0,opponents=0;
 for(const e of m.events)for(const z of e.rally?.strokes??[]){if(z.pair==='opponent_pair')opponents++;else if(z.from.startsWith(m.playerSide))hero++;else partner++;}
 stats.push({name,seed:m.seed,visualHeroStrokes:hero,visualPartnerStrokes:partner,visualOpponentStrokes:opponents,visualHeroShare:hero/(hero+partner),individualAttribution:false});
}
const keyFor=route=>careerVariant('?sportfirst='+route).key;
async function setup(route,state,offset=0,motion='reduce'){
 const key=keyFor(route),raw=serializeDelta(state),ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:motion,deviceScaleFactor:1});
 await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 await p.clock.install({time:new Date(state.clockMs+offset)});await p.clock.setFixedTime(new Date(state.clockMs+offset));await p.goto(root+'/delta/?sportfirst='+route);
 const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
 const wait=async fn=>{for(let i=0;i<100;i++){const a=await read();if(a&&fn(a))return a;await p.waitForTimeout(80);}throw Error('state timeout');};
 return {p,ctx,read,wait,key};
}
try{
 for(const route of [8,9]){
  const {p,ctx,wait,read}=await setup(route,titleDraft);
  try{
   await p.getByTestId('rally-court').waitFor();await p.getByRole('button',{name:'See result',exact:true}).click();await p.getByTestId('delta-receipt').waitFor();
   const actual=await wait(x=>x.matchSeq===titleReceipt.matchSeq&&!x.draft);assert.deepEqual(actual.last,titleReceipt.last);assert.deepEqual(actual.equipment,titleReceipt.equipment);
   const mark=route===9?p.getByTestId('refined-title-celebration'):p.locator('.sunny-result-hero');await mark.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+route+'-first-title.png'});
   const card=p.locator('[data-case-id="milestone:title:1"]');await card.getByRole('button',{name:'Open case',exact:true}).click();const opened=await wait(x=>x.equipment.cases.find(c=>c.id===titleCase.id).receipt);
   assert.deepEqual(opened.equipment,expectedOpened.equipment);assert.equal(opened.athlete.economy.cashCents,expectedOpened.athlete.economy.cashCents);
   await card.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+route+'-title-reward.png'});
   if(route===9){await card.getByTestId('refined-equip-milestone').click();const fitted=await wait(x=>x.athleteKit.active.apparel==='apparel-club');assert.deepEqual(fitted.athleteKit,equipAccessory(expectedOpened,'apparel-club',expectedOpened.athleteKit.revision).athleteKit);assert.deepEqual(fitted.equipment,expectedOpened.equipment);await p.reload();assert.equal((await read()).athleteKit.active.apparel,'apparel-club');}
   results.push({route,title:true,exactReceipt:true,actualReward:received,jerseyEquipped:route===9});
  }finally{await ctx.close();}
 }
 const pending=startHomeProgram(fresh,'power',true),elapsed=300000,expected=advanceDelta(pending,pending.clockMs+elapsed);
 for(const route of [8,9]){
  const {p,ctx,read,wait}=await setup(route,pending,elapsed);
  try{
   const settled=await wait(x=>!x.development.home);assert.deepEqual(settled.athlete.axes,expected.athlete.axes);assert.equal(settled.xp,expected.xp);
   if(route===9){const card=p.getByTestId('refined-return-growth');await card.waitFor();await card.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/9-return.png'});await card.getByRole('button',{name:'Continue',exact:true}).click();await card.waitFor({state:'detached'});assert.deepEqual(await read(),settled);}else{await p.screenshot({path:out+'/8-return.png'});}
   results.push({route,return:true,axes:expected.athlete.axes,summary:route===9,noExtraAward:true});
  }finally{await ctx.close();}
 }
 const active=await readSave('active-talent'),draft=lockDeltaTactic(prepareDeltaMatch(active,true,'balanced'),'balanced'),m=draft.draft.choices.balanced;
 const expectedTalent=settleDeltaMatch(draft,'balanced'),{p,ctx,wait,read}=await setup(9,draft,0,'no-preference');
 try{
  const court=p.getByTestId('rally-court');await court.waitFor();
  let target;for(const [point,e] of m.events.entries()){const step=e.causalExchange?.net?.steps.find(z=>z.actor==='player_pair'&&z.strokeIndex!==null&&(z.perk||z.minor));if(step){target={point,step};break;}}
  assert.ok(target);await p.getByRole('button',{name:'Full set',exact:true}).click();await p.getByTestId('speed-1x').click();if(await p.getByTestId('match-play-pause').innerText()==='Pause')await p.getByTestId('match-play-pause').click();
  for(let i=0;i<target.point;i++)await p.getByRole('button',{name:'Next',exact:true}).click();
  assert.equal(Number(await court.getAttribute('data-playback-point')),target.point);
  await p.getByTestId('match-play-pause').click();
  let cue;
  for(let n=0;n<400;n++){await p.clock.runFor(50);const visible=await p.getByTestId('consolidation-event-cue').allTextContents();if(visible.some(t=>/Recovery footwork|Double-Glass Rescue/.test(t))){cue=visible;break;}}
  assert.ok(cue);await p.getByTestId('consolidation-event-cue').scrollIntoViewIfNeeded();await p.screenshot({path:out+'/9-talent-activation.png'});
  await p.getByRole('button',{name:'Key points',exact:true}).click();await p.getByTestId('speed-4x').click();
  for(let n=0;n<100;n++){await p.clock.runFor(5000);if((await read())?.matchSeq===active.matchSeq+1)break;}
  await p.getByTestId('delta-receipt').waitFor();const settled=await wait(x=>x.matchSeq===active.matchSeq+1);assert.deepEqual(settled.last,expectedTalent.last);assert.equal(settled.xp,expectedTalent.xp);assert.deepEqual(settled.equipment,expectedTalent.equipment);
  results.push({route:9,actualTalentCue:cue,recordedPoint:target.point,recordedStep:target.step.strokeIndex,keyPoints:highlightPoints(m.events).length,totalPoints:m.events.length,parity:true});
 }finally{await ctx.close();}
 // Reproduce tied attributes in a legitimately available opponent; verify the UI is not misleading.
 const {p:tp,ctx:tc}=await setup(9,fresh);
 try{
  await tp.getByRole('button',{name:'Court',exact:true}).click();const list=tp.getByTestId('v10f-rivals');await list.locator('summary').click();
  const tied=deltaFrontier(fresh).ordinaryRivals.map(r=>deltaRival(fresh,false,'club',undefined,false,r.name)).find(r=>new Set(Object.values(r.axes)).size===1);
  if(tied){const option=tp.getByTestId('v10f-rival-'+tied.name);await option.click();assert.match(await option.innerText(),/Even attributes/);assert.doesNotMatch(await option.innerText(),/Highest|Lowest/);await tp.screenshot({path:out+'/9-tied-rival.png'});results.push({tiedRival:tied.name,corrected:true});}
 }finally{await tc.close();}
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/experience.json',JSON.stringify({results,errors,title,visualParticipation:stats},null,2));}
console.log(JSON.stringify({results,title,visualParticipation:stats}));
