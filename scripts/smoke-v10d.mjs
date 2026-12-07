import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {careerVariant,PR42_KEY} from '../src/experimental/v8c/variant';
import {initializeCareerWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,equipFrame} from '../src/experimental/v10b/rewards';
import {initializeDevelopment,startHomeProgram} from '../src/experimental/v10c/development';
import {advanceDelta,buyHomeTrainingEquipment,canPlayChampion,createDelta,deltaRival,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour} from '../src/experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=process.env.V10D_OUTPUT??'artifacts/v10d';
await mkdir(out,{recursive:true});
const results=[],errors=[],screens=[];
const base=n=>initializeDevelopment(initializeEquipment(createDelta(n)));
const fresh=n=>initializeCareerWorld(base(n));
const seed=Array.from({length:150},(_,i)=>1796600000000+i).find(n=>prepareDeltaMatch(base(n),false,'balanced').draft?.choices.balanced.winner==='player_pair');
assert.ok(seed);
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
let title,progressed,crown,late;
let s=fresh(seed+5);
for(let i=0;i<180&&s.cleared<4;i++){
 if(!title&&s.cleared===0&&s.world.series.won===1&&prepareDeltaMatch(s,true,'balanced').draft?.choices.balanced.winner==='player_pair')title=s;
 s=improve(play(s));
 if(!progressed&&s.cleared===1)progressed=s;
}
assert.ok(title&&progressed);assert.equal(s.cleared,4);crown=s;
const cups=['glass','overhead','precision'];
for(const event of cups)for(let i=0;i<70&&!s.arenaMedals?.includes(event);i++)s=improve(play(s,canPlayChampion(s),canPlayChampion(s)?event:undefined));
assert.equal(s.arenaMedals.length,3);
for(const elite of [false,true]){
 s=startDeltaTour(s,'styles',elite);assert.ok(s.tour.active);
 for(let i=0;i<160&&s.tour?.active;i++){const event=cups.find(e=>!s.tour.active.rounds.some(r=>r.event===e));s=improve(play(s,canPlayChampion(s),canPlayChampion(s)?event:undefined,elite&&canPlayChampion(s)));}
 assert.equal(s.tour.active,undefined);
}
late=s;assert.equal(late.tour.eliteCompleted.styles,1);
const snapshot=async(p,name)=>{await p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});screens.push(name+'.png');};
async function run({control=false,width=393,ru=false,large=false,fixture,legacy,fallback=false}={},fn){
 const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,args:process.env.V10D_SINGLE_PROCESS==='1'?['--single-process','--disable-gpu']:['--enable-unsafe-swiftshader']});
 try{
 const context=await b.newContext({viewport:{width,height:852},hasTouch:width<800,isMobile:width<800,reducedMotion:'reduce',deviceScaleFactor:1});
 if(fallback)await context.addInitScript(()=>Object.defineProperty(navigator,'locks',{configurable:true,value:undefined}));
 const p=await context.newPage();p.setDefaultTimeout(10000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const query=(control?'v10c=1':'v10d=1')+(ru?'&lang=ru':'')+(legacy?'&import=pr42':'');
 const key=careerVariant(query).key;
 const url=(control?(process.env.V10D_BASELINE_URL??'http://127.0.0.1:4490'):(process.env.SMOKE_URL??'http://127.0.0.1:4491'))+'/delta/?'+query;
 const start=fixture??legacy;
 if(start)await context.addInitScript(({k,raw})=>{if(!localStorage.getItem(k))localStorage.setItem(k,raw);},{k:legacy?PR42_KEY:key,raw:serializeDelta(start)});
 const now=start?.clockMs??seed;
 await p.clock.setFixedTime(new Date(now));await p.goto(url);await p.getByTestId('w19-delta').waitFor();
 if(large)await p.evaluate(()=>document.documentElement.style.fontSize='150%');
 const read=()=>p.evaluate(k=>localStorage.getItem(k)?JSON.parse(JSON.parse(localStorage.getItem(k)).payload):null,key);
 const wait=async(path,value)=>p.waitForFunction(({key,path,value})=>{const r=localStorage.getItem(key);return r&&path.reduce((x,k)=>x?.[k],JSON.parse(JSON.parse(r).payload))===value;},{key,path,value});
 const tap=async loc=>width<800?loc.tap():loc.click();
 const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
 return await fn({p,read,wait,tap,button,url,overflow,key,context,now,ru});
 }finally{await b.close();}
}
const court=async r=>r.tap(r.button(r.ru?'На корт':'Head to court'));
const result=async r=>{await r.tap(r.button('See result'));await r.p.getByTestId('delta-receipt').waitFor();return r.read();};
try{
 const first=await run({control:true},async r=>{await snapshot(r.p,'pr42-home-393');await court(r);await snapshot(r.p,'pr42-court-393');await r.tap(r.p.getByTestId('delta-play'));const state=await result(r);await snapshot(r.p,'pr42-result-393');return state;});
 await run({},async r=>{await snapshot(r.p,'v10d-home-393');await court(r);await r.p.getByTestId('v10d-road').waitFor();await snapshot(r.p,'v10d-court-393');await r.tap(r.p.getByTestId('delta-play'));const state=await result(r);assert.deepEqual(state.last,first.last);assert.deepEqual(state.equipment,first.equipment);assert.deepEqual(state.athlete,first.athlete);await snapshot(r.p,'v10d-result-393');results.push({matchedFirst:true,homeToSetTaps:2,receipt:state.last});});
 for(const width of [320,375,393,430,1440])await run({width,ru:width===320||width===430,large:width===320},async r=>{
  await court(r);const road=r.p.getByTestId('v10d-road');await road.waitFor();
  const summary=road.locator('summary').first();await summary.focus();await r.p.keyboard.press('Enter');await road.locator('.career-stop').first().waitFor();
  const box=await summary.boundingBox();assert.ok(box.height>=44);assert.ok(await r.overflow());await road.scrollIntoViewIfNeeded();await snapshot(r.p,'v10d-road-'+width);
  results.push({width,locale:r.ru?'ru':'en',largeText:width===320,keyboard:true,overflow:false});
 });
 await run({legacy:first},async r=>{
  await r.p.clock.setFixedTime(new Date(r.now+1000));await r.wait(['world','importedSets'],first.matchSeq);const copied=await r.read();
  assert.deepEqual(copied.equipment,first.equipment);assert.deepEqual(copied.development,first.development);assert.deepEqual(copied.athlete,first.athlete);assert.equal(copied.xp,first.xp);
  const old=await r.p.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload),PR42_KEY);assert.deepEqual(old,first);results.push({migration:true,sourceUnchanged:true});
 });
 await run({fixture:title},async r=>{
  await court(r);await r.p.getByTestId('v10d-series').waitFor();assert.match(await r.p.getByTestId('v10d-series').innerText(),/^1 :/);await snapshot(r.p,'v10d-title-ready');
  await r.tap(r.p.getByTestId('delta-champion'));await r.wait(['draft','seq'],title.matchSeq+1);
  await r.p.reload();await r.button('See result').waitFor();const won=await result(r);assert.equal(won.cleared,1);assert.equal(won.world.lastSeries.won,2);assert.equal(won.equipment.cases.filter(c=>c.id==='milestone:title:1').length,1);
  await snapshot(r.p,'v10d-title-won');await r.p.goto(r.url);await court(r);await r.p.getByTestId('v10d-road').waitFor();await snapshot(r.p,'v10d-next-club');assert.equal((await r.read()).matchSeq,won.matchSeq);results.push({resumedTitle:true,from:title.matchSeq,to:won.matchSeq,newClub:won.cleared});
 });
 await run({fixture:progressed},async r=>{
  const old=progressed.athlete.selectedPartnerId,candidate=old==='partner_sofia'?'partner_mateo':'partner_sofia';
  const panel=async()=>{await r.tap(r.button('Athlete'));await r.tap(r.p.locator('summary').filter({hasText:'Pair and court side'}));return r.p.getByTestId('v7-partner-'+candidate).locator('..');};
  let card=await panel();await card.scrollIntoViewIfNeeded();await snapshot(r.p,'v10d-partner-comparison');await r.tap(card.getByRole('button',{name:'Invite to club set'}));await r.wait(['trialPartner'],candidate);
  await r.p.goto(r.url);await court(r);await r.tap(r.p.getByTestId('delta-play'));const trial=await result(r);assert.equal(trial.athlete.story.pairHistory[candidate].played,1);
  await r.p.goto(r.url);card=await panel();await r.tap(card.getByRole('button',{name:'Choose as partner'}));await r.wait(['athlete','selectedPartnerId'],candidate);
  const switched=await r.read();assert.deepEqual(switched.athlete.story.pairHistory[old],progressed.athlete.story.pairHistory[old]);results.push({partnerTrial:true,switched:true,oldHistoryPreserved:true});
 });
 for(const fallback of [false,true])await run({fixture:title,fallback},async r=>{
  const other=await r.context.newPage();await other.clock.setFixedTime(new Date(r.now));await other.goto(r.url);await other.getByTestId('w19-delta').waitFor();await court(r);await other.getByRole('button',{name:'Head to court',exact:true}).tap();
  await r.tap(r.p.getByTestId('delta-champion'));await r.wait(['draft','seq'],title.matchSeq+1);
  await other.getByText(/Delta changed in another tab/).first().waitFor();
  const won=await result(r);assert.equal(won.cleared,1);assert.equal(won.matchSeq,title.matchSeq+1);
  await other.reload();await other.getByTestId('w19-delta').waitFor();assert.equal((await r.read()).equipment.cases.filter(c=>c.id==='milestone:title:1').length,1);await other.close();results.push({concurrentTitle:true,lock:fallback?'indexedDB':'web locks',once:true});
 });
 await run({fixture:crown},async r=>{await court(r);await r.p.getByTestId('v10d-road').waitFor();await snapshot(r.p,'v10d-crown');assert.equal((await r.read()).cleared,4);results.push({earnedCrownFixture:true,sets:crown.matchSeq,axes:crown.athlete.axes});});
 await run({fixture:late},async r=>{await court(r);await r.p.getByTestId('v10d-elite-rewards').waitFor();await snapshot(r.p,'v10d-elite-continuation');const x=await r.read();assert.equal(x.tour.eliteCompleted.styles,1);assert.equal(x.equipment.cases.filter(c=>c.id.startsWith('milestone:elite:')).length,1);results.push({earnedLateFixture:true,sets:late.matchSeq,elite:1});});
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/browser.json',JSON.stringify({results,errors,screens},null,2));}
console.log('V10.D browser PASS',results.length,'scenarios',screens.length,'screenshots');
