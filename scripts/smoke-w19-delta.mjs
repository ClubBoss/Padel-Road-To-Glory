import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const out = process.env.SMOKE_EVIDENCE_DIR ?? 'artifacts/w19/browser';
const url = process.env.SMOKE_URL ?? 'http://127.0.0.1:4173';
const deltaKey = 'padel_road_to_glory_experiment_delta_v1';
const canonicalKey = 'padel_road_to_glory_save_v1';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({headless:true, executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const context = await browser.newContext({viewport:{width:393,height:852}});
const page = await context.newPage();
const errors=[], failed=[], sizes=[], results=[];
const browserStarted = performance.now();
let firstSetWallMs;
const referenceWallMs = {};
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error') errors.push(m.text() + ' ' + m.location().url);});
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
async function openDelta(target = page){
  await target.getByTestId('open-w181-compare-lab').click();
  await target.getByTestId('w19-open-delta').click();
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
  const before = await read();
  const index = before.draft?.frontierIndex;
  const venue = index === undefined ? null : index >= 3 ? 'arena' : index >= 1 ? 'coastal' : 'municipal';
  if (venue) {
    const court = page.getByTestId('rally-court').locator('image[href$="-court.png"]');
    await court.waitFor({state:'attached'});
    assert.equal(await court.getAttribute('href'), '/assets/w13/'+venue+'-court.png', 'Live venue follows the saved frontier');
  }
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  const s=await read();
  results.push({seq:s.matchSeq,won:s.last.match.winner==='player_pair',champion:s.last.champion,advanced:s.last.advanced,score:s.last.match.finalScore});
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  return s;
}
try {
  const startTime = new Date(1765100000000);
  await page.clock.install({time:startTime});
  await page.goto(url,{waitUntil:'networkidle'});
  await page.getByTestId('open-w181-compare-lab').waitFor();
  // The app initializes its own starter save asynchronously. Snapshot only after it exists.
  await page.waitForFunction(key=>Boolean(localStorage.getItem(key)),canonicalKey);
  const before=await canonical();
  assert.ok(before,'Canonical baseline exists before Delta');
  await page.clock.setFixedTime(startTime);
  await openDelta();
  await page.getByTestId('w19-delta').waitFor();
  await page.clock.setSystemTime(startTime);
  for(const [w,h] of [[320,568],[350,667],[375,667],[393,852],[430,932],[1440,900]])await screenCheck('fresh-'+w,w,h);
  await page.setViewportSize({width:393,height:852});
  await page.evaluate(()=>document.documentElement.style.fontSize='125%');
  await screenCheck('fresh-393-large-text',393,852);
  await page.evaluate(()=>document.documentElement.style.fontSize='');
  await page.getByTestId('delta-start-study').click();
  await page.getByTestId('delta-study').waitFor();
  await tab('Workshop');
  await page.getByTestId('delta-upgrade-100').click();
  await page.getByTestId('delta-pending').waitFor();
  assert.equal((await read()).gearLevel,4);
  assert.ok((await read()).pending && (await read()).study);
  await full('parallel-projects');
  await page.clock.fastForward(11000);
  await page.getByTestId('delta-gear-class').getByText('Club custom',{exact:true}).waitFor();
  assert.equal((await read()).gearLevel,5);
  await full('gear-class-delivered');
  await page.clock.fastForward(20000);
  await page.waitForFunction(key=>!JSON.parse(JSON.parse(localStorage.getItem(key)).payload).study,deltaKey);
  await tab('Home');
  await page.getByTestId('delta-improve-home').click();
  await page.getByTestId('delta-improve-home').click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).housing===2,deltaKey);
  await page.getByTestId('delta-furnished-plate').waitFor();
  await full('rental-home');
  await tab('Court');
  const firstSetStarted = performance.now();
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
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).draft?.selected==='patient_defense',deltaKey);
  assert.equal((await read()).matchSeq,0, 'Selecting a tactic does not settle a match');
  await page.getByRole('button',{name:'Leave set',exact:true}).click();
  await page.getByTestId('delta-resume-match').click();
  await page.getByTestId('practice-match').waitFor();
  assert.equal((await read()).draft.selected,'patient_defense');
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  firstSetWallMs = Math.round(performance.now() - firstSetStarted);
  assert.equal((await read()).last.match.tacticalShift,'patient_defense');
  await full('first-match-receipt');
  let s=await read();
  results.push({seq:s.matchSeq,won:s.last.match.winner==='player_pair',champion:false,advanced:false});
  const settled=s.athlete.economy.cashCents;
  await page.getByRole('button',{name:'Key points',exact:true}).click();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  assert.equal((await read()).athlete.economy.cashCents,settled);
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  // Deliberate progression, with genuine match outcomes and ordinary UI investment.
  for(let i=0;i<20 && s.cleared===0;i++){
    await tab('Athlete');
    for(const axis of ['control','agility','power']){
      const upgrade=page.getByTestId('delta-axis-'+axis);
      if(await upgrade.isEnabled()){
        const before = await read();
        await upgrade.click();
        await page.waitForFunction(({key,xp})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).xp<xp,{key:deltaKey,xp:before.xp});
      }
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
  const offlineStart = await page.evaluate(() => Date.now());
  await page.goto('about:blank');
  await page.clock.setSystemTime(new Date(offlineStart + 8 * 3600000 + 120_000));
  await page.goto(url, {waitUntil:'networkidle'});
  await openDelta();
  await page.getByRole('status').getByText(/Welcome back/).waitFor();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).bankCents===9600,deltaKey);
  const returned=await read();
  assert.equal(returned.matchSeq,matchCount);
  assert.equal(returned.bankCents,1200*8);
  await full('offline-return');
  await page.getByTestId('delta-collect').click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).bankCents<10,deltaKey);
  await tab('Athlete');
  await full('qualitative-unlocks');
  const learn=page.getByRole('button',{name:/Learn \(30 XP\)/}).first();
  if(await learn.isEnabled())await learn.click();
  await page.getByRole('button', {name:'agility drill',exact:true}).click();
  await page.getByTestId('delta-training').waitFor();
  await page.getByTestId('delta-drill-props').waitFor({state:'attached'});
  await full('active-agility-drill');
  const timeBefore = (await read()).training.remainingMs;
  await tab('Court');
  await page.getByTestId('delta-play').click();
  await page.getByTestId('practice-match').waitFor();
  const paused = (await read()).training.remainingMs;
  assert.ok(paused <= timeBefore);
  await page.clock.fastForward(90_000);
  assert.equal((await read()).training.remainingMs, paused);
  s = await finish();
  assert.equal(s.draft, null);
  assert.equal(s.training.remainingMs, paused, 'Settlement resumes the remaining drill');
  await page.clock.setSystemTime(new Date(s.clockMs + s.training.remainingMs + 2_000));
  await tab('Athlete');
  await page.getByTestId('delta-start-study').click();
  await page.getByText('Next set · +0.8 agility', {exact:true}).waitFor();
  assert.equal((await read()).preparedAxis, 'agility');
  for(let i=0;i<24 && s.cleared<2;i++){
    await tab('Athlete');
    for(const axis of ['control','agility','power']){
      const upgrade=page.getByTestId('delta-axis-'+axis);
      if(await upgrade.isEnabled()){
        const before = await read();
        await upgrade.click();
        await page.waitForFunction(({key,xp})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).xp<xp,{key:deltaKey,xp:before.xp});
      }
    }
    await tab('Court');
    const champ=page.getByTestId('delta-champion');
    await ((await champ.isEnabled())?champ:page.getByTestId('delta-play')).click();
    s=await finish();
  }
  assert.ok(s.cleared >= 2, 'Carbon workshop earned in the saved career');
  await tab('Workshop');
  const careerCarbon=page.getByTestId('delta-carbon-workshop');
  await careerCarbon.getByRole('button',{name:/Buy frame/}).first().click();
  await careerCarbon.getByRole('button',{name:'Equip frame',exact:true}).click();
  await careerCarbon.getByText('Tuning 0/12 · Equipped',{exact:true}).waitFor();
  await full('earned-tier-ii-equipped');
  const other=await page.context().newPage();
  const probe = new URL('/__delta_storage_probe', url).href;
  await other.route(probe, route => route.fulfill({ body: '<!doctype html><title>Delta storage probe</title>', contentType: 'text/html' }));
  await other.goto(probe);
  // A second tab replaces the current envelope with a still-valid serialization.
  await other.evaluate(key => navigator.locks.request(key, () => {
    const raw = localStorage.getItem(key);
    localStorage.setItem(key, raw + '\n');
  }), deltaKey);
  await page.getByRole('alert').getByText(/changed in another tab/).waitFor();
  assert.equal((await read()).workshop.active, 'placement');
  await other.close();
  await page.getByRole('button',{name:'Reload Delta career',exact:true}).click();
  await page.getByTestId('w19-delta').waitFor();
  await page.getByText('Owner previews', {exact:true}).click();
  await page.locator('#delta-scenario').selectOption('9');
  const savedBefore=await read();
  await full('partner-story-preview');
  await page.locator('#delta-scenario').selectOption('6');
  await tab('Athlete');
  await page.getByTestId('delta-comeback-prep').waitFor();
  await page.getByTestId('delta-comeback-review').click();
  await page.getByTestId('delta-study').waitFor();
  await full('focused-comeback-preparation');
  assert.deepEqual(await read(),savedBefore,'Free comeback review in a disposable career cannot mutate the real save');
  await page.locator('#delta-scenario').selectOption('10');
  await full('offline-preview');
  assert.deepEqual(await read(),savedBefore);
  await page.locator('#delta-scenario').selectOption('11');
  const carbon = page.getByTestId('delta-carbon-workshop');
  await carbon.waitFor();
  await carbon.getByRole('button', {name:/Buy frame/}).first().click();
  await carbon.getByRole('button', {name:'Equip frame',exact:true}).click();
  await carbon.getByText('Tuning 0/12 · Equipped',{exact:true}).waitFor();
  await full('tier-ii-equipped');
  assert.deepEqual(await read(),savedBefore);
  await page.locator('#delta-scenario').selectOption('12');
  await page.getByText(/Arena invitations alternate/).waitFor();
  await full('arena-invitations-preview');
  const precision = page.getByTestId('delta-cup-precision');
  await precision.click();
  assert.equal(await precision.getAttribute('aria-pressed'),'true');
  let precisionWon = false;
  for (let attempt=0; attempt<8 && !precisionWon; attempt++) {
    for(let i=0;i<12 && !await page.getByTestId('delta-champion').isEnabled();i++){
      await page.getByTestId('delta-play').click();
      await page.getByRole('button',{name:'See result',exact:true}).click();
      await page.getByTestId('delta-receipt').waitFor();
      await page.getByRole('button',{name:'Back to Court',exact:true}).click();
    }
    assert.equal(await page.getByTestId('delta-champion').isEnabled(),true,'Two club wins qualify the disposable career for the cup');
    await page.getByTestId('delta-champion').click();
    await page.getByRole('heading',{name:'Precision Cup',exact:true}).waitFor();
    await page.getByTestId('rally-court').locator('image[href="/assets/w13/arena-court.png"]').waitFor({state:'attached'});
    if (attempt === 0) await full('precision-cup-live');
    await page.getByRole('button',{name:'See result',exact:true}).click();
    await page.getByTestId('delta-receipt').waitFor();
    precisionWon = await page.getByText('Cup won: Precision Cup',{exact:true}).isVisible();
    await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  }
  assert.equal(precisionWon,true,'A real completed cup was won');
  await precision.getByText('Won',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Replay last win',exact:true}).click();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  await tab('Home');
  await page.getByTestId('delta-home-cups').getByText(/1\/3/).waitFor();
  await full('arena-trophy-collection');
  await page.getByTestId('delta-mastery-collection').getByText('Mastery distinctions · 0/3',{exact:true}).waitFor();
  await tab('Court');
  await page.getByTestId('delta-mastery-goal').waitFor();
  await full('precision-mastery-goal');
  let masteryWon = false;
  for (let attempt=0; attempt<12 && !masteryWon; attempt++) {
    for (let i=0;i<12 && !await page.getByTestId('delta-champion').isEnabled();i++) {
      await page.getByTestId('delta-play').click();
      await page.getByRole('button',{name:'See result',exact:true}).click();
      await page.getByTestId('delta-receipt').waitFor();
      await page.getByRole('button',{name:'Back to Court',exact:true}).click();
    }
    await page.getByTestId('delta-champion').click();
    await page.getByRole('button',{name:'See result',exact:true}).click();
    await page.getByTestId('delta-receipt').waitFor();
    masteryWon = await page.getByText('Mastery earned: Precision master',{exact:true}).isVisible();
    await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  }
  assert.equal(masteryWon,true,'Mastery requires a distinct completed qualifying victory');
  await tab('Home');
  await page.getByTestId('delta-mastery-collection').getByText('Mastery distinctions · 1/3',{exact:true}).waitFor();
  await full('precision-mastery-earned');
  assert.deepEqual(await read(),savedBefore,'Disposable cup cannot change actual career');
  await page.locator('#delta-scenario').selectOption('-1');
  await page.getByTestId('w19-delta').getByRole('button',{name:'Back',exact:true}).click();
  for(const id of ['alpha','beta','gamma']){
    await page.getByTestId('w181-variant-'+id).click();
    assert.equal(await page.getByTestId('w181-variant-'+id).getAttribute('aria-selected'),'true');
  }
  await page.getByTestId('w181-variant-beta').click();
  const betaStart = performance.now();
  const auto = page.getByTestId('w181-beta-toggle-auto');
  await auto.click();
  await auto.getByText('Stop Auto (5)', {exact:true}).waitFor();
  referenceWallMs.betaFirstAutoSet = Math.round(performance.now() - betaStart);
  await auto.click();
  await page.getByTestId('w181-variant-gamma').click();
  const gammaStart = performance.now();
  await page.getByTestId('w181-gamma-play-exhibition').click();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByRole('button',{name:'Back to Court',exact:true}).waitFor();
  referenceWallMs.gammaExhibitionSeeResult = Math.round(performance.now() - gammaStart);
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  await page.getByTestId('w181-exit-lab').click();
  assert.deepEqual(await canonical(),before,'Canonical career progression untouched');
  const player = await browser.newPage({viewport:{width:393,height:852}});
  const playerStarted = performance.now();
  try {
    player.on('pageerror',e=>errors.push(e.message));
    player.on('response',r=>{if(r.status()>=400) failed.push(r.status()+' '+r.url());});
    const externals = [];
    player.on('request', request => {
      if (new URL(request.url()).origin !== new URL(url).origin) externals.push(request.url());
    });
    await player.goto(new URL('/delta',url).href,{waitUntil:'networkidle'});
    await player.getByTestId('delta-next-goal').filter({hasText:'first doubles set'}).waitFor();
    assert.equal(await player.getByText('Owner previews',{exact:true}).count(),0);
    assert.equal(await player.getByRole('button',{name:'Back',exact:true}).count(),0,'Direct player entry hides the lab exit');
    await player.getByTestId('delta-room-art').waitFor();
    assert.equal(await player.getByTestId('delta-room-art').locator('image[href="/assets/club-furniture/bed_t1.png"]').count(),1,'Starter room uses original furniture');
    await player.getByTestId('delta-story').getByRole('heading',{name:'The borrowed racket',exact:true}).waitFor();
    await player.getByTestId('delta-story-dialogue').filter({hasText:'One set, Alex'}).waitFor();
    await player.screenshot({path:out+'/player-opening-story.png',fullPage:true,animations:'disabled'});
    await player.getByTestId('delta-story-read').click();
    await player.reload({waitUntil:'networkidle'});
    assert.equal(await player.getByTestId('delta-story-read').count(),0,'Acknowledged opening does not repeat after reload');
    await player.getByText('Career journal',{exact:true}).click();
    await player.getByText('1. The borrowed racket',{exact:true}).waitFor();
    await player.getByText('Career journal',{exact:true}).click();
    for (const width of [320,350,375,393,430,1440]) {
      await player.setViewportSize({width,height:852});
      assert.equal(await player.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    }
    await player.setViewportSize({width:393,height:852});
    await player.setViewportSize({width:320,height:568});
    await player.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const accessibility = [];
    for (const name of ['Home','Court','Workshop','Athlete']) {
      await player.getByRole('button',{name,exact:true}).click();
      const violations = await player.evaluate(async () =>
        (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}))
          .violations.map(v => ({id:v.id, targets:v.nodes.map(n=>n.target)})),
      );
      accessibility.push({name,violations});
      assert.deepEqual(violations,[],name+' accessibility');
      await player.screenshot({path:out+'/320-'+name.toLowerCase()+'.png',animations:'disabled'});
    }
    await writeFile(out+'/player-accessibility.json',JSON.stringify(accessibility,null,2));
    await player.getByRole('button',{name:'Home',exact:true}).click();
    await player.setViewportSize({width:393,height:852});
    await player.screenshot({path:out+'/player-home.png',animations:'disabled'});
    await player.getByRole('button',{name:'Head to court',exact:true}).click();
    await player.screenshot({path:out+'/player-court.png'});
    await player.getByText(/Game plan:/).click();
    await player.getByText(/Scout suggests/).waitFor();
    const suggested = player.getByTestId('delta-scout-plan');
    if (await suggested.isEnabled()) await suggested.click();
    assert.equal(await suggested.isEnabled(),false,'Suggested plan is applied to the actual selector');
    await player.getByText(/Game plan:/).click();
    await player.getByTestId('delta-play').click();
    const openingCourt = player.getByTestId('rally-court').locator('image[href$="-court.png"]');
    await openingCourt.waitFor({state:'attached'});
    assert.equal(await openingCourt.getAttribute('href'),'/assets/w13/municipal-court.png');
    assert.equal(await player.getByTestId('rally-court').locator('[data-actor]').count(),4);
    assert.equal(await player.getByTestId('rally-court').locator('[data-player="true"]').count(),1);
    await player.getByTestId('rally-receiving-zone').waitFor({state:'attached'});
    await player.getByTestId('delta-shot-route').waitFor();
    const liveCourt=player.getByTestId('rally-court');
    assert.equal(await liveCourt.locator('[data-role="hitter"]').count(),1);
    assert.equal(await liveCourt.locator('[data-role="receiver"]').count(),1);
    assert.equal(await liveCourt.locator('[data-role="support"]').count(),2);
    await player.getByRole('button',{name:'Pause',exact:true}).click();
    const frozenBall=liveCourt.getByTestId('rally-ball-core');
    await frozenBall.waitFor();
    const frozen=await frozenBall.getAttribute('cx');
    await player.clock.fastForward(500);
    assert.equal(await frozenBall.getAttribute('cx'),frozen,'Pause keeps the ball visible and frozen');
    await player.screenshot({path:out+'/player-paused-match.png',animations:'disabled'});
    await player.getByRole('button',{name:'Play',exact:true}).click();
    await player.screenshot({path:out+'/player-live-match.png',animations:'disabled'});
    await player.getByRole('button',{name:'Mute match sound',exact:true}).click();
    await player.getByRole('button',{name:'Unmute match sound',exact:true}).waitFor();
    await player.getByRole('button',{name:'See result',exact:true}).click();
    await player.getByTestId('delta-receipt').waitFor();
    assert.equal(await player.getByTestId('rally-court').isVisible(),false,'Completed Delta result prioritizes rewards, not inactive court');
    await player.screenshot({path:out+'/player-result.png'});
    await player.getByRole('button',{name:'Key points',exact:true}).click();
    await player.getByTestId('rally-court').waitFor();
    await player.getByRole('button',{name:'See result',exact:true}).click();
    await player.getByTestId('delta-receipt').waitFor();
    await player.getByRole('button',{name:'Back to Court',exact:true}).click();
    await player.getByRole('button',{name:'Workshop',exact:true}).click();
    await player.getByTestId('delta-workbench-art').waitFor();
    await player.getByTestId('delta-upgrade-1').getByText(/Tune · 1 step/).waitFor();
    await player.getByTestId('delta-upgrade-1').getByText(/Gain: \+0\.06 P \/ \+0\.04 A \/ \+0\.08 C/).waitFor();
    await player.getByTestId('delta-upgrade-1').click();
    await player.getByTestId('delta-investment').filter({hasText:'1/15'}).waitFor();
    await player.screenshot({path:out+'/player-workshop.png',animations:'disabled'});
    await player.getByRole('button',{name:'Athlete',exact:true}).click();
    await player.screenshot({path:out+'/player-training.png',animations:'disabled'});
    await player.getByRole('button',{name:'Court',exact:true}).click();
    await player.getByTestId('delta-play').click();
    await player.getByRole('button',{name:'See result',exact:true}).click();
    await player.getByTestId('delta-receipt').waitFor();
    await player.reload({waitUntil:'networkidle'});
    await player.getByTestId('w19-delta').waitFor();
    const save = await player.evaluate(({deltaKey,canonicalKey}) => ({
      canonical:localStorage.getItem(canonicalKey),
      delta:JSON.parse(JSON.parse(localStorage.getItem(deltaKey)).payload)
    }),{deltaKey,canonicalKey});
    assert.equal(save.canonical,null,'Direct entry leaves canonical storage unopened');
    assert.equal(save.delta.matchSeq,2);
    assert.equal(save.delta.gearLevel,1);
    await player.getByRole('link',{name:'Русский',exact:true}).click();
    await player.getByTestId('delta-story').getByText(/Дневник карьеры/).waitFor();
    await player.getByRole('button',{name:'На корт',exact:true}).click();
    await player.getByTestId('delta-play').click();
    await player.getByRole('button',{name:'Показать итог',exact:true}).click();
    await player.getByRole('heading',{name:/Сет (выигран|проигран)/}).waitFor();
    assert.equal(await player.locator('html').getAttribute('lang'),'ru');
    assert.deepEqual(externals,[], 'Player loop has no third-party requests');
    referenceWallMs.playerEntryAndTwoSetLoop = Math.round(performance.now() - playerStarted);
  } finally {
    await player.close();
  }
  // A separate player page reuses an actually earned career, not a manufactured title.
  const veteranRaw = await page.evaluate(key=>localStorage.getItem(key),deltaKey);
  assert.ok(veteranRaw);
  const veteran = await browser.newPage({viewport:{width:393,height:852}});
  try {
    veteran.on('pageerror',e=>errors.push(e.message));
    veteran.on('response',r=>{if(r.status()>=400) failed.push(r.status()+' '+r.url());});
    await veteran.addInitScript(({key,raw,origin})=>{if(location.origin===origin)localStorage.setItem(key,raw);},
      {key:deltaKey,raw:veteranRaw,origin:new URL(url).origin});
    await veteran.clock.install({time:new Date(savedBefore.clockMs)});
    await veteran.goto(new URL('/delta',url).href,{waitUntil:'networkidle'});
    const shelf = veteran.getByTestId('delta-title-trail');
    await shelf.waitFor();
    assert.equal(await shelf.getByText('Won',{exact:true}).count(),Math.min(4,savedBefore.cleared));
    await veteran.getByTestId('delta-furnished-plate').waitFor();
    await veteran.screenshot({path:out+'/player-veteran-home.png',fullPage:true,animations:'disabled'});
    await veteran.getByRole('button',{name:'Workshop',exact:true}).click();
    await veteran.getByTestId('delta-carbon-compare-overhead').waitFor();
    await veteran.screenshot({path:out+'/player-veteran-workshop.png',fullPage:true,animations:'disabled'});
    await veteran.getByRole('button',{name:'Court',exact:true}).click();
    await veteran.getByTestId('delta-play').click();
    const veteranCourt = veteran.getByTestId('rally-court').locator('image[href$="-court.png"]');
    await veteranCourt.waitFor({state:'attached'});
    assert.equal(await veteranCourt.getAttribute('href'), savedBefore.cleared>=3 ? '/assets/w13/arena-court.png' : '/assets/w13/coastal-court.png');
    await veteran.screenshot({path:out+'/player-veteran-match.png',animations:'disabled'});
    await veteran.goto(new URL('/delta?lang=ru',url).href,{waitUntil:'networkidle'});
    await veteran.getByRole('button',{name:'Мастерская',exact:true}).click();
    await veteran.getByText('Класс II · Карбон академии',{exact:true}).waitFor();
    await veteran.getByTestId('delta-carbon-compare-overhead').getByText(/Относительно текущей ракетки/).waitFor();
    await veteran.screenshot({path:out+'/player-veteran-workshop-ru.png',fullPage:true,animations:'disabled'});
    await veteran.getByRole('button',{name:'Спортсмен',exact:true}).click();
    await veteran.getByTestId('v7-technique-development').locator('summary').getByText('Мастерство приёмов',{exact:true}).click();
    assert.equal(await veteran.getByTestId('v7-technique-development').count(),1);
    assert.equal(await veteran.getByTestId('v7-equip-control').count(),1);
    await veteran.getByText('Напарник и сторона корта',{exact:true}).click();
    await veteran.getByRole('heading',{name:'Найти напарника',exact:true}).waitFor();
    await veteran.setViewportSize({width:320,height:568});
    assert.equal(await veteran.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'Russian veteran controls fit 320px');
    await veteran.getByRole('button',{name:'Корт',exact:true}).click();
    await veteran.getByTestId('delta-play').click();
    await veteran.getByTestId('rally-court').waitFor();
    await veteran.getByTestId('active-shot-badge').getByText('ПОДАЧА',{exact:true}).waitFor();
    await veteran.getByRole('button',{name:'Показать итог',exact:true}).click();
    await veteran.getByTestId('delta-receipt').getByText(/XP развития/).waitFor();
    await veteran.screenshot({path:out+'/player-veteran-result-ru.png',fullPage:true,animations:'disabled'});
  } finally { await veteran.close(); }
  assert.deepEqual(errors,[],'Browser runtime errors');
  assert.deepEqual(failed,[],'Browser HTTP errors');
  console.log(JSON.stringify({status:'PASS',sizes,results,canonicalCareerUnchanged:true,wallTimeMs:Math.round(performance.now()-browserStarted),firstSetWallMs,referenceWallMs,errors,failed},null,2));
  await writeFile(out+'/report.json',JSON.stringify({status:'PASS',sizes,results,canonicalCareerUnchanged:true,wallTimeMs:Math.round(performance.now()-browserStarted),firstSetWallMs,referenceWallMs,errors,failed},null,2));
}catch(error){
  const snapshot = await read().catch(() => null);
  if (snapshot) console.error(JSON.stringify({
    clockMs:snapshot.clockMs, matchSeq:snapshot.matchSeq, training:snapshot.training,
    preparedAxis:snapshot.preparedAxis, hasDraft:Boolean(snapshot.draft),
  }));
  await full('failure-state').catch(()=>{});
  await writeFile(out+'/report.json',JSON.stringify({status:'FAIL',error:String(error),sizes,results,errors,failed},null,2));
  throw error;
}finally{await browser.close();}
