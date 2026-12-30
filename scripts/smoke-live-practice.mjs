import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { replayPoint } from '../src/experimental/livePractice/simulation.ts';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const evidence = resolve(process.env.SMOKE_EVIDENCE_DIR ?? 'output/playwright/live-practice');
const base = process.env.SMOKE_URL ?? 'http://127.0.0.1:4173';
const url = new URL('/practice/live?proof=1&pace=1', base).href;
const browser = await chromium.launch({ executablePath: process.env.PADEL_CHROMIUM });
const report = { browser: browser.version(), points: {}, layouts: [], lifecycle: {} };
await mkdir(evidence, { recursive: true });

const court = page => page.getByTestId('live-practice-court');
const stage = page => page.locator('main.live-practice');
const atPhase = (page, phase) => page.locator(`main[data-phase="${phase}"]`).waitFor({ timeout: 90000 });
const read = page => page.getByTestId('live-practice-proof').evaluate(el => JSON.parse(el.value));
const atTick = (page, min) => page.waitForFunction(tick => (
  JSON.parse(document.querySelector('[data-testid=live-practice-proof]')?.value || '{}').ticks >= tick
), min, { timeout: 8000 });
const mode = (page, auth) => page.locator(`.live-practice-authority[data-mode="${auth}"]`).waitFor({ timeout: 90000 });
const openMenu = async page => {
  if (await page.locator('.live-practice-menu').count()) return;
  const settings = page.getByTestId('court-settings-open');
  if (!await settings.isVisible()) await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await settings.click();
};
const scenario = async (page, id) => {
  await openMenu(page);
  await page.locator(`[data-scenario=${id}]`).click();
};
const screenshot = (page, name) => stage(page).screenshot({ path: resolve(evidence, name) });

async function touch(page) {
  const cdp = await page.context().newCDPSession(page);
  const box = await court(page).boundingBox();
  assert.ok(box);
  const origin = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height * 0.74), id: 1 };
  const second = { x: origin.x + 85, y: origin.y - 100, id: 2 };
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  return {
    down: () => send('touchStart', [origin]),
    move: (x, z = 0) => send('touchMove', [{ ...origin, x: origin.x + x, y: origin.y + z }]),
    extra: x => send('touchStart', [{ ...origin, x: origin.x + x }, second]),
    extraMove: x => send('touchMove', [{ ...origin, x: origin.x + x }, { ...second, x: second.x + 25 }]),
    up: () => send('touchEnd', []),
    cancel: () => send('touchCancel', []),
  };
}

async function assertReplay(page, key) {
  await atPhase(page, 'ended');
  const trace = await read(page);
  const copy = replayPoint(trace);
  assert.deepEqual(copy.replayData().events, trace.events);
  assert.deepEqual(copy.replayData().inputs, trace.inputs);
  assert.deepEqual(copy.result, trace.result);
  // The Chrome combat journal is reproduced in Node as well. For exact state
  // including platform math such as atan2, check an in-page Chrome replay.
  assert.equal(await page.getByTestId('live-practice-proof').getAttribute('data-replay'), 'true');
  await writeFile(resolve(evidence, `${key}.json`), JSON.stringify(trace, null, 2));
  report.points[key] = { tick: trace.ticks, result: trace.result,
    hits: trace.events.filter(e => e.kind === 'stroke').length, replay: 'exact' };
  return trace;
}

try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true,
    ...(process.env.PADEL_CAPTURE_VIDEO === '1' ? { recordVideo: { dir: resolve(evidence, 'raw-video'), size: { width: 393, height: 852 } } } : {}),
  });
  try {
    const page = await context.newPage();
    const video = page.video();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      for (const key of ['padel_road_to_glory_save_v1',
        'padel_road_to_glory_experiment_bplus_hybrid_art_v1',
        'padel_road_to_glory_experiment_bplus_integrated_match_v1']) {
        if (!localStorage.getItem(key)) localStorage.setItem(key, '{"browserSmokeCareerSentinel":true}');
      }
    });
    await page.goto(url);
    const originalStorage = await page.evaluate(() => ({ ...localStorage }));
    await atPhase(page, 'ready');
    const auto = await assertReplay(page, 'reach-auto');
    assert.ok(auto.result.winner === 'near' || auto.result.winner === 'far');
    assert.equal(auto.events.find(e => e.kind === 'stroke').actor, 'alex');
    await screenshot(page, '01-reach-auto-393-en.png');

    await page.getByRole('button', { name: 'Play again' }).click();
    await atPhase(page, 'ready');
    await atTick(page, 59);
    let drag = await touch(page);
    await drag.down();
    await mode(page, 'auto');
    await drag.move(68);
    await mode(page, 'manual');
    await atTick(page, 95);
    await screenshot(page, '02-reach-drag-393-en.png');
    await atTick(page, 118);
    await drag.up();
    await mode(page, 'auto');
    const away = await assertReplay(page, 'reach-away');
    assert.deepEqual(away.result, { winner: 'far', reason: 'second_bounce' });
    assert.ok(!away.events.some(e => e.kind === 'stroke'));
    assert.deepEqual(away.events.find(e => e.kind === 'surface'), auto.events.find(e => e.kind === 'surface'));
    await screenshot(page, '03-reach-miss-393-en.png');

    await scenario(page, 'glass');
    await atPhase(page, 'ready');
    await atTick(page, 111);
    await screenshot(page, '04-glass-recovery-393-en.png');
    const glass = await assertReplay(page, 'glass-auto');
    const floor = glass.events.find(e => e.kind === 'surface');
    const rear = glass.events.find(e => e.kind === 'surface' && e.wall === 'rear_near');
    const recovery = glass.events.find(e => e.kind === 'stroke');
    assert.equal(floor.team, 'near');
    assert.equal(floor.surface, 'floor');
    assert.equal(rear.surface, 'glass');
    assert.equal(recovery.actor, 'alex');
    assert.equal(recovery.offGlass, true);
    assert.ok(floor.tick < rear.tick && rear.tick < recovery.tick);
    await page.getByRole('button', { name: 'Play again' }).click();
    await atPhase(page, 'ready');
    await atTick(page, 50);
    drag = await touch(page);
    await drag.down();
    await drag.move(-72);
    await atTick(page, 147);
    await drag.up();
    const glassMiss = await assertReplay(page, 'glass-away');
    assert.equal(glassMiss.result.reason, 'second_bounce');
    assert.ok(glassMiss.events.some(e => e.kind === 'surface' && e.wall === 'rear_near'));
    assert.ok(!glassMiss.events.some(e => e.kind === 'stroke'));

    await scenario(page, 'coverage');
    await atPhase(page, 'ready');
    await atTick(page, 56);
    drag = await touch(page);
    await drag.down();
    await drag.move(-67);
    await mode(page, 'manual');
    await atTick(page, 103);
    await drag.up();
    await mode(page, 'auto');
    await atTick(page, 143);
    await screenshot(page, '05-handoff-coverage-393-en.png');
    const coverage = await assertReplay(page, 'partner-handoff');
    const release = coverage.events.find(e => e.kind === 'authority' && e.authority === 'auto');
    const partnerHit = coverage.events.find(e => e.kind === 'stroke');
    assert.equal(partnerHit.actor, 'mateo');
    assert.ok(release.tick < partnerHit.tick && Math.abs(release.vx) > 0.5);
    const before = replayPoint({ ...coverage, ticks: release.tick - 1 }).athletes[0];
    assert.deepEqual([release.x, release.z, release.vx, release.vz], [before.x, before.z, before.vx, before.vz]);
    assert.ok(coverage.events.some(e => e.kind === 'coverage' && e.chaser === 'mateo' && e.cover === 'alex'));
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), originalStorage);
    assert.deepEqual(await page.evaluate(() => ({ ...sessionStorage })), {});
    report.storage = 'career sentinel, localStorage and sessionStorage unchanged across play';
    await page.reload();
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), originalStorage);
    assert.deepEqual(errors, []);
    await context.close();
    if (video) {
      await video.saveAs(resolve(evidence, 'live-practice.webm'));
      await video.delete();
    }
  } finally {
    await context.close();
  }

  const lifecycle = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  try {
    const page = await lifecycle.newPage();
    await page.goto(url);
    await atPhase(page, 'ready');
    const drag = await touch(page);
    await drag.down();
    assert.equal(await page.locator('.live-practice-stick:not(.live-practice-aim)').isVisible(), true);
    await drag.move(3);
    await mode(page, 'auto');
    await drag.move(-64);
    await mode(page, 'manual');
    await drag.extra(-64);
    await drag.extraMove(-64);
    const armed = await read(page);
    assert.deepEqual(armed.inputs.at(-1).move, { x: -1, z: 0 });
    await drag.cancel();
    await mode(page, 'auto');
    assert.equal(await page.locator('.live-practice-stick:not(.live-practice-aim)').isVisible(), false);
    const cancelled = await read(page);
    assert.equal(cancelled.inputs.at(-1).move, null);

    await drag.down();
    await drag.move(64);
    await mode(page, 'manual');
    await court(page).evaluate(el => {
      // Release the active touch's browser-owned capture without sending pointerup.
      const record = JSON.parse(document.querySelector('[data-testid=live-practice-proof]').value);
      if (record.inputs.at(-1).move === null) throw Error('no active input');
      for (let id = 1; id < 64; id += 1) if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
    });
    await drag.move(67);
    await mode(page, 'auto');
    await drag.up();

    await drag.down();
    await drag.move(64);
    await mode(page, 'manual');
    await page.evaluate(() => dispatchEvent(new Event('blur')));
    await atPhase(page, 'paused');
    const paused = await read(page);
    await page.waitForTimeout(100);
    assert.equal((await read(page)).ticks, paused.ticks);
    await drag.up();
    await stage(page).getByRole('button', { name: 'Resume', exact: true }).last().click();
    await atTick(page, paused.ticks + 2);
    await mode(page, 'auto');
    assert.equal((await read(page)).events.findLast(e => e.kind === 'authority').tick, paused.ticks + 1);
    await drag.down();
    await drag.move(-64);
    await mode(page, 'manual');
    await drag.up();
    await drag.down();
    await drag.move(64);
    await mode(page, 'manual');
    await drag.up();
    await mode(page, 'auto');
    const trace = await read(page);
    const handoffs = trace.events.filter(e => e.kind === 'authority').map(e => [e.tick, e.authority]);
    assert.deepEqual(handoffs.map(([, state]) => state),
      ['manual', 'auto', 'manual', 'auto', 'manual', 'auto', 'manual', 'auto', 'manual', 'auto']);
    report.lifecycle = { secondFinger: 'ignored', pointerCancel: 'released', lostCapture: 'released',
      blur: 'paused, resumed to Auto on next tick', repeatedHandovers: handoffs };
    await writeFile(resolve(evidence, 'pointer-lifecycle.json'), JSON.stringify(trace, null, 2));
  } finally {
    await lifecycle.close();
  }

  const dual = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  try {
    const page = await dual.newPage();
    await page.goto(url);
    await atPhase(page, 'ready');
    const cdp = await page.context().newCDPSession(page);
    const box = await court(page).boundingBox();
    const left = { x: Math.round(box.x + box.width * 0.3), y: Math.round(box.y + box.height * 0.74), id: 1 };
    const right = { x: Math.round(box.x + box.width * 0.82), y: Math.round(box.y + box.height * 0.74), id: 2 };
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [left, right]);
    await send('touchMove', [{ ...left, x: left.x - 60 }, { ...right, x: right.x - 30, y: right.y - 60 }]);
    await atTick(page, 90);
    const both = await read(page);
    const withBoth = both.inputs.findLast(i => i.move && i.aim);
    assert.ok(withBoth, 'movement and aiming owned by separate pointers at once');
    assert.ok(withBoth.aim.y < -0.45 && withBoth.aim.x < 0, JSON.stringify(withBoth));
    await send('touchEnd', []);
    await mode(page, 'auto');
    assert.equal((await read(page)).inputs.at(-1).move, null);
    report.lifecycle.dualControl = 'move + aim pointers owned independently, released together';
    await screenshot(page, '06-dual-control-393-en.png');
  } finally {
    await dual.close();
  }

  // Live set: legal underhand serve from behind the service line, then a replay-exact first point.
  const setPage = await browser.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  try {
    await setPage.goto(`${url}&mode=set&setup=advanced`);
    await setPage.locator('.live-practice-serve').waitFor();
    assert.match(await setPage.locator('.live-practice-serve').innerText(), /serves · 1st serve/);
    await atTick(setPage, 140);
    const first = await read(setPage);
    const serve = first.events.find(e => e.kind === 'serve');
    assert.ok(serve && Math.abs(serve.z) > 6.95 && serve.y <= 0.9, JSON.stringify(serve));
    assert.equal(first.scenario, 'serve');
    await atPhase(setPage, 'ended');
    assert.equal(await setPage.getByTestId('live-practice-proof').getAttribute('data-replay'), 'true');
    report.liveSet = { serve: 'underhand, behind the service line, first bounce judged in the diagonal box', replay: 'exact in Chrome', setup: 'advanced career-derived' };
  } finally {
    await setPage.close();
  }

  for (const lang of ['en', 'ru']) {
    for (const width of [320, 393]) {
      const page = await browser.newPage({ viewport: { width, height: width === 320 ? 568 : 852 }, hasTouch: true, isMobile: true });
      try {
        await page.goto(`${url}&lang=${lang}`);
        await atPhase(page, 'ready');
        for (const id of ['reach', 'coverage', 'glass']) {
          await scenario(page, id);
          const sizes = await page.evaluate(() => ({
            viewport: innerWidth, scroll: document.documentElement.scrollWidth,
            court: document.querySelector('canvas').getBoundingClientRect().width,
            lang: document.documentElement.lang,
            pauseBottom: document.querySelector('.live-practice-tools button').getBoundingClientRect().bottom,
          }));
          assert.equal(sizes.viewport, width);
          assert.equal(sizes.lang, lang);
          assert.equal(sizes.scroll, width);
          assert.ok(sizes.court >= width - 30, JSON.stringify(sizes));
          assert.ok(sizes.pauseBottom <= (width === 320 ? 568 : 852), JSON.stringify(sizes));
          report.layouts.push({ width, lang, scenario: id, court: sizes.court, pauseBottom: sizes.pauseBottom });
        }
        await openMenu(page);
        await page.getByRole('button', { name: lang === 'ru' ? 'English' : 'Русский' }).click();
        await page.getByRole('heading', { name: lang === 'ru' ? 'Live padel practice' : 'Живая тренировка' }).waitFor({ timeout: 90000 });
        await page.getByRole('button', { name: lang === 'ru' ? 'Русский' : 'English' }).click();
        await page.screenshot({ path: resolve(evidence, `layout-${width}-${lang}.png`), fullPage: true });
      } finally {
        await page.close();
      }
    }
  }

  const root = await browser.newPage();
  try {
    await root.goto(new URL('/', base).href);
    await root.waitForURL(url => url.pathname === '/' && url.searchParams.get('sportfirst') === 'bplus-sport-hybrid-art' && url.searchParams.get('premium') === '1');
    await root.getByTestId('premium-header').waitFor({ timeout: 90000 });
    assert.equal(await root.locator('.live-practice').count(), 0);
    await root.getByTestId('v10e-home-play').click();
    await root.locator('[data-testid=integrated-match-stage][data-integrated-framing=Cplus][data-pack-ready=true]').waitFor({ timeout: 90000 });
    report.defaultRoot = 'working-main route, career entry and loaded C+ career court';
  } finally {
    await root.close();
  }
  await writeFile(resolve(evidence, 'browser-checks.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
