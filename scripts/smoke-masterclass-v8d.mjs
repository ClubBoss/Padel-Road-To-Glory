import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createDelta, canPlayChampion, playDeltaMatch, prepareDeltaMatch, improveDeltaEdition, equipDeltaEdition, chooseDeltaPerk, DELTA_PERKS} from '../src/experimental/w19/deltaEngine.ts';
import {serializeDelta} from '../src/experimental/w19/deltaStorage.ts';
import {applyEarnedPrize, enableLoot} from '../src/experimental/v8b/earnedLoot.ts';
import {careerVariant} from '../src/experimental/v8c/variant.ts';

const { chromium } = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'))('playwright');
const browser = await chromium.launch({headless:true, executablePath:process.env.PADEL_CHROMIUM, args:['--enable-unsafe-swiftshader']});
const out = process.env.V8D_OUTPUT ?? 'artifacts/masterclass-v8d';
const base = process.env.V8D_BASELINE_URL ?? 'http://127.0.0.1:4174';
const live = process.env.SMOKE_URL ?? 'http://127.0.0.1:3000';
const time = 1765100000000;
const key = careerVariant('?v8d=1').key;
const report = {checks:[], screenshots:[], pageErrors:[]};
await mkdir(out, {recursive:true});

async function open(url, width, { fixture, query = url === base ? 'v8c=1' : 'v8d=1', ru = false } = {}) {
  const height = width === 430 ? 932 : width < 393 ? 668 : 852;
  const context = await browser.newContext({viewport:{width,height}, reducedMotion:'reduce'});
  const page = await context.newPage();
  const saveKey = careerVariant('?' + query).key;
  page.on('pageerror', e => report.pageErrors.push(e.message));
  await page.clock.setFixedTime(new Date(fixture?.clockMs ?? time));
  if (fixture) {
    await page.addInitScript(({raw,saveKey}) => {
      if (!localStorage.getItem(saveKey)) localStorage.setItem(saveKey, raw);
    }, {raw:serializeDelta(fixture),saveKey});
  }
  await page.goto(url + '/delta?' + query + (ru ? '&lang=ru' : ''));
  const read = () => page.evaluate(k => {
    const raw = localStorage.getItem(k);
    return raw && JSON.parse(JSON.parse(raw).payload);
  }, saveKey);
  const tab = name => page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  const match = page.getByTestId('practice-match');
  const result = page.getByRole('button',{name:'See result',exact:true});
  const start = async (champion = false) => {
    await page.getByTestId(champion ? 'delta-champion' : 'delta-play').click();
    await result.waitFor();
  };
  const finish = async () => {
    await result.click();
    await page.getByTestId('delta-receipt').waitFor();
    return read();
  };
  const back = () => page.getByRole('button',{name:'Back to Court',exact:true}).click();
  return {context,page,read,tab,match,result,start,finish,back,saveKey,height};
}

async function shot(page,name,fullPage=false) {
  await page.screenshot({path:out+'/'+name+'.png',fullPage,animations:'disabled'});
  report.screenshots.push(name+'.png');
}
async function fit(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}
async function checkFold(c) {
  const cta = await c.page.getByTestId('post-match-next-step').boundingBox();
  assert.ok(cta && cta.y >= 0 && cta.y + cta.height <= c.height, JSON.stringify(cta));
  return Math.round(cta.y + cta.height);
}
const button = (page,name) => page.getByRole('button',{name,exact:true});

async function freshJourney(url,width,candidate) {
  const c = await open(url,width);
  const {page} = c;
  const side = candidate ? 'Leave set' : 'Formation';
  await c.tab('Workshop');
  await shot(page,(candidate?'after':'before')+'-fresh-workshop-'+width,true);
  if (candidate) {
    await page.getByTestId('delta-upgrade-1').click();
    await page.getByTestId('purchase-confirmation-original').getByText(/Tuning installed/).waitFor();
    await shot(page,'after-workshop-confirmation-'+width);
  } else await page.getByTestId('delta-upgrade-1').click();
  await c.tab('Court');
  await c.start();
  const draft = await c.read();
  await button(page,'Formation').click();
  if (candidate) {
    assert.equal(await c.match.count(),1);
    await page.getByRole('region',{name:'Pair formation'}).waitFor();
    assert.deepEqual((await c.read()).draft,draft.draft);
    await shot(page,'after-formation-'+width);
    await button(page,'Formation').click();
    assert.ok(await page.getByText(/^Points played 0/).isVisible());
    await button(page,side).click();
  }
  await shot(page,(candidate?'after':'before')+'-left-set-'+width);
  if (candidate) assert.equal(await page.getByTestId('delta-resume-match').innerText(),'Return to set opening');
  await page.reload();
  await c.result.waitFor();
  if (candidate) {
    // Hold the settlement request after the tactic lock so the transitional presentation is observable.
    await page.evaluate(() => {
      const request = navigator.locks.request.bind(navigator.locks);
      let held = false;
      navigator.locks.request = (key, callback) => {
        const data = localStorage.getItem(key);
        if (!held && data && JSON.parse(JSON.parse(data).payload).draft?.selected) {
          held = true;
          return request(key, async lock => {
            await new Promise(resolve => { window.releaseSettlement = resolve; });
            return callback(lock);
          });
        }
        return request(key, callback);
      };
    });
    await c.result.click();
    await page.getByTestId('match-reward-pending').getByText('Saving set result…').waitFor();
    const pending = await c.read();
    assert.equal(pending.matchSeq,draft.matchSeq);
    assert.equal(pending.athlete.economy.cashCents,draft.athlete.economy.cashCents);
    await shot(page,'after-pending-'+width);
    await page.waitForFunction(() => Boolean(window.releaseSettlement));
    await page.evaluate(() => window.releaseSettlement());
    await page.getByTestId('delta-receipt').waitFor();
  } else {
    await c.finish();
  }
  const settled = await c.read();
  assert.equal(settled.matchSeq, draft.matchSeq + 1);
  assert.equal(settled.athlete.economy.cashCents - draft.athlete.economy.cashCents, settled.last.cashCents);
  await shot(page,(candidate?'after':'before')+'-fresh-result-'+width);
  if (candidate) {
    report.checks.push({route:'fresh', width, score:settled.last.match.finalScore, ctaBottom:await checkFold(c)});
    await button(page,'Key points').click();
    await c.result.click();
    await page.getByTestId('delta-receipt').waitFor();
    assert.deepEqual(await c.read(),settled);
    if (settled.last.match.winner === 'opponent_pair') {
      await page.getByTestId('post-match-next-step').click();
      await page.getByTestId('delta-comeback-prep').waitFor();
      assert.equal(await page.getByTestId('delta-comeback-drill').count(),0);
      await page.getByTestId('delta-comeback-review').click();
      await button(page,'Open film review at home').click();
      await page.getByTestId('delta-study').waitFor();
      await c.tab('Athlete');
      await page.getByTestId('v8a-apply').click();
      await page.getByTestId('purchase-confirmation-guided').getByText(/→/).waitFor();
      await page.getByText('Manual attributes and free respec',{exact:true}).click();
      await button(page,'Reset attributes and reclaim XP').click();
      assert.deepEqual((await c.read()).athlete.axes,settled.athlete.axes);
    }
  }
  await c.context.close();
}

const play = (state, champ) => applyEarnedPrize(state,playDeltaMatch(state,champ,'balanced'));
function fastCareer(frontier) {
  let s = enableLoot(createDelta(time),'choice');
  s = {...s,athlete:{...s.athlete,axes:{power:30,agility:30,control:30}}};
  for (let i=0;i<80 && (s.cleared<frontier || !canPlayChampion(s));i++) s=play(s,canPlayChampion(s));
  assert.equal(s.cleared,frontier);
  assert.ok(canPlayChampion(s));
  return s;
}

async function matchedTitle(width) {
  const fixture = fastCareer(0);
  let comparison;
  for (const [label, url] of [['before',base],['after',live]]) {
    const c = await open(url,width,{fixture});
    await c.tab('Court'); await c.start(true); const after = await c.finish();
    assert.equal(after.cleared,1);
    assert.equal(after.last.cashCents,after.athlete.economy.cashCents-fixture.athlete.economy.cashCents);
    if (!comparison) comparison = after.last.match;
    else assert.deepEqual(after.last.match,comparison);
    await shot(c.page,label+'-club-title-'+width);
    if (label === 'after') {
      await c.page.getByRole('heading',{name:'Club champions!'}).waitFor();
      report.checks.push({route:'first-title fixture',width,score:after.last.match.finalScore,ctaBottom:await checkFold(c)});
    }
    await c.page.getByTestId('post-match-next-step').click();
    if (label === 'after') {
      await c.page.getByRole('heading',{name:'The missing partner'}).waitFor();
      await c.page.getByText('Career journal',{exact:true}).click();
      await c.page.getByText('1. The borrowed racket',{exact:true}).waitFor();
    }
    await shot(c.page,label+'-club-chapter-'+width,true);
    await c.tab('Athlete');
    if (label === 'after') {
      for (const name of ['Technique mastery','Pair and court side','Court drills']) {
        const summary = c.page.getByText(name,{exact:true});
        assert.equal(await summary.evaluate(e=>e.parentElement.open),false);
      }
    }
    await shot(c.page,label+'-post-title-athlete-'+width,true);
    await c.context.close();
  }
}

async function naturalTitle() {
  const c = await open(live,393);
  await c.page.getByTestId('delta-story-read').click();
  let won = false;
  let latest;
  for (let i=0;i<45;i++) {
    await c.tab('Court');
    await c.start(Boolean(latest && canPlayChampion(latest)));
    latest = await c.finish();
    if (!won && latest.wins) {
      won = true;
      await c.page.getByTestId('post-match-next-step').click();
      await c.page.getByRole('heading',{name:'Someone noticed'}).waitFor();
      await shot(c.page,'natural-first-win-chapter');
      await c.page.getByTestId('delta-story-read').click();
    } else if (latest.cleared) break;
    else await c.back();
    await c.tab('Athlete');
    const improve = c.page.getByTestId('v8a-apply');
    for (let j=0;j<2 && await improve.isEnabled();j++) {
      const before = await c.read();
      await improve.click();
      await c.page.waitForFunction(({key, xp}) => JSON.parse(JSON.parse(localStorage.getItem(key)).payload).xp < xp,{key,xp:before.xp});
    }
  }
  assert.ok(latest.cleared >= 1);
  report.checks.push({route:'natural fresh to title', sets:latest.matchSeq, score:latest.last.match.finalScore, ctaBottom:await checkFold(c)});
  await shot(c.page,'natural-club-title');
  await c.context.close();
}

async function decisiveAndClose() {
  for (const expected of ['close','decisive']) {
    let draft;
    for (let i=0;i<250;i++) {
      let s = enableLoot(createDelta(time + i*6000),'choice');
      if (expected === 'decisive') s = {...s, athlete:{...s.athlete,axes:{power:1,agility:1,control:1}}};
      const candidate = prepareDeltaMatch(s,false,'balanced');
      const m = candidate.draft.choices.balanced;
      const margin = m.finalScore.gamesOpponent - m.finalScore.gamesPlayer;
      if (m.winner === 'opponent_pair' && (expected === 'close' ? margin === 1 && m.finalScore.gamesPlayer >= 3 : margin >=3)) {
        draft = candidate;
        break;
      }
    }
    assert.ok(draft,expected);
    for (const [label,url] of [['before',base],['after',live]]) {
      const c = await open(url,393,{fixture:draft});
      const state = await c.finish();
      if (label==='after') {
        await c.page.getByRole('heading',{name:expected==='close'?'A close set':'A decisive loss'}).waitFor();
        const advice = await c.page.getByTestId('comeback-playbook').innerText();
        assert.match(advice,/already suits this rival style/);
        assert.doesNotMatch(advice,/freshness|partner|switch/i);
        report.checks.push({route:expected+' defeat fixture',score:state.last.match.finalScore,ctaBottom:await checkFold(c)});
      }
      await shot(c.page,label+'-'+expected+'-loss',true);
      if (label === 'after') {
        await c.page.getByTestId('post-match-next-step').click();
        const prep = c.page.getByTestId('delta-comeback-prep');
        await prep.waitFor();
        assert.equal(await c.page.getByTestId('delta-comeback-drill').count(),0);
        const focus = (await prep.getByText(/^Suggested focus/).innerText()).split(': ')[1].toLowerCase();
        assert.equal(await c.page.getByTestId('v8a-focus-'+focus).getAttribute('aria-pressed'),'true');
        const chosen = focus === 'power' ? 'agility' : 'power';
        await c.page.getByTestId('v8a-focus-'+chosen).click();
        await c.page.getByText(/Your chosen development focus is/).waitFor();
        assert.equal((await c.read()).xp,state.xp);
        await c.page.getByTestId('delta-comeback-review').click();
        await button(c.page,'Open film review at home').click();
        assert.ok(await c.page.getByTestId('delta-study').isVisible());
        await shot(c.page,'after-'+expected+'-focused-preparation');
      }
      await c.context.close();
    }
  }
}

async function equippedAndReload() {
  let fixture = fastCareer(2);
  fixture = {...fixture, athlete:{...fixture.athlete,axes:{power:8,agility:7,control:9}}, xp:2000};
  fixture = chooseDeltaPerk(fixture,'control');
  const control = DELTA_PERKS.control;
  fixture = {...fixture, athlete:{...fixture.athlete, perkMastery:{...fixture.athlete.perkMastery,[control]:{level:3,xp:2}}}};
  fixture = equipDeltaEdition(improveDeltaEdition(fixture,'placement'),'placement');
  assert.equal(fixture.workshop.active,'placement');
  for (const [label,url] of [['before',base],['after',live]]) {
    const c = await open(url,430,{fixture});
    await c.page.getByRole('navigation').waitFor();
    await shot(c.page,label+'-equipped-home-430',true);
    if (label==='before') { await c.context.close(); continue; }
    await c.page.getByTestId('delta-improve-home').click();
    await c.page.getByTestId('purchase-confirmation-home').getByText(/XP per future review/).waitFor();
    await shot(c.page,'after-home-confirmation',true);
    await c.tab('Athlete');
    await c.page.getByTestId('v8a-focus-power').click();
    await c.page.getByTestId('v8a-apply').click();
    await c.page.getByTestId('purchase-confirmation-guided').getByText(/Power 8 → 9/).waitFor();
    await shot(c.page,'after-guided-confirmation',true);
    await c.page.getByText('Manual attributes and free respec',{exact:true}).click();
    await button(c.page,'Reset attributes and reclaim XP').click();
    await c.page.waitForFunction(key => JSON.parse(JSON.parse(localStorage.getItem(key)).payload).athlete.axes.power < 8,key);
    const state = await c.read();
    assert.deepEqual(state.athlete.perkMastery[control],fixture.athlete.perkMastery[control]);
    await c.page.reload();
    assert.deepEqual((await c.read()).athlete.perkMastery[control],state.athlete.perkMastery[control]);
    await c.tab('Athlete');
    assert.equal(await c.page.getByTestId('v8a-focus-power').getAttribute('aria-pressed'),'true');
    await c.tab('Workshop');
    const overhead = c.page.getByText('Overhead Carbon',{exact:true}).locator('..');
    await overhead.getByRole('button',{name:/Buy frame/}).click();
    await c.page.getByTestId('purchase-confirmation-overhead').getByText(/Added to your kit/).waitFor();
    await shot(c.page,'after-frame-confirmation',true);
    report.checks.push({route:'equipped Home, local purchases, free respec, retained mastery and reload fixture'});
    await c.context.close();
  }
}

async function savedChangeoverAndModes() {
  for (const mode of ['cash','direct','bag','choice']) {
    const query = 'v8d=1' + (mode === 'choice' ? '' : '&reward='+mode);
    const s = createDelta(time);
    const c = await open(live,393,{query,fixture:mode==='cash'?s:enableLoot(s,mode)});
    await c.tab('Court'); await c.start();
    // Set a saved changeover without permitting the automatic next rally to run.
    const before = await c.read();
    const lock = {...before,draft:{...before.draft,selected:'net_pressure'}};
    await c.page.evaluate(({saveKey,raw})=>localStorage.setItem(saveKey,raw),{saveKey:c.saveKey,raw:serializeDelta(lock)});
    await c.page.reload();
    await c.page.getByText(/^Points played [1-9]/).waitFor();
    assert.equal((await c.read()).matchSeq,0);
    await button(c.page,'Leave set').click();
    assert.equal(await c.page.getByTestId('delta-resume-match').innerText(),'Continue from changeover');
    await c.page.getByTestId('delta-resume-match').click();
    await c.page.getByText(/^Points played [1-9]/).waitFor();
    const settled = await c.finish();
    assert.equal(settled.last.match.tacticalShift,'net_pressure');
    for (const other of ['cash','direct','bag','choice'].filter(o=>o!==mode)) {
      const otherKey = careerVariant('?v8d=1&reward='+other).key;
      assert.equal(await c.page.evaluate(k=>localStorage.getItem(k),otherKey),null);
    }
    const controlKey = careerVariant('?v8c=1&reward='+mode).key;
    assert.equal(await c.page.evaluate(k=>localStorage.getItem(k),controlKey),null);
    await c.back();
    await c.page.reload();
    assert.equal((await c.read()).matchSeq,1);
    await c.context.close();
  }
  report.checks.push({route:'saved changeover, reload and four isolated reward modes'});
}

try {
  for (const width of [393,430]) {
    await freshJourney(base,width,false);
    await freshJourney(live,width,true);
    await matchedTitle(width);
  }
  await decisiveAndClose();
  await naturalTitle();
  await equippedAndReload();
  await savedChangeoverAndModes();
  for (const width of [320,350,375,393,430,1440]) {
    const c = await open(live,width,{fixture:fastCareer(2),ru:true});
    await c.page.getByRole('navigation').waitFor();
    await c.page.evaluate(()=>document.documentElement.style.fontSize='125%');
    for (const [tab,name] of [['Дом','home'],['Мастерская','workshop'],['Спортсмен','athlete']]) {
      await c.tab(tab); await fit(c.page); await shot(c.page,'after-ru-'+name+'-'+width,true);
    }
    if (width === 393 || width === 430) {
      await c.tab('Корт');
      await c.page.getByTestId('delta-play').click();
      await button(c.page,'Показать итог').click();
      await c.page.getByTestId('delta-receipt').waitFor();
      await fit(c.page);
      await checkFold(c);
      await shot(c.page,'after-ru-result-'+width);
    }
    await c.context.close();
  }
  assert.deepEqual(report.pageErrors,[]);
  report.status = 'PASS';
} catch (error) {
  report.status = 'FAIL';
  report.error = error.stack ?? String(error);
  throw error;
} finally {
  await writeFile(out+'/report.json',JSON.stringify(report,null,2));
  await browser.close();
}
