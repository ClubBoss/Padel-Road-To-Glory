import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { build } from 'esbuild';

const { LAN_URL, CANDIDATE_SHA, PADEL_BROWSER_ROOT, OUT } = process.env;
assert(LAN_URL && CANDIDATE_SHA && PADEL_BROWSER_ROOT && OUT);
const base = new URL(LAN_URL);
assert.equal(base.protocol, 'http:');
const { chromium } = createRequire(join(PADEL_BROWSER_ROOT, 'package.json'))('playwright');
const knownNow = 1796800400000;
const realKey = 'padel_road_to_glory_experiment_bplus_hybrid_art_v1';
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import { CandidateCareer } from './src/experimental/liveSettlement/candidateCareer';
    import { CANDIDATE_DB } from './src/experimental/liveSettlement/candidateSave';
    import { IdbAuthority } from './src/experimental/liveSettlement/authority';
    import { preparedLiveSetup } from './src/experimental/liveSettlement/deltaAdapter';
    import { playLiveSet } from './src/experimental/liveSettlement/driver';
    const authority = new IdbAuthority(CANDIDATE_DB);
    const career = new CandidateCareer(authority);
    window.probe = { career, authority, record: async () => {
      const snapshot = await career.open();
      return { reservation: snapshot.save.reservation, record: playLiveSet(preparedLiveSetup(snapshot.save.delta), undefined, 'idle') };
    }};
  ` }, bundle: true, write: false, format: 'iife', target: 'es2022',
});

const browser = await chromium.launch();
try {
  const stamp = await (await fetch(new URL('/candidate.txt', base))).text();
  assert(stamp.includes('sha=' + CANDIDATE_SHA));
  const entry = stamp.match(/entry=(assets\/index-[A-Za-z0-9_-]+\.js)/)?.[1];
  assert(entry);
  assert((await (await fetch(base)).text()).includes(entry));
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  // Reuse PR87's test-only accelerated rAF for the full court path.
  const accelerateCourt = () => {
    if (!new URLSearchParams(location.search).has('liveCareer')) return;
    const request = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => request(t => callback(t * 4));
  };
  await context.addInitScript(accelerateCourt);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  const page = await context.newPage();
  await page.clock.setFixedTime(knownNow);
  await page.goto(base.href);
  assert.deepEqual(await page.evaluate(() => [window.isSecureContext, Boolean(navigator.locks)]), [false, false]);
  await page.getByTestId('v10e-home-play').click();
  await page.locator('[data-testid="integrated-match-stage"][data-pack-ready="true"]').waitFor({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Result', exact: true }).first().click();
  await page.getByTestId('delta-result-scene').waitFor();
  // Wait for the real storage backend to be discoverable after the canonical write.
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(db => db.name));
  const baselineRaw = await page.evaluate(key => localStorage.getItem(key), realKey);
  assert(baselineRaw);
  assert(databases.includes('padel-career-write-locks'));
  assert(!databases.includes('padel_wave2_disposable_v1'));

  const url = new URL('/?liveCareer=1', base).href;
  await page.goto(url);
  await page.getByRole('button', { name: 'Prepare club set' }).click();
  await page.getByRole('button', { name: 'Play this set live' }).click();
  await page.getByTestId('live-practice-court').waitFor();
  await page.addScriptTag({ content: outputFiles[0].text });
  const deadline = Date.now() + 45_000;
  let attempts = 0;
  while (!attempts && Date.now() < deadline) {
    attempts = await page.evaluate(async () => (await window.probe.career.open()).save.interrupted?.checkpoint.attempts.length ?? 0);
    if (!attempts) await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert(attempts, 'court did not save a completed serve attempt');
  await page.reload();
  await page.getByRole('button', { name: 'Resume live set' }).waitFor();
  await page.addScriptTag({ content: outputFiles[0].text });
  const { record, reservation } = await page.evaluate(() => window.probe.record());
  const staged = await page.evaluate(async record => {
    const career = window.probe.career;
    const current = await career.open();
    // Verify a real browser-captured attempt is a prefix of the independently replayable Auto set.
    const checkpoint = current.save.interrupted.checkpoint;
    if (JSON.stringify(checkpoint.attempts) !== JSON.stringify(record.attempts.slice(0, checkpoint.attempts.length))) return 'trace mismatched';
    return career.write(current, { type: 'checkpoint',
      checkpoint: { slot: record.slot, setupDigest: record.setupDigest, attempts: record.attempts }, finished: record });
  }, record);
  assert.equal(staged, 'applied');
  await page.reload();
  await page.getByRole('button', { name: 'Recover live result' }).waitFor();
  const second = await context.newPage();
  await second.clock.setFixedTime(knownNow);
  await second.goto(url);
  await second.addScriptTag({ content: outputFiles[0].text });
  // Recover across two tabs. One transaction may apply the set.
  const [, race] = await Promise.all([
    page.getByRole('button', { name: 'Recover live result' }).click(),
    second.evaluate(({ record, reservation }) => window.probe.career.settle(record, reservation), { record, reservation }),
  ]);
  assert(['applied', 'duplicate'].includes(race.status));
  await page.getByTestId('candidate-result').waitFor();
  assert.equal(await page.getByTestId('candidate-seq').textContent(), '1');
  assert.equal(await page.evaluate(key => localStorage.getItem(key), realKey), baselineRaw);
  const active = await second.evaluate(async slot => {
    const { row, save } = await window.probe.career.open();
    return { rev: row.rev, seq: save.delta.matchSeq, result: save.result.source, claim: (await window.probe.authority.claim(slot)).state };
  }, record.slot);
  assert.deepEqual({ seq: active.seq, result: active.result, claim: active.claim }, { seq: 1, result: 'live', claim: 'applied' });

  await page.getByRole('button', { name: 'Reset test career' }).click();
  await page.getByRole('button', { name: 'Confirm disposable reset' }).click();
  await page.waitForFunction(() => document.querySelector('[data-testid=candidate-seq]')?.textContent === '0');
  assert.equal((await second.evaluate(({ record, reservation }) => window.probe.career.settle(record, reservation), { record, reservation })).status, 'orphaned');
  console.log('Two-tab recovery, canonical-save isolation and reset fence verified');
  await context.close();

  // Resume a genuine record at the final serve. The shipped court plays and settles that serve.
  const fullContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await fullContext.addInitScript(accelerateCourt);
  const full = await fullContext.newPage();
  full.on('pageerror', error => errors.push(error.message));
  await full.clock.setFixedTime(knownNow + 16);
  await full.goto(url);
  await full.getByRole('button', { name: 'Prepare club set' }).click();
  await full.getByRole('button', { name: 'Play this set live' }).waitFor();
  await full.addScriptTag({ content: outputFiles[0].text });
  const expected = await full.evaluate(async () => {
    const { record } = await window.probe.record();
    const current = await window.probe.career.open();
    const saved = await window.probe.career.write(current, { type: 'checkpoint',
      checkpoint: { slot: record.slot, setupDigest: record.setupDigest, attempts: record.attempts.slice(0, -1) } });
    return { saved, matchId: record.matchId };
  });
  assert.equal(expected.saved, 'applied');
  await full.reload();
  await full.getByRole('button', { name: 'Resume live set' }).click();
  try {
    await full.getByTestId('live-set-result').waitFor({ timeout: 60_000 });
    await full.getByText('Result saved. Return to the test career.').waitFor();
  } catch (error) {
    await full.screenshot({ path: join(OUT, 'lan-full-court-failure.png') });
    console.error(await full.locator('.live-practice').innerText());
    throw error;
  }
  await full.getByRole('link', { name: 'Back to club' }).click();
  await full.getByTestId('candidate-result').waitFor();
  await full.addScriptTag({ content: outputFiles[0].text });
  const completeCourt = await full.evaluate(async () => {
    const { save } = await window.probe.career.open();
    return { source: save.result.source, matchId: save.result.receipt.matchId, score: save.result.record.outcome.finalScore };
  });
  assert.equal(completeCourt.source, 'live');
  assert.equal(completeCourt.matchId, expected.matchId);
  console.log('Shipped court resumed a verified checkpoint and settled its last serve');
  assert.equal(await full.getByTestId('candidate-seq').textContent(), '1');
  assert.equal(await full.evaluate(key => localStorage.getItem(key), realKey), null);
  assert.deepEqual(errors, []);
  await writeFile(join(OUT, 'private-lan.json'), JSON.stringify({
    sha: CANDIDATE_SHA, entry, browser: browser.version(), host: 'LAN IP, plain HTTP', webLocks: false,
    lockDatabase: 'padel-career-write-locks', canonicalSaveIsolated: true, attemptsBeforeReload: attempts,
    seededFinishForRecoveryRace: true, resumedFromPenultimateServe: true, completeCourt, courtTestRafScale: 4, matchId: record.matchId, score: record.outcome.finalScore, recovery: active, resetFence: true,
  }, null, 2));
} finally { await browser.close(); }
