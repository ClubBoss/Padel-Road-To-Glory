import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { careerVariant, PR40_KEY } from '../src/experimental/v8c/variant';
import { canPlayChampion, createDelta, improveDeltaAxis, lockDeltaTactic, playDeltaMatch,
  prepareDeltaMatch } from '../src/experimental/w19/deltaEngine';
import { serializeDelta } from '../src/experimental/w19/deltaStorage';
import { buyBasicFrame, initializeEquipment, openEquipmentCase, tradeFrame } from '../src/experimental/v10b/rewards';
import { CASE_POINT_PRICE } from '../src/experimental/v10b/catalog';

const { chromium } = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'))('playwright');
const isolatedBrowser = process.env.V10B_SINGLE_PROCESS === '1';
const args = isolatedBrowser ? ['--single-process','--disable-gpu'] : ['--enable-unsafe-swiftshader'];
const launch = () => chromium.launch({ executablePath:process.env.PADEL_CHROMIUM, args });
const browser = await launch();
const browsers = [browser];
const out = process.env.V10B_OUTPUT ?? 'artifacts/v10b';
const baseline = process.env.V10B_BASELINE_URL ?? 'http://127.0.0.1:4290';
const candidate = process.env.SMOKE_URL ?? 'http://127.0.0.1:4291';
const controlQuery = 'v10a2=1&homeproof=1&gear=earned&prep=auto&reveal=bag';
const testQuery = 'v10b=1';
const screenshots = [];
const errors = [];
const checks = [];
const seed = 1796600000000;
await mkdir(out,{recursive:true});

function seedFor(winner) {
  for (let i = 0; i < 150; i++) {
    const candidateSeed = seed + i;
    if (prepareDeltaMatch(createDelta(candidateSeed),false,'balanced').draft?.choices.balanced.winner === winner) return candidateSeed;
  }
  throw new Error('No recorded sample set');
}

const button = (page, name) => page.getByRole('button',{name,exact:typeof name === 'string'});
const snapshot = async (page, name) => {
  await page.screenshot({path:out+'/'+name+'.png',animations:'disabled'});
  screenshots.push(name+'.png');
};
const record = (p) => {
  p.on('pageerror',error=>errors.push(error.message));
  p.on('console',message=>{ if (message.type() === 'error') errors.push(message.text()); });
  p.setDefaultTimeout(12_000);
};

async function open(options = {}) {
  const { control = false, width = 393, ru = false, large = false, saved, oldRaw, reduce = true, desktop = false, fallback = false } = options;
  const host = isolatedBrowser && open.used ? await launch() : browser;
  if (host !== browser) browsers.push(host);
  open.used = true;
  const context = await host.newContext({ viewport: {width,height:desktop ? 900 : 852}, hasTouch:!desktop, isMobile:!desktop,
    deviceScaleFactor:1, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  if (fallback) await context.addInitScript(() => {
    Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});
  });
  const page = await context.newPage();
  record(page);
  const query = (control ? controlQuery : testQuery) + (ru ? '&lang=ru' : '') + (oldRaw ? '&import=pr40' : '');
  const key = careerVariant(query).key;
  if (saved || oldRaw) await page.addInitScript(({ key, raw, oldKey, legacy }) => {
    if (raw && !localStorage.getItem(key)) localStorage.setItem(key,raw);
    if (legacy && !localStorage.getItem(oldKey)) localStorage.setItem(oldKey,legacy);
  }, { key, raw:saved ? serializeDelta(saved) : null, oldKey:PR40_KEY, legacy:oldRaw });
  const when = options.when ?? saved?.clockMs ?? seedFor('player_pair');
  await page.clock.setFixedTime(new Date(when));
  const url = (control ? baseline : candidate)+'/delta/?'+query;
  await page.goto(url);
  await page.locator('[data-testid="w19-delta"], [data-testid="practice-match"]').first().waitFor();
  if (large) await page.evaluate(() => { document.documentElement.style.fontSize = '150%'; });
  const tap = (name) => desktop ? button(page,name).click() : button(page,name).tap();
  const tab = (name) => page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  const read = async () => page.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload),key);
  const waitSaved = (path,value) => page.waitForFunction(({ key, path, value }) => {
    const raw = localStorage.getItem(key);
    return raw && path.reduce((entry,field) => entry?.[field],JSON.parse(JSON.parse(raw).payload)) === value;
  },{ key,path,value });
  const play = async () => page.getByTestId('delta-play').tap();
  const finish = async () => {
    await tap(ru ? 'Показать итог' : 'See result');
    await page.getByTestId('delta-receipt').waitFor();
    const value = await read();
    assert.equal(value.draft,null);
    return value;
  };
  const overflow = async () => {
    const clipped = await page.evaluate(() => {
      const viewport = document.documentElement.clientWidth;
      const elements = [...document.querySelectorAll('.v10b-locker *, .v10b-case *')];
      return elements.filter(element => {
        if (!element.getClientRects().length) return false;
        const rect = element.getBoundingClientRect();
        const area = element.closest('.v10b-locker, .v10b-case')?.getBoundingClientRect();
        return rect.left < -1 || rect.right > viewport + 1 ||
          (area && (rect.left < area.left - 1 || rect.right > area.right + 1));
      }).map(element => element.tagName + ' ' + String(element.className));
    });
    assert.deepEqual(clipped,[]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  };
  return { context,page,key,url,when,tap,tab,read,waitSaved,play,finish,overflow };
}

function progressed() {
  let state = initializeEquipment(createDelta(seedFor('player_pair')));
  let trades = 0;
  for (let n = 0; n < 95 && (state.cleared < 2 || state.equipment.points < CASE_POINT_PRICE); n++) {
    state = playDeltaMatch(state,canPlayChampion(state),'balanced');
    for (const entry of state.equipment.cases.filter(c => !c.receipt)) state = openEquipmentCase(state,entry.id);
    const axis = state.athlete.axes.control <= state.athlete.axes.power ? 'control' : 'power';
    state = improveDeltaAxis(state,axis);
    if (state.cleared >= 2 && state.equipment.points < CASE_POINT_PRICE && trades < 4) {
      const id = state.equipment.owned.find(i => !['borrowed','sparrow'].includes(i));
      if (id) { state = tradeFrame(state,id,state.equipment.revision); trades++; }
    }
  }
  assert.ok(state.cleared >= 2 && state.equipment.points >= CASE_POINT_PRICE);
  const result = buyBasicFrame(state);
  return result;
}

try {
  const base = await open({control:true});
  const test = await open();
  await snapshot(base.page,'pr40-fresh-home-393');
  await snapshot(test.page,'v10b-fresh-home-393');
  for (const run of [base,test]) {
    await run.tap('Head to court');
    await run.play();
  }
  // Both candidates use recorded outputs of the matched seed (no fixture reward).
  const [controlFirst, first] = await Promise.all([base.finish(),test.finish()]);
  assert.deepEqual(first.last?.match,controlFirst.last?.match);
  assert.equal(first.last?.xp,controlFirst.last?.xp);
  assert.equal(first.athlete.economy.cashCents-createDelta(test.when).athlete.economy.cashCents,first.last?.cashCents);
  const cashGap = first.athlete.economy.cashCents - controlFirst.athlete.economy.cashCents;
  assert.equal(cashGap,1000);
  assert.equal(first.equipment?.cases.length,1);
  await base.page.getByTestId('delta-receipt').scrollIntoViewIfNeeded();
  await test.page.getByTestId('v10b-case').scrollIntoViewIfNeeded();
  await snapshot(base.page,'pr40-matched-first-result-393');
  await snapshot(test.page,'v10b-matched-first-result-393');
  await button(test.page,'Open case').focus();
  await test.page.keyboard.press('Enter');
  const caseReceipt = test.page.getByTestId('v10b-case-result');
  await caseReceipt.waitFor();
  assert.ok(await caseReceipt.evaluate(el => el === document.activeElement));
  assert.equal(await test.page.getByTestId('v10b-case').locator('.v10b-frame-art').first().evaluate(el => getComputedStyle(el).animationName),'none');
  await test.tap('Compare racket');
  await test.page.getByTestId('v10b-comparison').scrollIntoViewIfNeeded();
  await snapshot(test.page,'v10b-matched-compare-393');
  const item = (await test.read()).equipment.cases[0].receipt.item;
  await test.tap('Equip racket');
  await test.waitSaved(['equipment','equipped'],item);
  assert.equal((await test.read()).equipment.equipped,item);
  await snapshot(test.page,'v10b-matched-equipped-393');
  await test.tap(/Play the next set/);
  await test.waitSaved(['draft','equipmentFrame'],item);
  assert.equal((await test.read()).draft?.equipmentFrame,item);
  await test.finish();
  assert.ok((await test.read()).matchSeq === 2);
  await test.overflow();
  await test.context.close();
  checks.push('Matched PR40/V10.B first set trace, XP, $20.00 gross, $10.00 PR40 exchange, candidate full Cash, touch, keyboard focus, compare, equip, immediate next set');

  // Same state in both kits after the matched initial set, each from its own engine.
  await base.tap('Open racket bag');
  await base.tap('Back to Court');
  await base.tab('Athlete');
  await base.page.locator('#sunny-kit').scrollIntoViewIfNeeded();
  await snapshot(base.page,'pr40-matched-first-kit-393');
  await base.context.close();

  const loss = await open({ when:seedFor('opponent_pair') });
  await loss.tap('Head to court');
  await loss.play();
  const defeated = await loss.finish();
  assert.equal(defeated.last?.match.winner,'opponent_pair');
  assert.equal(defeated.last?.cashCents,600);
  assert.equal(defeated.equipment?.cases.length,0);
  await loss.page.getByTestId('delta-receipt').scrollIntoViewIfNeeded();
  await snapshot(loss.page,'v10b-loss-393');
  await loss.tap(/Prepare for the next set/);
  await loss.tap(/Review for free/);
  await loss.waitSaved(['study','xp'],12);
  assert.ok((await loss.read()).study);
  await loss.context.close();
  checks.push('Actual loss, full loss Cash/XP, no case, free recovery from result');

  const interrupt = await open();
  await interrupt.tap('Head to court');
  await interrupt.play();
  await interrupt.waitSaved(['draft','seq'],1);
  const before = await interrupt.read();
  await interrupt.page.reload();
  const resumed = await interrupt.read();
  assert.deepEqual(resumed.draft,before.draft);
  const restored = await interrupt.finish();
  assert.equal(restored.equipment?.cases.length,1);
  await interrupt.tap('Back to Court');
  await interrupt.tap('Replay last win');
  await interrupt.tap('See result');
  await interrupt.page.getByTestId('delta-receipt').waitFor();
  assert.equal(await interrupt.page.getByTestId('v10b-case').count(),0);
  assert.deepEqual((await interrupt.read()).equipment,restored.equipment);
  await interrupt.tap('Back to Court');
  await interrupt.tab('Home');
  await interrupt.page.getByText('Unopened racket cases',{exact:false}).tap();
  await interrupt.tap('Quick open');
  await interrupt.page.getByTestId('v10b-case-result').waitFor();
  await interrupt.context.close();
  checks.push('Interruption at saved opening, identical resumed trace, replay safe, deferred case quick-open at Home');

  const evolved = progressed();
  const progressedUi = await open({saved:evolved});
  await progressedUi.tap(/View and compare your kit/);
  const locker = progressedUi.page.getByTestId('v10b-locker');
  await locker.waitFor();
  await snapshot(progressedUi.page,'v10b-progressed-locker-393');
  const rare = evolved.equipment.owned.find(id => ['overhead','placement','kingfisher'].includes(id));
  if (rare) {
    await progressedUi.page.locator('.v10b-frame-strip button').filter({has:progressedUi.page.locator('img[src$="/'+rare+'.png"]')}).tap();
    const card = progressedUi.page.getByTestId('v10b-racket-'+rare);
    await card.scrollIntoViewIfNeeded();
    await snapshot(progressedUi.page,'v10b-rare-racket-393');
  }
  await progressedUi.page.getByText('Padel Points exchange',{exact:true}).tap();
  const purchase = button(progressedUi.page,'Get and open case');
  await purchase.tap();
  await progressedUi.page.getByTestId('v10b-case-result').waitFor();
  const bought = await progressedUi.read();
  assert.equal(bought.equipment.purchases,evolved.equipment.purchases + 1);
  assert.ok(bought.equipment.points < evolved.equipment.points);
  assert.equal(bought.athlete.economy.cashCents,evolved.athlete.economy.cashCents);
  await snapshot(progressedUi.page,'v10b-pp-case-393');
  const toTrade = bought.equipment.owned.find(i=> !['borrowed','sparrow',bought.equipment.equipped].includes(i));
  assert.ok(toTrade);
  await progressedUi.page.locator('.v10b-frame-strip button').filter({has:progressedUi.page.locator('img[src$="/'+toTrade+'.png"]')}).tap();
  await progressedUi.tap(/Trade in/);
  await snapshot(progressedUi.page,'v10b-trade-preview-393');
  const tradeRev = (await progressedUi.read()).equipment.revision;
  await progressedUi.tap('Confirm trade');
  await progressedUi.waitSaved(['equipment','revision'],tradeRev+1);
  assert.ok(!(await progressedUi.read()).equipment.owned.includes(toTrade));
  assert.ok((await progressedUi.read()).equipment.discovered.includes(toTrade));
  await progressedUi.page.reload();
  assert.ok((await progressedUi.read()).equipment.discovered.includes(toTrade));
  await progressedUi.tap(/View and compare your kit/);
  await progressedUi.page.getByText('Padel Points exchange',{exact:true}).tap();
  await progressedUi.page.locator('[data-case-id="pp:'+bought.equipment.purchases+'"]').getByTestId('v10b-case-result').waitFor();
  await progressedUi.context.close();
  checks.push('Progressed sporting save, PP purchase and duplicate fallback, trade preview, purchase receipt and collection preserved after reload');

  for (const width of [320,375,393,430,1440]) {
    const runs = width === 320 ? [{ru:false,large:true},{ru:true,large:true}] : [{ru:false,large:false}];
    for (const {ru,large} of runs) {
      const phone = await open({width,ru,large,desktop:width===1440,saved:evolved});
      await phone.overflow();
      await phone.tap(ru ? /Посмотреть и сравнить экипировку/ : /View and compare your kit/);
      await phone.page.getByTestId('v10b-locker').waitFor();
      await phone.overflow();
      await snapshot(phone.page,'v10b-locker-'+width+(ru?'-ru':'')+(large?'-150':''));
      assert.equal(await phone.page.evaluate(()=>document.documentElement.lang),ru?'ru':'en');
      await phone.context.close();
    }
  }
  checks.push('Touch viewports 320/375/393/430, desktop 1440, EN/RU 320 at 150%, no horizontal overflow');

  // Actual saved PR40 earned ownership and an in-flight continuation from the exact control.
  const migrating = await open({control:true});
  await migrating.tap('Head to court');
  await migrating.play();
  await migrating.finish();
  await migrating.tap('Back to Court');
  await migrating.play();
  await migrating.waitSaved(['draft','seq'],2);
  const oldWithDraft = await migrating.read();
  const legacy = await migrating.page.evaluate(k=>localStorage.getItem(k),migrating.key);
  await migrating.context.close();
  assert.ok(legacy);
  const imported = await open({oldRaw:legacy});
  await imported.page.getByTestId('practice-match').waitFor();

  const importedResult = await imported.finish();
  assert.deepEqual(importedResult.last?.match,oldWithDraft.draft?.choices.balanced);
  assert.equal(await imported.page.evaluate(k=>localStorage.getItem(k),PR40_KEY),legacy);
  await imported.context.close();
  checks.push('Opt-in copied PR40 save and real in-flight match, comparator save bytes unchanged');

  for (const fallback of [false,true]) {
    const race = await open({fallback});
    await race.tap('Head to court');
    await race.play();
    const previous = await race.finish();
    const other = await race.context.newPage();
    record(other);
    await other.clock.setFixedTime(new Date(race.when));
    await other.goto(race.url);
    await other.getByText('Unopened racket cases',{exact:false}).click();
    await Promise.allSettled([button(race.page,'Open case').click({timeout:3000}),button(other,'Open case').click({timeout:3000})]);
    await race.waitSaved(['equipment','revision'],previous.equipment.revision+1);
    const after = await race.read();
    assert.equal(after.equipment.cases.length,1);
    assert.equal(after.equipment.revision,previous.equipment.revision + 1);
    assert.ok(after.equipment.cases[0].receipt);
    assert.equal(after.athlete.economy.cashCents,previous.athlete.economy.cashCents);
    await race.context.close();
    checks.push(fallback ? 'Concurrent case opening using the IndexedDB write lock fallback' :
      'Concurrent case opening using Web Locks, one write and one item');
  }

  const motion = await open({width:375,reduce:false});
  await motion.tap('Head to court');
  await motion.play();
  await motion.finish();
  await motion.tap('Open case');
  await motion.page.getByTestId('v10b-case-result').waitFor();
  assert.equal(await motion.page.getByTestId('v10b-case').locator('.v10b-frame-art').evaluate(el => getComputedStyle(el).animationName),'v10b-reveal');
  await motion.context.close();
  checks.push('Optional standard reveal animates; availability and settlement are immediate');

  const secondSeed = seedFor('player_pair') + 1;
  const frozen = initializeEquipment(createDelta(secondSeed));
  const draft = lockDeltaTactic(prepareDeltaMatch(frozen,false,'balanced'),'net_pressure');
  const afterTactic = await open({saved:draft});
  await afterTactic.page.getByTestId('practice-match').waitFor();
  assert.equal((await afterTactic.read()).draft?.selected,'net_pressure');
  await afterTactic.context.close();
  checks.push('Stored tactical continuation resumes with selected tactic');
  assert.deepEqual(errors,[]);
  console.log('Verified '+checks.length+' Chromium scenarios, '+screenshots.length+' screenshots, '+errors.length+' console errors.');
} finally {
  await writeFile(out+'/browser.json',JSON.stringify({ browser:browser.version(),seed:seedFor('player_pair'),
    lossSeed:seedFor('opponent_pair'),checks,screenshots,errors },null,2)+'\n');
  await Promise.allSettled(browsers.map(host => host.close()));
}
