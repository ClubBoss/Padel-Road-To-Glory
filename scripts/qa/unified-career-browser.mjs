import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { chromium, newPage, OUT, save, serve } from './browser-helpers.mjs';
import { waitForLiveSetResult } from './browser-set-clock.mjs';

const DIST = process.env.DIST ?? 'dist';
const SHA = process.env.CANDIDATE_SHA;
assert.match(SHA ?? '', /^[a-f0-9]{40}$/, 'Provide the exact checked-out candidate SHA');
const digest = createHash('sha256');
for (const name of readdirSync(DIST, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name)).sort()) {
  digest.update(relative(DIST, name) + '\0');
  digest.update(readFileSync(name));
}
const { server, url } = await serve(DIST);
const browser = await chromium.launch();
const fixedTime = 1796800400007;
const mainRoute = '/career/live?proof=1&fx=0';
const wave8DB = 'padel_wave2_disposable_v1';
const wave9DB = 'padel_wave9_unified_career_v1';
const report = { sha: SHA, distSha256: digest.digest('hex'), browser: browser.version(), fixedTime, layouts: [] };

async function persisted(page, name = wave9DB) {
  return page.evaluate(name => new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onupgradeneeded = () => request.transaction.abort();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['career', 'claims'], 'readonly');
      const rows = tx.objectStore('career').getAll();
      const claims = tx.objectStore('claims').getAll();
      tx.oncomplete = () => {
        db.close();
        resolve({ rows: rows.result, claims: claims.result });
      };
      tx.onerror = () => reject(tx.error);
    };
  }), name);
}
const envelope = data => JSON.parse(JSON.parse(data.rows[0].payload).payload);
const delta = data => JSON.parse(JSON.parse(envelope(data).delta).payload);
const localKeys = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).sort()));
const captures = {};
const videoStart = performance.now();
async function shot(page, file) {
  if (!OUT) return;
  captures[file] = Math.round(performance.now() - videoStart);
  await page.screenshot({ path: join(OUT, file + '.png') });
}

async function layout(page, label) {
  const box = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return {
      locale: document.documentElement.lang, width, scrollWidth: document.documentElement.scrollWidth,
      controlsFit: [...document.querySelectorAll('.live-practice-top a, .live-practice-tools button')].every(el => {
        const rect = el.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= width + 1;
      }),
    };
  });
  assert.equal(box.scrollWidth, box.width, label);
  assert(box.controlsFit, label);
  report.layouts.push({ label, ...box });
}

const profile = await newPage(browser, {
  width: 393, height: 852, dpr: 2, reducedMotion: 'reduce',
  ...(OUT && process.env.WAVE9_VIDEO === '1' ? { recordVideo: { dir: OUT, size: { width: 393, height: 852 } } } : {}),
});
const { page, ctx } = profile;
page.setDefaultTimeout(20_000);
const video = page.video();
const career = page.getByTestId('unified-career');
const court = page.getByTestId('live-practice-court');
const live = page.locator('main.live-practice');
const preparation = page.getByTestId('unified-preparation');
const seq = n => page.waitForFunction(n => document.querySelector('[data-testid=unified-career]')?.dataset.matchSeq === String(n), n);
const waitLive = () => page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live');
const score = () => live.locator('.live-practice-score').getAttribute('aria-label');
const setSpeed = async speed => {
  const button = page.getByTestId('match-speed');
  for (let i = 0; i < 3 && await live.getAttribute('data-speed') !== String(speed); i++) await button.click();
  assert.equal(await live.getAttribute('data-speed'), String(speed));
};
try {
  await page.clock.setFixedTime(fixedTime);
  await page.goto(url + '/');
  await page.getByTestId('w19-delta').waitFor();
  assert.equal(await career.count(), 0);
  await page.clock.setFixedTime(fixedTime + 1000);
  await page.waitForFunction(() => Object.keys(localStorage).some(key => key === 'padel_road_to_glory_experiment_bplus_hybrid_art_v1'));
  await page.goto(url + '/?liveCareer=1');
  await page.getByTestId('candidate-seq').waitFor();
  const oldSave = await persisted(page, wave8DB);
  const ordinaryKeys = await localKeys(page);

  await page.clock.setFixedTime(fixedTime);
  await page.goto(url + mainRoute);
  await seq(0);
  assert.equal(delta(await persisted(page)).athlete.createdAtMs, fixedTime);
  await layout(page, 'fresh Home');
  await shot(page, '01-home-en-393');
  await page.getByRole('button', { name: 'Train Free', exact: true }).click();
  await page.getByTestId('v10c-start-home').click();
  await page.getByTestId('v10c-active-program').waitFor();
  await page.getByTestId('v10c-development').scrollIntoViewIfNeeded();
  await shot(page, '02-training-en-393');
  await page.clock.setFixedTime(fixedTime + 61_000);
  await page.getByTestId('v10c-active-program').waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Train Free', exact: true }).click();
  await page.getByText('Permanent training progress · 12/35', { exact: true }).waitFor();
  assert.equal(delta(await persisted(page)).development.effort.control, 12);

  await page.getByTestId('slice-nav-athlete').click();
  await page.getByTestId('archive-slot-list').waitFor();
  assert.equal(delta(await persisted(page)).archive.owned.length, 0);

  await page.getByTestId('slice-nav-court').click();
  await page.getByTestId('delta-play').click();
  await preparation.waitFor();
  await preparation.getByRole('button', { name: 'See canonical result' }).click();
  const reward = page.getByTestId('unified-reward');
  await reward.waitFor();
  await seq(1);
  assert.equal(await reward.getByTestId('unified-result').getAttribute('data-source'), 'canonical');
  const first = delta(await persisted(page));
  assert.equal(first.last.match.opponentName, 'Mia & Leo');
  assert.equal(first.last.match.winner, 'player_pair');
  assert.deepEqual(first.archive.owned, ['1:jersey:common']);
  await reward.getByTestId('archive-direct-equip').click();
  await reward.getByText('Equipped', { exact: true }).waitFor();
  await reward.getByRole('button', { name: 'Return to career' }).click();
  console.log('Fresh career, training and canonical reward passed');

  await page.getByTestId('slice-nav-athlete').click();
  await page.getByTestId('archive-slot-list').getByRole('button', { name: /^Jersey/ }).click();
  const jersey = page.locator('[data-model="1:jersey:common"]');
  await jersey.getByText('Equipped', { exact: true }).waitFor();
  await shot(page, '03-earned-equipment-en-393');
  await page.getByTestId('slice-nav-court').click();
  await page.getByTestId('v10f-rival-Mia & Leo').click();
  await page.getByTestId('delta-play').click();
  const preview = preparation.getByTestId('premium-athlete-preview');
  await preview.waitFor();
  const appearance = (await Promise.all(['racket', 'jersey', 'overgrip', 'wristband'].map(slot => preview.getAttribute('data-' + slot)))).join(':');
  assert.equal(appearance.split(':')[1], 'backyard');
  const prepared = delta(await persisted(page));
  assert.equal(prepared.draft.archiveLoadout.jersey, '1:jersey:common');
  assert(prepared.draft.athleteAxes.power > prepared.athlete.axes.power || prepared.draft.athleteAxes.agility > prepared.athlete.axes.agility || prepared.draft.athleteAxes.control > prepared.athlete.axes.control);
  await preparation.scrollIntoViewIfNeeded();
  await shot(page, '04-match-preparation-en-393');

  await preparation.getByRole('button', { name: 'Play live set' }).click();
  await waitLive();
  assert.equal(await live.getAttribute('data-equipment'), appearance);
  await live.locator('[data-mode=auto]').waitFor();
  await setSpeed(3);
  await layout(page, 'Auto live court');
  await shot(page, '05-auto-live-en-393');
  const view = await ctx.newCDPSession(page);
  const box = await court.boundingBox();
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height * 0.69);
  await waitLive();
  const started = performance.now();
  await view.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.speed === '1', null, { timeout: 1500 });
  const speedLockMs = Math.round(performance.now() - started);
  await view.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 26, y }] });
  await live.locator('[data-mode=manual]').waitFor({ timeout: 2500 });
  const observedMs = Math.round(performance.now() - started);
  await shot(page, '06-manual-live-en-393');
  await view.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await live.locator('[data-mode=auto]').waitFor({ timeout: 2500 });
  await view.detach();
  let interrupted;
  const hasManualAttempt = () => interrupted?.checkpoint.attempts.some(attempt => attempt.inputs.some(input => input.move));
  for (let i = 0; i < 120; i++) {
    interrupted = envelope(await persisted(page)).interrupted;
    if (hasManualAttempt()) break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert(hasManualAttempt(), 'manual movement committed at a completed attempt boundary before reload');
  report.manual = { speedLockObservationMs: speedLockMs, manualObservationMs: observedMs, releaseAuto: true };

  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(url + mainRoute + '&lang=ru');
  await seq(1);
  const resumed = envelope(await persisted(page)).interrupted;
  assert.deepEqual(resumed.checkpoint.attempts.slice(0, interrupted.checkpoint.attempts.length), interrupted.checkpoint.attempts);
  await layout(page, 'resumed preparation');
  assert(await preparation.evaluate(el => el.getBoundingClientRect().top < 100), 'resume opens at the prepared set');
  await shot(page, '07-resume-ru-320');
  await preparation.getByRole('button', { name: 'Продолжить живой сет' }).click();
  await waitLive();
  assert.equal(await live.getAttribute('data-equipment'), appearance);
  assert.match(await score(), /Mia & Leo/);
  await layout(page, 'resumed live court');
  await setSpeed(3);
  console.log('Earned gear, manual handoff and checkpoint resume passed');
  report.continuationClock = await waitForLiveSetResult({
    page, result: page.getByTestId('live-set-result'), mode: process.env.WAVE9_CLOCK_MODE ?? 'real',
    fixedDate: fixedTime + 61_000, timeout: 360_000,
  });
  await live.getByRole('button', { name: 'Посмотреть награду' }).click({ timeout: 25_000 });
  await reward.waitFor();
  await seq(2);
  assert.equal(await reward.getByTestId('unified-result').getAttribute('data-source'), 'live');
  await layout(page, 'settled reward');
  await shot(page, '08-reward-ru-320');
  const liveSave = await persisted(page);
  const liveDelta = delta(liveSave);
  const result = envelope(liveSave).result;
  assert(liveDelta.xp > first.xp);
  assert.equal(liveDelta.archive.equipped.jersey, '1:jersey:common');
  assert.equal(liveSave.claims.length, 1);
  assert.equal(liveSave.claims[0].state, 'applied');
  assert.equal(liveSave.claims[0].matchId, result.record.matchId);
  assert.equal(result.record.setup.rivalName, prepared.draft.rivalName);
  assert(result.record.attempts.some(attempt => attempt.inputs.some(input => input.move)), 'settled replay contains the manual movement');
  assert.equal(envelope(liveSave).interrupted, null);
  assert.equal(liveDelta.draft, null);

  await reward.getByRole('button', { name: 'Вернуться в карьеру' }).click();
  await page.getByTestId('slice-nav-home').waitFor();
  await page.reload();
  await seq(2);
  await page.getByTestId('unified-result').waitFor();
  const reopened = await persisted(page);
  assert.deepEqual(reopened, liveSave);
  await layout(page, 'returning Home');
  await shot(page, '09-return-ru-320');
  await page.setViewportSize({ width: 393, height: 852 });
  await layout(page, 'returning Home RU 393');
  await page.getByRole('link', { name: 'English' }).click();
  await seq(2);
  await page.setViewportSize({ width: 320, height: 740 });
  await layout(page, 'returning Home EN 320');
  assert.equal(await page.getByTestId('unified-result').getAttribute('data-source'), 'live');
  assert.deepEqual(await localKeys(page), ordinaryKeys);
  assert.deepEqual(await persisted(page, wave8DB), oldSave);
  assert.deepEqual(await page.evaluate(() => window.__errors), []);

  report.journey = {
    trainingEffort: 12, canonicalOpponent: first.last.match.opponentName,
    canonicalScore: first.last.match.finalScore, equipped: liveDelta.archive.equipped, visualLoadout: appearance,
    completedAttemptsBeforeReload: interrupted.checkpoint.attempts.length, liveOpponent: result.record.setup.rivalName,
    liveScore: result.record.outcome.finalScore, liveCashCents: result.receipt.cashCents, liveXP: result.receipt.xp,
    liveClaim: liveSave.claims[0].state, careerSequence: liveDelta.matchSeq, ordinaryAndWave8SaveParity: true,
  };
  if (OUT) save('journey.json', { ...report, captureElapsedMs: captures });
  console.log(JSON.stringify(report));
} finally {
  await ctx.close();
  if (video) await video.saveAs(join(OUT, 'journey.webm'));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
