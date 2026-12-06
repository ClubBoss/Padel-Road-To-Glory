import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {careerVariant} from '../src/experimental/v8c/variant.ts';

const {chromium} = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'))('playwright');
const browser = await chromium.launch({headless:true,executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const live = process.env.SMOKE_URL ?? 'http://127.0.0.1:3000';
const baseline = process.env.V9A_BASELINE_URL ?? 'http://127.0.0.1:4190';
const output = process.env.V9A_OUTPUT ?? 'artifacts/masterclass-v9a';
const realMinutes = Number(process.env.V9A_REAL_MINUTES ?? 0);
const time = 1765100000000;
const variants = [
  ['V8D',baseline,'v8d=1'],
  ['single-existing',live,'v9a=1'],
  ['batch-existing',live,'v9a=1&prep=auto'],
  ['single-earned',live,'v9a=1&gear=earned'],
  ['batch-earned',live,'v9a=1&prep=auto&gear=earned'],
  ['batch-earned-bag',live,'v9a=1&prep=auto&gear=earned&reveal=bag'],
  ['single-cash',live,'v9a=1&reward=cash'],
];
const report = {status:'RUNNING',fixedClock:!realMinutes,routes:[],screenshots:[],errors:[]};
await mkdir(output,{recursive:true});
const button = (page,name) => page.getByRole('button',{name,exact:true});
const shot = async (page,file) => {
  await page.screenshot({path:output+'/'+file+'.png',animations:'disabled'});
  report.screenshots.push(file+'.png');
};
async function open([label,url,query],width=393,ru=false) {
  const context = await browser.newContext({reducedMotion:'reduce', viewport:{width,height:width===430?932:852}});
  const page = await context.newPage();
  page.on('pageerror',error=>report.errors.push(label+': '+error.message));
  let now = time;
  const advance = async ms => {
    now += ms;
    await page.clock.setFixedTime(new Date(now));
  };
  if (!realMinutes) await advance(0);
  const q = '?'+query+(ru?'&lang=ru':'');
  const key = careerVariant(q).key;
  await page.goto(url+'/delta'+q);
  const tab = name => page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  const read = () => page.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload),key);
  const waitSave = condition => page.waitForFunction(condition,key);
  const play = async (champion=false) => {
    await page.getByTestId(champion?'delta-champion':'delta-play').click();
    await button(page,ru?'Показать итог':'See result').click();
    await page.getByTestId('delta-receipt').waitFor();
    return read();
  };
  const back = () => button(page,ru?'На корт':'Back to Court').click();
  return {label,page,context,advance,key,tab,read,waitSave,play,back};
}

async function runComparison(variant) {
  const c = await open(variant);
  const {page,label} = c;
  const config = careerVariant('?'+variant[2]);
  const control = label === 'V8D';
  await page.getByTestId('delta-story').waitFor();
  await shot(page,label+'-fresh-home');
  if (!control) {
    assert.equal(await page.getByRole('button',{name:'Head to court',exact:true}).count(),1);
    assert.equal(await page.getByTestId('v9a-equipment').count(),0);
  }
  await c.tab('Court');
  await page.getByTestId('delta-play').click();
  await page.getByTestId('practice-match').waitFor();
  if (!control) {
    await page.reload();
    await page.getByTestId('v9a-resume-opening').waitFor();
    await shot(page,label+'-restart-notice');
    assert.equal((await c.read()).matchSeq,0);
  }
  await button(page,'See result').click();
  await page.getByTestId('delta-receipt').waitFor();
  const first = await c.read();
  assert.equal(first.wins,1);
  await shot(page,label+'-first-result');
  if (!control) {
    await button(page,'Replay same set').click();
    await button(page,'See result').click();
    await page.getByTestId('v9a-already-earned').waitFor();
    assert.deepEqual((await c.read()).athlete.economy,first.athlete.economy);
  }
  await page.getByTestId('post-match-next-step').click();
  await page.getByTestId('delta-story').getByText('Someone noticed',{exact:true}).waitFor();
  await shot(page,label+'-chapter-two');
  if (!control) {
    const cta = await button(page,'Head to court').boundingBox();
    assert.ok(cta && cta.y > 0 && cta.y+cta.height <= 852);
    const scene = await page.getByTestId('masterclass-location-athlete').boundingBox();
    assert.ok(scene && scene.y + scene.height <= 852);
  }

  let prepStarts = 0;
  if (config.preparation) {
    await page.getByTestId('v9a-review-batch').click();
    prepStarts++;
    await page.getByTestId('v9a-queued-reviews').waitFor();
    await shot(page,label+'-batch-queued');
    await c.advance(10000);
    await page.getByTestId('delta-study').getByText(/20 sec/).waitFor();
    await button(page,'Pause').click();
    await c.waitSave(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).study?.paused === true);
    await c.advance(5000);
    await button(page,'Resume').click();
    await c.waitSave(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).study?.paused === false);
    await c.advance(80000);
    await page.reload();
    await page.getByTestId('delta-start-study').waitFor();
    assert.equal((await c.read()).study,null);
  } else {
    assert.equal(await page.getByTestId('v9a-review-batch').count(),0);
    for (let i=0;i<3;i++) {
      await page.getByTestId('delta-start-study').click();
      prepStarts++;
      await page.getByTestId('delta-study').waitFor();
      await c.advance(30000);
      await page.getByTestId('delta-start-study').waitFor();
    }
  }
  const reviewed = await c.read();
  assert.equal(reviewed.xp-first.xp,36);
  assert.deepEqual(reviewed.athlete.axes,first.athlete.axes);
  assert.equal(reviewed.matchSeq,first.matchSeq);
  await c.tab('Court');
  await button(page,'Replay last win').click();
  await button(page,'See result').click();
  await page.getByTestId('delta-receipt').waitFor();
  if (!control) await page.getByTestId('v9a-already-earned').waitFor();
  const replayed = await c.read();
  assert.deepEqual(replayed.athlete.economy,reviewed.athlete.economy);
  assert.equal(replayed.matchSeq,reviewed.matchSeq);
  assert.deepEqual(replayed.v9aGear,reviewed.v9aGear);
  let item;
  if (config.earned) {
    const prize = first.v9aGear.prizes[0];
    item = prize.item;
    assert.equal(prize.opened,config.reveal === 'direct');
    const receipt = page.getByTestId('v9a-frame-prize-first-win');
    if (config.reveal === 'bag') {
      await shot(page,label+'-unopened-after-reload');
      await button(page,'Reveal racket prize').click();
      await receipt.getByText(/Added to your kit/).waitFor();
      assert.deepEqual((await c.read()).athlete.economy,reviewed.athlete.economy);
    }
    await button(page,'View your rackets').click();
    await page.getByTestId('v9a-equipment').waitFor();
    await page.getByText('Compare your rackets',{exact:false}).click();
    await page.getByTestId('v9a-racket-'+item).getByRole('button',{name:'Equip racket'}).click();
    await page.waitForFunction(({k,item})=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).clubFrame===item,{k:c.key,item});
    await shot(page,label+'-equipped-kit');
    await page.reload();
    await page.getByRole('navigation').waitFor();
    assert.equal((await c.read()).clubFrame,item);
    await shot(page,label+'-equipped-home');
  } else {
    await c.back();
  }
  for (const other of variants.filter(other=>other[0] !== label)) {
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),careerVariant('?'+other[2]).key),null);
  }
  let state = await c.read();
  for (let set=0; set<35 && !state.cleared;set++) {
    await c.tab('Athlete');
    const upgrade = page.getByTestId('v8a-apply');
    if (await upgrade.isEnabled()) {
      const before = await c.read();
      await upgrade.click();
      await page.waitForFunction(({k,xp})=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).xp<xp,{k:c.key,xp:before.xp});
    }
    await c.tab('Court');
    state = await c.play(state.localWins>=2);
    if (state.cleared) {
      await shot(page,label+'-first-title');
      await page.getByTestId('post-match-next-step').click();
      await page.getByTestId('delta-story').getByText('The missing partner',{exact:true}).waitFor();
      await shot(page,label+'-chapter-three');
    } else await c.back();
  }
  assert.equal(state.cleared,1);
  report.routes.push({label,firstTrace:first.last.match,firstCash:first.athlete.economy.cashCents,
    firstXp:first.xp,firstItem:item,reviewXp:reviewed.xp-first.xp,prepStarts,setsToTitle:state.matchSeq, titleCash:state.athlete.economy.cashCents});
  await c.context.close();
}

async function realJourney(variant) {
  const c = await open(variant);
  const start = Date.now();
  let current;
  let reviewStarts = 0;
  const checkpoints = [];
  const config = careerVariant('?'+variant[2]);
  for (const minute of [5,15,30,60].filter(n=>n<=realMinutes)) {
    while (Date.now() - start < minute*60000) {
      await c.tab('Home');
      if (await c.page.getByTestId('delta-start-study').isVisible()) {
        await c.page.getByTestId(config.preparation?'v9a-review-batch':'delta-start-study').click();
        reviewStarts++;
      }
      await c.tab('Athlete');
      const upgrade = c.page.getByTestId('v8a-apply');
      if (await upgrade.isEnabled()) await upgrade.click();
      await c.tab('Court');
      current = await c.play(Boolean(current && current.localWins>=2));
      await c.back();
      await new Promise(resolve=>setTimeout(resolve,Math.min(12000,Math.max(0,minute*60000-(Date.now()-start)))));
    }
    current = await c.read();
    checkpoints.push({minute,elapsedSeconds:Math.round((Date.now()-start)/1000),sets:current.matchSeq,wins:current.wins,
      titles:current.cleared,xp:current.xp,cash:current.athlete.economy.cashCents,reviewStarts,frames:current.v9aGear?.prizes.length ?? 0});
    await shot(c.page,c.label+'-wall-'+minute);
  }
  await c.context.close();
  return {label:c.label,checkpoints};
}

try {
  if (realMinutes) {
    report.routes = await Promise.all(variants.slice(1,5).map(realJourney));
  } else {
    for (const variant of variants) await runComparison(variant);
    for (const route of report.routes.slice(1)) assert.deepEqual(route.firstTrace,report.routes[0].firstTrace);
    assert.equal(report.routes[4].firstItem,report.routes[5].firstItem);
    assert.equal(report.routes[4].firstCash,report.routes[5].firstCash);
    assert.equal(report.routes[6].firstCash-report.routes[4].firstCash,1000);
    report.routes = report.routes.map(({firstTrace,...route})=>({...route,firstScore:firstTrace.finalScore}));
    for (const width of [320,393,430]) {
      const c = await open(variants[5],width,true);
      await c.page.getByRole('navigation').waitFor();
      await c.page.evaluate(()=>document.documentElement.style.fontSize='125%');
      await c.tab('Корт');
      await c.play();
      assert.ok(await c.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const cta = await c.page.getByTestId('post-match-next-step').boundingBox();
      assert.ok(cta && cta.y>=0 && cta.y+cta.height<= (width===430?932:852));
      await shot(c.page,'ru-reward-'+width);
      await c.context.close();
    }
  }
  assert.deepEqual(report.errors,[]);
  report.status='PASS';
} catch (error) {
  report.status='FAIL';
  report.error=error.stack ?? String(error);
  throw error;
} finally {
  await writeFile(output+'/browser'+(realMinutes?'-wall':'')+'.json',JSON.stringify(report,null,2));
  await browser.close();
}
