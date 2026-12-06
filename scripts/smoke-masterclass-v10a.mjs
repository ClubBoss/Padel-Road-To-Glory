import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { careerVariant } from '../src/experimental/v8c/variant.ts';
import { canPlayChampion, createDelta, playDeltaMatch } from '../src/experimental/w19/deltaEngine.ts';
import { deserializeDelta, serializeDelta } from '../src/experimental/w19/deltaStorage.ts';
import { enableLoot } from '../src/experimental/v8b/earnedLoot.ts';
import { earnedFrames, enableEarnedFrames, settleCareerAwards } from '../src/experimental/v9a/earnedFrames.ts';

const { chromium } = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'))('playwright');
const browser = await chromium.launch({ executablePath:process.env.PADEL_CHROMIUM, args:['--enable-unsafe-swiftshader'] });
const challenger = process.env.V10A_CHALLENGER === '1';
const isVisual = version => challenger || version==='candidate';
const route = version => challenger ? version==='base'?'v10a':'v10a2' : version==='base'?'v9a':'v10a';
const output = process.env.V10A_OUTPUT ?? (challenger ? 'artifacts/masterclass-v10a2' : 'artifacts/masterclass-v10a');
const urls = {
  base:process.env.V10A_BASELINE_URL ?? 'http://127.0.0.1:4191',
  candidate:process.env.SMOKE_URL ?? 'http://127.0.0.1:3000',
};
const time = 1765100000000;
const report = { status:'RUNNING', seed:time, browser:browser.version(), comparisons:{}, responsive:[], screenshots:[], errors:[] };
await mkdir(output,{recursive:true});

const button = (page,name) => page.getByRole('button',{name,exact:true});
async function open(version,{width=393,height=852,ru=false,scale=100,motion='reduce',bag=true,state,seed=time}={}) {
  const context = await browser.newContext({viewport:{width,height},reducedMotion:motion});
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>report.errors.push(version+': '+error.message));
  const query = (route(version)+'=1') + '&prep=auto&gear=earned' + (bag?'&reveal=bag':'') + (ru?'&lang=ru':'');
  const key = careerVariant(query).key;
  if (state) {
    const raw = serializeDelta(state);
    assert.deepEqual(deserializeDelta(raw),state);
    await page.addInitScript(({key,raw})=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,raw);
    },{key,raw});
  }
  const advance = ms => page.clock.setFixedTime(new Date(seed+ms));
  await advance(0);
  const start = performance.now();
  await page.goto(urls[version]+'/delta/?'+query);
  const tab = name => page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  const read = () => page.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload),key);
  const play = kind => page.getByTestId(kind==='title'?'delta-champion':'delta-play').click();
  const result = async()=> {
    await button(page,ru?'Показать итог':'See result').click();
    await page.getByTestId('delta-receipt').waitFor();
    return read();
  };
  const back = () => button(page,ru?'На корт':'Back to Court').click();
  if (scale!==100) await page.evaluate(n=>{document.documentElement.style.fontSize=n+'%'},scale);
  return {tab,read,play,result,back,page,key,context,advance,start};
}
async function shot(c,name,fullPage=false,animations='disabled') {
  await c.page.screenshot({path:output+'/'+name+'.png',fullPage,animations});
  report.screenshots.push(name+'.png');
}
const metrics = async locator => {
  const box = await locator.boundingBox();
  assert.ok(box);
  return Object.fromEntries(Object.entries(box).map(([k,v])=>[k,Math.round(v)]));
};
const resumeHome = async c => {
  await c.page.reload();
  await c.page.getByRole('navigation').waitFor();
  assert.equal(await c.page.getByTestId('v9a-equipment').count(),0);
};
const committed = s => ({
  matchSeq:s.matchSeq, wins:s.wins, titles:s.titles, cleared:s.cleared, xp:s.xp, cash:s.athlete.economy.cashCents,
  purse:s.last?.cashCents, ledger:s.athlete.economy, trace:s.last?.match, prizes:earnedFrames(s)?.prizes, axes:s.athlete.axes, frame:s.clubFrame, workshop:s.workshop,
});
const firstFrame = c => c.page.getByTestId('v9a-frame-prize-first-win');
async function openPreparation(page) {
  const preparation = page.getByTestId('v10a2-preparation');
  if (await preparation.count() && await preparation.getAttribute('open') === null) {
    await preparation.locator('summary').click();
  }
}

async function fresh(version) {
  const visual = isVisual(version);
  const c = await open(version,{motion:'no-preference'});
  const {page} = c;
  const head = button(page,'Head to court');
  await head.waitFor();
  const timings = {firstActionMs:Math.round(performance.now()-c.start),homeCta:await metrics(head)};
  if (challenger && version==='candidate') {
    const stage = page.locator('.journey-home-stage');
    assert.ok(await stage.isVisible());
    const dock = await metrics(page.getByRole('navigation'));
    assert.ok(dock.y + dock.height <= 853 && dock.y >= 650);
    assert.ok(timings.homeCta.y + timings.homeCta.height <= dock.y);
    assert.equal(await page.getByTestId('v10a2-preparation').getAttribute('open'),null);
    timings.dock = dock;
    timings.athlete = await metrics(page.getByTestId('masterclass-location-athlete'));
  }
  await shot(c,version+'-01-fresh-home');
  await head.click();
  const play = page.getByTestId('delta-play');
  timings.courtCta = await metrics(play);
  await shot(c,version+'-02-court');
  await c.play();
  await page.getByTestId('rally-court').waitFor();
  timings.firstLiveMs = Math.round(performance.now()-c.start);
  await shot(c,version+'-03-live');
  await button(page,'Formation').click();
  await page.getByRole('region',{name:'Pair formation'}).waitFor();
  await button(page,'Formation').click();
  const change = page.getByTestId('tactical-changeover');
  for (let i=0;i<30 && !(await change.isVisible());i++) await button(page,'Next').click();
  await change.waitFor();
  await shot(c,version+'-04-changeover');
  await page.reload();
  await page.getByTestId('v9a-resume-opening').waitFor();
  await shot(c,version+'-05-restart');
  const first = await c.result();
  const other = careerVariant('?'+route(version==='candidate'?'base':'candidate')+'=1&prep=auto&gear=earned&reveal=bag').key;
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),other),null);
  assert.equal(first.wins,1);
  assert.equal(earnedFrames(first).prizes[0].opened,false);
  if (visual) {
    const purse = page.getByTestId('v10a-purse');
    await purse.getByText('For the racket').waitFor();
    assert.ok((await metrics(purse)).y<852);
  }
  await shot(c,version+'-06-win-unopened');
  await c.back();
  await resumeHome(c);
  if (visual) {
    const inbox = page.getByTestId('v10a-reward-inbox');
    await inbox.locator('summary').waitFor();
    await shot(c,version+'-07-unopened-after-reload');
    await inbox.locator('summary').click();
  } else {
    await c.tab('Athlete');
    await firstFrame(c).waitFor();
    await shot(c,version+'-07-unopened-after-reload');
  }
  const openBag = button(page,visual?'Open racket bag':'Reveal racket prize');
  await openBag.click();
  const compare = button(page,visual?'Compare rackets':'View your rackets');
  if (visual) {
    await compare.waitFor();
    assert.equal(await firstFrame(c).getAttribute('data-revealed'),'true');
    assert.equal(await page.evaluate(()=>document.activeElement?.tagName),'H4');
    await shot(c,version+'-08-opening',false,'allow');
    await firstFrame(c).locator('.sunny-reward-art').evaluate(node=>Promise.all(node.getAnimations().map(a=>a.finished)));
    await shot(c,version+'-08-revealed');
  }
  if (!visual) await firstFrame(c).waitFor({state:"detached"});
  const opened = await c.read();
  assert.equal(earnedFrames(opened).prizes[0].opened,true);
  assert.deepEqual(opened.athlete.economy,first.athlete.economy);
  if (visual) await compare.click();
  await page.getByTestId('v9a-equipment').waitFor();
  if (!visual) await page.getByText('Compare your rackets',{exact:false}).click();
  if (visual) await page.getByRole('table').getByText('Change',{exact:true}).waitFor();
  await shot(c,version+'-09-equipment',true);
  const item = earnedFrames(opened).prizes[0].item;
  const equip = visual ? button(page,'Equip racket') : page.getByTestId('v9a-racket-'+item).getByRole('button',{name:'Equip racket'});
  await equip.click();
  await page.waitForFunction(({key,item})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).clubFrame===item,{key:c.key,item});
  assert.equal((await c.read()).clubFrame,item);
  await resumeHome(c);
  assert.equal((await c.read()).clubFrame,item);
  await shot(c,version+'-10-progressed-home');
  if (challenger && version==='candidate') {
    await page.getByRole('button',{name:/My racket/}).click();
    await page.getByTestId('v9a-equipment').waitFor();
    assert.equal((await c.read()).clubFrame,item);
    await c.tab('Home');
  }
  await openPreparation(page);
  await page.getByTestId('v9a-review-batch').click();
  await page.getByTestId('delta-study').waitFor();
  await c.advance(10000);
  await page.getByTestId('delta-study').getByText(/20 sec/).waitFor();
  await button(page,'Pause').click();
  await button(page,'Resume').waitFor();
  await shot(c,version+'-11-preparation',true);
  await c.advance(60000);
  await button(page,'Resume').click();
  await button(page,'Pause').waitFor();
  await c.advance(24*3600000);
  await page.reload();
  await page.getByRole('navigation').waitFor();
  await openPreparation(page);
  await page.getByTestId('delta-start-study').waitFor();
  const reviewed = await c.read();
  assert.equal(reviewed.xp-opened.xp,36);
  assert.equal(reviewed.study,null);
  assert.deepEqual(reviewed.athlete.axes,opened.athlete.axes);
  await page.getByTestId('v9a-review-batch').click();
  await button(page,'Stop all reviews').click();
  await openPreparation(page);
  await page.getByTestId('delta-start-study').waitFor();
  assert.equal((await c.read()).queuedReviews,undefined);
  await c.tab('Court');
  await button(page,'Replay last win').click();
  await c.result();
  await page.getByTestId('v9a-already-earned').waitFor();
  assert.deepEqual(committed(await c.read()),committed(reviewed));
  await shot(c,version+'-12-historical',true);
  await c.back();
  await c.play();
  await button(page,'Leave set').click();
  await c.tab('Athlete');
  if (visual) {
    await page.getByTestId('v10a-equip-locked').waitFor();
    assert.equal(await button(page,'Equip racket').isDisabled(),true);
  }
  await shot(c,version+'-13-equip-restriction',true);
  assert.equal((await c.read()).clubFrame,item);
  await c.context.close();
  return {first:committed(first),reviewed:committed(reviewed),timings,item};
}

function fixtureFor(predicate) {
  let s = enableEarnedFrames(enableLoot(createDelta(time),'choice'),'bag');
  s = {...s,athlete:{...s.athlete,axes:{power:30,agility:30,control:30}}};
  for (let i=0;i<35;i++) {
    if (predicate(s)) return s;
    s = settleCareerAwards(s,playDeltaMatch(s,canPlayChampion(s),'balanced'));
  }
  throw new Error('Could not reach legal qualifying fixture');
}

async function fixtureTitle(version,cleared) {
  const state = fixtureFor(s=>s.cleared===cleared && s.localWins===2);
  const c = await open(version,{state});
  await c.tab('Court');
  await c.play('title');
  const after = await c.result();
  assert.equal(after.cleared,cleared+1);
  const prize = earnedFrames(after).prizes.at(-1);
  await c.page.getByTestId('v9a-frame-prize-'+prize.event).waitFor();
  await shot(c,version+'-fixture-title-'+after.cleared,true);
  if (isVisual(version)) {
    await button(c.page,'Open racket bag').click();
    const reward = c.page.getByTestId('v9a-frame-prize-'+prize.event);
    await reward.getByRole('heading').waitFor();
    await shot(c,version+'-fixture-title-'+after.cleared+'-opened',true);
    if (prize.duplicate) await reward.getByText(/full purse kept/).waitFor();
    else await c.page.getByTestId('v10a-purse').waitFor();
  }
  assert.deepEqual((await c.read()).athlete.economy,after.athlete.economy);
  if (cleared===1) {
    if (!isVisual(version)) await button(c.page,'Reveal racket prize').click();
    await button(c.page,isVisual(version)?'Compare rackets':'View your rackets').click();
    const kit = c.page.getByTestId('v9a-equipment');
    await kit.waitFor();
    if (!isVisual(version)) await kit.getByText('Compare your rackets',{exact:false}).click();
    const item = !isVisual(version) ? kit.getByTestId('v9a-racket-'+prize.item) : kit;
    await shot(c,version+'-fixture-carbon-comparison',true);
    await item.getByRole('button',{name:'Equip racket',exact:true}).click();
    await c.page.waitForFunction(({key,id})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).workshop.active===id,{key:c.key,id:prize.item});
    assert.deepEqual((await c.read()).athlete.economy,after.athlete.economy);
  }
  await c.context.close();
  return {state:committed(after),prize};
}

async function defeat(version) {
  const c = await open(version,{seed:1765100000051});
  await c.tab('Court');
  await c.play();
  const after = await c.result();
  assert.equal(after.last.match.finalScore.gamesPlayer,0);
  assert.equal(after.last.match.finalScore.gamesOpponent,4);
  await c.page.getByTestId('comeback-playbook').waitFor();
  await shot(c,version+'-loss',true);
  await c.page.getByTestId('post-match-next-step').click();
  const comeback = c.page.getByTestId('delta-comeback-prep');
  await comeback.waitFor();
  if (isVisual(version)) {
    const batch = comeback.getByTestId('v9a-review-batch');
    await batch.waitFor();
    await shot(c,version+'-comeback',true);
    await batch.click();
    await c.tab('Home');
    await c.page.getByTestId('v9a-queued-reviews').waitFor();
    assert.equal((await c.read()).queuedReviews,2);
  } else await shot(c,version+'-comeback',true);
  await c.context.close();
  return committed(after);
}

async function naturalTitle(version) {
  const c = await open(version,{bag:false});
  const matches = [];
  let spend = 0;
  for (let i=0;i<25;i++) {
    await c.tab('Athlete');
    const apply = c.page.getByTestId('v8a-apply');
    if (await apply.isEnabled()) {
      const {xp} = await c.read();
      await apply.click();
      await c.page.waitForFunction(({key,xp})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).xp<xp,{key:c.key,xp});
      spend++;
    }
    await c.tab('Court');
    const title = await c.page.getByTestId('delta-champion').isVisible();
    await c.play(title?'title':'club');
    const next = await c.result();
    matches.push(committed(next));
    if (next.cleared===1) {
      await shot(c,version+'-natural-title',true);
      await c.page.getByTestId('post-match-next-step').click();
      await c.page.getByTestId('delta-story').getByText(/missing partner/i).waitFor();
      await shot(c,version+'-natural-chapter',true);
      await c.context.close();
      return {matches,spend};
    }
    await c.back();
  }
  throw new Error('Did not reach the first title on the natural policy');
}

async function baselineEnlarged() {
  const c = await open('base',{ru:true,scale:150,bag:false});
  await c.tab('Корт');
  await c.play();
  await shot(c,'baseline-ru-393-150-match');
  await c.result();
  await shot(c,'baseline-ru-393-150-result');
  await c.context.close();
}

async function responsive(width,height,ru,scale) {
  const c = await open('candidate',{width,height,ru,scale,bag:false});
  const {page} = c;
  const head = button(page,ru?'На корт':'Head to court');
  await head.waitFor();
  await head.focus();
  await page.keyboard.press('Enter');
  const start = page.getByTestId('delta-play');
  await start.waitFor();
  if (challenger) {
    const dock = await metrics(page.getByRole('navigation'));
    const cta = await metrics(start);
    assert.ok(cta.y + cta.height <= dock.y, 'Navigation obscures the court action');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
  }
  await page.evaluate(()=>document.fonts.ready);
  const court = await metrics(start);
  const name = [ru?'ru':'en',width,scale].join('-');
  await shot(c,'responsive-'+name+'-court');
  assert.ok(court.y>=0 && court.y+court.height<=height,`Court action outside the first viewport at ${width}/${scale}: ${JSON.stringify(court)}`);
  await start.focus();
  await page.keyboard.press('Enter');
  await page.getByTestId('practice-match').waitFor();
  const noOverflow = async() => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
  await noOverflow();
  assert.ok(await page.locator('.sunny-score-names').count() >= 2);
  assert.ok(await page.locator('.sunny-score-names').evaluateAll(names=>names.every(n=>n.scrollWidth<=n.clientWidth+1 && getComputedStyle(n).overflowY==='visible' && getComputedStyle(n).textOverflow!=='ellipsis')));
  await shot(c,'responsive-'+name+'-match');
  const result = await c.result();
  assert.equal(earnedFrames(result).prizes[0].opened,true);
  const receipt = await metrics(page.getByTestId('v10a-purse'));
  const compare = await metrics(button(page,ru?'Сравнить ракетки':'Compare rackets'));
  if (width>=393) assert.ok(compare.y+compare.height<=height, 'Reward action below fold at '+width+'/'+scale);
  await noOverflow();
  await shot(c,'responsive-'+name+'-result');
  await button(page,ru?'Сравнить ракетки':'Compare rackets').click();
  await noOverflow();
  await shot(c,'responsive-'+name+'-kit',true);
  report.responsive.push({width,height,ru,scale,courtCta:court,receipt,compare});
  await c.context.close();
  return committed(result);
}

try {
  const before = await fresh('base');
  const after = await fresh('candidate');
  assert.deepEqual(after.first,before.first);
  assert.deepEqual(after.reviewed,before.reviewed);
  report.comparisons.fresh = {before:before.timings,after:after.timings, score:after.first.trace.finalScore,
    cash:after.first.cash, purse:after.first.purse, prize:after.item, reviewXp:after.reviewed.xp-after.first.xp};
  const baselineLoss = await defeat('base');
  const candidateLoss = await defeat('candidate');
  assert.deepEqual(candidateLoss,baselineLoss);
  report.comparisons.defeat = {score:candidateLoss.trace.finalScore,purse:candidateLoss.purse,xp:candidateLoss.xp};
  const baseCareer = await naturalTitle('base');
  const candidateCareer = await naturalTitle('candidate');
  assert.deepEqual(candidateCareer,baseCareer);
  report.comparisons.naturalTitle = {sets:candidateCareer.matches.length,upgrades:candidateCareer.spend,
    cash:candidateCareer.matches.at(-1).cash,xp:candidateCareer.matches.at(-1).xp};
  for (const cleared of [0,1,3]) {
    const a = await fixtureTitle('base',cleared);
    const b = await fixtureTitle('candidate',cleared);
    assert.deepEqual(b,a);
    report.comparisons['title-'+(cleared+1)] = {prize:b.prize,purse:b.state.purse, cash:b.state.cash,score:b.state.trace.finalScore};
  }
  await baselineEnlarged();
  let direct;
  for (const [width,height,ru,scale] of [[320,852,false,100],[320,852,true,150],[393,852,false,100],[393,852,true,150],[430,932,true,100],[430,932,false,150],[1440,960,false,150]]) {
    direct = await responsive(width,height,ru,scale);
  }
  const {opened:bagOpened,...bag} = after.first.prizes[0];
  const {opened:directOpened,...directPrize} = direct.prizes[0];
  assert.equal(bagOpened,false);
  assert.equal(directOpened,true);
  assert.deepEqual(bag,directPrize);
  assert.deepEqual(after.first.ledger,direct.ledger);
  assert.deepEqual(after.first.trace,direct.trace);
  assert.deepEqual(report.errors,[]);
  report.status = 'PASS';
} catch (error) {
  report.status = 'FAIL';
  report.errors.push(String(error.stack ?? error));
  throw error;
} finally {
  await writeFile(output+'/report.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
