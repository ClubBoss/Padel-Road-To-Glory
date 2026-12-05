import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const out = process.env.SMOKE_EVIDENCE_DIR ?? 'artifacts/w19/browser';
const url = process.env.SMOKE_URL ?? 'http://127.0.0.1:4173';
const deltaKey = 'padel_road_to_glory_experiment_delta_v1';
const canonicalKey = 'padel_road_to_glory_save_v1';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport:{width:393,height:852}});
const errors=[], failed=[], sizes=[], results=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
page.on('response',r=>{if(r.status()>=400) failed.push(r.status()+' '+r.url());});
const shot = name => page.screenshot({path:out+'/'+name+'.png', animations:'disabled'});
const full = name => page.screenshot({path:out+'/'+name+'.png', fullPage:true, animations:'disabled'});
const read = () => page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),deltaKey);
const canonical = () => page.evaluate(key=>{
  const raw=localStorage.getItem(key);
  if(!raw)return null;
  const s=JSON.parse(raw).state;
  return {cash:s.economy.cashCents, played:s.league.totalPlayed, wins:s.league.totalWins, started:s.careerStarted,
    axes:s.axes, owned:s.ownedItemIds, equipped:s.equippedItems, tuning:s.racketTuning, history:s.story.pairHistory};
},canonicalKey);
async function openDelta(){
  await page.getByTestId('open-w181-compare-lab').click();
  await page.getByTestId('w19-open-delta').click();
}
async function screenCheck(tag,width,height){
  await page.setViewportSize({width,height});
  await page.waitForTimeout(100);
  const overflow = await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  assert.equal(overflow,false,tag+' horizontal overflow');
  sizes.push({tag,width,height,overflow});
  await shot(tag);
}
async function tab(name){await page.getByRole('navigation',{name:'Delta career'}).getByRole('button',{name,exact:true}).click();}
async function finish(){
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  const s=await read();
  results.push({seq:s.matchSeq,won:s.last.match.winner==='player_pair',champion:s.last.champion,advanced:s.last.advanced,score:s.last.match.finalScore});
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  return s;
}
try {
  await page.clock.install({time:new Date(1765100000000)});
  await page.goto(url,{waitUntil:'networkidle'});
  await page.getByTestId('open-w181-compare-lab').waitFor();
  // The app initializes its own starter save asynchronously. Snapshot only after it exists.
  await page.waitForFunction(key=>Boolean(localStorage.getItem(key)),canonicalKey);
  const before=await canonical();
  assert.ok(before,'Canonical baseline exists before Delta');
  await openDelta();
  await page.getByTestId('w19-delta').waitFor();
  for(const [w,h] of [[320,568],[350,667],[375,667],[393,852],[430,932],[1440,900]])await screenCheck('fresh-'+w,w,h);
  await page.setViewportSize({width:393,height:852});
  await page.evaluate(()=>document.documentElement.style.fontSize='125%');
  await screenCheck('fresh-393-large-text',393,852);
  await page.evaluate(()=>document.documentElement.style.fontSize='');
  await page.getByTestId('delta-start-study').click();
  await tab('Workshop');
  await page.getByTestId('delta-upgrade-10').click();
  assert.equal((await read()).gearLevel,4);
  assert.ok((await read()).pending && (await read()).study);
  await full('parallel-projects');
  await page.clock.fastForward(11000);
  await page.getByTestId('delta-gear-class').getByText('Club custom',{exact:true}).waitFor();
  assert.equal((await read()).gearLevel,5);
  await full('gear-class-delivered');
  await page.clock.fastForward(20000);
  assert.equal((await read()).study,null);
  await tab('Home');
  await page.getByTestId('delta-improve-home').click();
  await page.getByTestId('delta-improve-home').click();
  assert.equal((await read()).housing,2);
  await full('rental-home');
  await tab('Court');
  await page.getByTestId('delta-play').click();
  await page.getByTestId('practice-match').waitFor();
  const draft=(await read()).draft;
  assert.ok(draft);
  assert.equal((await read()).matchSeq,0);
  await shot('live-opening');
  await page.reload({waitUntil:'networkidle'});
  await openDelta();
  await page.getByTestId('practice-match').waitFor();
  assert.deepEqual((await read()).draft,draft);
  const pause=page.getByRole('button',{name:'Pause',exact:true});
  if(await pause.isVisible())await pause.click();
  const change=page.getByTestId('tactical-changeover');
  for(let i=0;i<20&&!await change.isVisible();i++)await page.getByRole('button',{name:'Next',exact:true}).click();
  await change.waitFor();
  await shot('saved-live-changeover');
  await change.getByRole('button',{name:/Defend deep/}).click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).matchSeq===1,deltaKey);
  assert.equal((await read()).last.match.tacticalShift,'patient_defense');
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  await full('first-match-receipt');
  let s=await read();
  results.push({seq:s.matchSeq,won:s.last.match.winner==='player_pair',champion:false,advanced:false});
  const settled=s.athlete.economy.cashCents;
  await page.getByRole('button',{name:'Replay same set',exact:true}).click();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  assert.equal((await read()).athlete.economy.cashCents,settled);
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  // Deliberate progression, with genuine match outcomes and ordinary UI investment.
  for(let i=0;i<20 && s.cleared===0;i++){
    await tab('Athlete');
    for(const axis of ['control','agility','power']){
      const upgrade=page.getByTestId('delta-axis-'+axis);
      if(await upgrade.isEnabled())await upgrade.click();
    }
    await tab('Court');
    const champ=page.getByTestId('delta-champion');
    const challenge=await champ.isEnabled();
    await (challenge?champ:page.getByTestId('delta-play')).click();
    s=await finish();
  }
  assert.ok(s.wins>=1,'Earned first match win in real browser');
  assert.ok(s.cleared>=1,'Earned champion progression in real browser');
  await full('earned-new-circuit');
  const matchCount=s.matchSeq;
  await page.clock.fastForward(8*3600000);
  const returned=await read();
  assert.equal(returned.matchSeq,matchCount);
  assert.equal(returned.bankCents,1200*8);
  await full('offline-return');
  await page.getByTestId('delta-collect').click();
  assert.ok((await read()).bankCents<10);
  await tab('Athlete');
  await full('qualitative-unlocks');
  const learn=page.getByRole('button',{name:/Learn \(30 XP\)/}).first();
  if(await learn.isEnabled())await learn.click();
  await page.locator('#delta-scenario').selectOption('9');
  const savedBefore=await read();
  await full('partner-story-preview');
  await page.locator('#delta-scenario').selectOption('10');
  await full('offline-preview');
  assert.deepEqual(await read(),savedBefore);
  await page.locator('#delta-scenario').selectOption('-1');
  await page.getByTestId('w19-delta').getByRole('button',{name:'Back',exact:true}).click();
  for(const id of ['alpha','beta','gamma']){
    await page.getByTestId('w181-variant-'+id).click();
    assert.equal(await page.getByTestId('w181-variant-'+id).getAttribute('aria-selected'),'true');
  }
  await page.getByTestId('w181-exit-lab').click();
  assert.deepEqual(await canonical(),before,'Canonical career progression untouched');
  assert.deepEqual(errors,[],'Browser runtime errors');
  assert.deepEqual(failed,[],'Browser HTTP errors');
  console.log(JSON.stringify({status:'PASS',sizes,results,canonicalCareerUnchanged:true,errors,failed},null,2));
  await writeFile(out+'/report.json',JSON.stringify({status:'PASS',sizes,results,canonicalCareerUnchanged:true,errors,failed},null,2));
}catch(error){
  await full('failure-state').catch(()=>{});
  await writeFile(out+'/report.json',JSON.stringify({status:'FAIL',error:String(error),sizes,results,errors,failed},null,2));
  throw error;
}finally{await browser.close();}
