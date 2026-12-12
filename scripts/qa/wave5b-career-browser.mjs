// Real disposable UI and IndexedDB. The test clock accelerates training and the
// animation scheduler; sporting simulation stays fixed-step and replay-verified.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { chromium, serve, newPage, save, OUT } from './browser-helpers.mjs';

const { server, url } = await serve(process.env.DIST);
const browser = await chromium.launch();
const require = createRequire(join(process.env.PADEL_BROWSER_ROOT ?? process.cwd(), 'package.json'));
const axe = require('axe-core');
const russian = process.env.LANG_PROOF === 'ru';
const projection = process.env.PHYS ?? '1';
const label = (en, ru) => russian ? ru : en;
const target = url + '/?liveCareer=1&physical=' + projection + '&execution=power-v1' + (russian ? '&lang=ru' : '');
const suffix = russian ? 'ru' : 'en';
const { ctx, page } = await newPage(browser, { width: russian ? 320 : 393, height: russian ? 568 : 852, dpr: 1, reducedMotion: 'reduce' });
const accelerate = () => page.evaluate(() => {
  let time = performance.now();
  let id = 0;
  const callbacks = new Map();
  const scheduler = new MessageChannel();
  scheduler.port1.onmessage = ({ data }) => {
    const callback = callbacks.get(data);
    callbacks.delete(data);
    if (callback) callback(time += 100);
  };
  window.requestAnimationFrame = callback => {
    callbacks.set(++id, callback);
    scheduler.port2.postMessage(id);
    return id;
  };
  window.cancelAnimationFrame = frame => callbacks.delete(frame);
});
const seq = page.getByTestId('candidate-seq');
const result = page.getByTestId('candidate-result');
const court = page.getByTestId('live-practice-court');
const button = (en, ru) => page.getByRole('button', { name: label(en, ru), exact: true });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const reports = [];
let now = Number(process.env.CAREER_TIME ?? 1796800400000);

async function readCareer() {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('padel_wave2_disposable_v1');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(['career', 'claims'], 'readonly');
      const career = tx.objectStore('career').get('active-disposable-career');
      const claims = tx.objectStore('claims').getAll();
      tx.oncomplete = () => {
        db.close();
        const save = JSON.parse(JSON.parse(career.result.payload).payload);
        resolve({ seq: JSON.parse(JSON.parse(save.delta).payload).matchSeq, state: JSON.parse(JSON.parse(save.delta).payload),
          result: save.result, interrupted: save.interrupted, rev: career.result.rev, claims: claims.result.length });
      };
      tx.onerror = () => reject(tx.error);
    };
  }));
}

async function train(en, ru, reps) {
  if (!await button(en, ru).isVisible()) await page.getByText(label('Training and equipment', 'Тренировки и экипировка'), { exact: true }).click();
  for (let i = 0; i < reps; i++) {
    await button(en, ru).click();
    await page.waitForFunction(() => !document.querySelector('fieldset')?.disabled);
    now += 61_000;
    await page.clock.setFixedTime(now);
    await button('Update training', 'Обновить тренировку').click();
    await page.waitForFunction(() => !document.querySelector('fieldset')?.disabled);
  }
}
async function play(assisted, number) {
  const prep = page.getByRole('button', { name: label(/^Prepare (club|champion) set$/, /^Подготовить (клубный сет|сет с чемпионом)$/) });
  const encounter = await prep.innerText();
  await prep.click();
  const before = await readCareer();
  const start = button('Play this set live', 'Сыграть этот сет вживую');
  await start.click();
  await court.waitFor();
  assert.equal(await page.locator('main').getAttribute('data-wave3'), 'racket-power-v1');
  const geometry = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, main: document.querySelector('main')?.lang }));
  assert.equal(geometry.main, label('en', 'ru'));
  assert(geometry.scroll <= geometry.viewport, 'no horizontal overflow on court');

  if (reports.length === 0) {
    const pause = button('Pause', 'Пауза');
    await pause.focus();
    await page.keyboard.press('Enter');
    await button('Resume', 'Продолжить').first().waitFor();
    await page.keyboard.press('Enter');
    await pause.waitFor();
    await page.addScriptTag({ content: axe.source });
    const audit = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['button-name', 'link-name', 'html-has-lang', 'valid-lang'] })).violations.map(v => v.id));
    assert.deepEqual(audit, []);
    await page.screenshot({ path: join(OUT, 'court-' + suffix + '.png') });

  }
  const outcome = page.getByTestId('live-set-result');
  let pulses = 0;
  const started = Date.now();
  if (!assisted) {
    let last = '';
    while (!await outcome.isVisible()) {
      const phase = await page.locator('main').getAttribute('data-phase');
      const snap = await readCareer();
      const progress = phase + ' / ' + (snap.interrupted?.checkpoint.attempts.length ?? 0);
      if (progress !== last) console.log('Auto set', number, progress);
      last = progress;
      assert(phase !== 'error', await page.locator('main').innerText());
      assert(Date.now() - started < 300_000, 'Auto set deadline: ' + progress + ' / ' + errors.join(', '));
      await page.waitForTimeout(1200);
    }
  }
  else {
    const view = await ctx.newCDPSession(page);
    const box = await court.boundingBox();
    assert(box);
    while (!await outcome.isVisible()) {
      assert(Date.now() - started < 300_000, 'Assisted set deadline');
      const x = Math.round(box.x + box.width * .75), y = Math.round(box.y + box.height * .72);
      await view.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await page.waitForTimeout(36);
      await view.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 12, y: y - 48 }] });
      await page.waitForTimeout(40);
      await view.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      pulses++;
      await page.waitForTimeout(370);
    }
  }
  await page.getByText(label('Result saved. Return to the test career.', 'Результат сохранён. Вернитесь в тестовую карьеру.')).waitFor({ timeout: 30_000 });
  await page.getByRole('link', { name: label('Back to club', 'В клуб'), exact: true }).click();
  await result.waitFor();
  const text = await result.innerText();
  const first = await readCareer();
  assert.equal(first.seq, number);
  assert.equal(first.claims, number);
  assert.equal(first.result.receipt.execution, 'racket-power-v1');
  assert.equal(first.result.receipt.kernelVersion, 'live-kernel-power-v1-physical-v' + projection);
  assert.equal(first.result.receipt.seq, number);
  assert.equal(first.state.xp - before.state.xp, first.result.receipt.xp);
  const record = first.result.record;
  const inputs = record.attempts.flatMap(a => a.inputs);
  const held = inputs.filter(i => i.racket?.held).length;
  assert(assisted ? held > 0 : held === 0);
  await page.reload();
  await accelerate();
  await result.waitFor();
  assert.equal(await result.innerText(), text);
  const reloaded = await readCareer();
  assert.equal(reloaded.rev, first.rev);
  assert.equal(reloaded.claims, first.claims);
  assert.deepEqual(reloaded.result.receipt, first.result.receipt);
  reports.push({ number, encounter, assisted, held, pulses, geometry, text, outcome: record.outcome, setup: record.setup, receipt: first.result.receipt, attempts: record.attempts.length, claims: reloaded.claims });
  return reloaded.state;
}

try {
  await page.clock.setFixedTime(now);
  await page.goto(target);
  await accelerate();
  await seq.waitFor();
  assert.equal(await seq.innerText(), '0');
  const fresh = await readCareer();
  assert.equal(fresh.claims, 0);
  const rootKeys = await page.evaluate(() => Object.keys(localStorage));
  await train('Power', 'Сила', 3);
  const trained = await readCareer();
  assert.equal(trained.state.athlete.axes.power, fresh.state.athlete.axes.power + 1);
  let state = await play(false, 1);
  if (!russian) {
    for (let i = 2; !state.archive.owned.length && i <= 4; i++) state = await play(false, i);
    assert(state.archive.owned.length > 0, 'earned gear available');
    await page.getByText('Training and equipment', { exact: true }).click();
    const model = state.archive.owned.find(id => id.includes(':racket:')) ?? state.archive.owned[0];
    const equipment = page.getByRole('button', { name: /racket|shoes|jersey|shorts|overgrip|wristband/i });
    assert(await equipment.count() > 0);
    const buttons = page.locator('details').filter({ hasText: 'Training and equipment' }).getByRole('button');
    await buttons.nth(5 + state.archive.owned.indexOf(model)).click();
    await page.waitForFunction(() => !document.querySelector('fieldset')?.disabled);
    const equipped = await readCareer();
    assert(Object.values(equipped.state.archive.equipped).includes(model));
    state = await play(true, state.matchSeq + 1);
    assert(Object.values(state.archive.equipped).includes(model));
  }
  const finalSave = await readCareer();
  const newKeys = await page.evaluate(() => Object.keys(localStorage));
  assert.deepEqual(newKeys.filter(key => key.startsWith('padel_road_to_glory')), rootKeys.filter(key => key.startsWith('padel_road_to_glory')));
  assert.deepEqual(errors, []);
  await page.screenshot({ path: join(OUT, 'career-' + suffix + '.png') });
  save('career-' + suffix + '.json', { target, initialAxes: fresh.state.athlete.axes, trainedAxes: trained.state.athlete.axes,
    equipped: finalSave.state.archive.equipped, cleared: finalSave.state.cleared, errors, reports });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
