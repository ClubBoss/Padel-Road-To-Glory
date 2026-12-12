// Career -> live set -> result -> exactly one settlement, through the REAL UI (/practice/live?entry=career) in Chromium.
//   bun run build && node --import tsx scripts/qa/live-journey.mjs
// Env: PADEL_BROWSER_ROOT (Playwright install, default: global), DIST (default dist), OUT (json report), SPEED (frame-time multiplier, default 4),
//      BROWSER (default chromium), ONLY (scenario name).
// Disposable state only: a synthetic B+ career is written to a fresh browser profile; the settlement authority is a SEPARATE
// IndexedDB database in the same origin; the real career save key is checked byte-for-byte unchanged. REWARDS_ENABLED stays false.
// Time is compressed by scaling requestAnimationFrame timestamps (the kernel steps at a fixed 1/60 s, so outcomes are unchanged);
// this is NOT a normal-speed or device measurement.
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { createReadStream, existsSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { careerVariant } from '../../src/experimental/v8c/variant.ts';
import { syntheticCareer, playJourneySet } from '../../src/experimental/liveSettlement/journey.ts';

const require = createRequire(process.env.PADEL_BROWSER_ROOT ? path.join(process.env.PADEL_BROWSER_ROOT, 'package.json') : import.meta.url);
const pw = require('playwright');
const SPEED = Number(process.env.SPEED ?? 4);
const dist = path.resolve(process.env.DIST ?? 'dist');
if (!existsSync(path.join(dist, 'index.html'))) throw new Error('Build the candidate first: dist/index.html is missing');
const BASE = 1796800400000;
const SAVE_KEY = careerVariant('?sportfirst=bplus-sport-hybrid-art').key;
const PLAN = ['balanced', 'net_pressure', 'patient_defense'];

const harness = (await build({ entryPoints: ['scripts/live-journey-harness.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', logLevel: 'error' })).outputFiles[0].text;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (pathname === '/__journey/app.js') { res.setHeader('content-type', 'text/javascript'); res.end(harness); return; }
  if (pathname === '/__journey/harness.html') { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><title>journey</title><script src="/__journey/app.js"></script>'); return; }
  let f = path.join(dist, pathname);
  if ((f !== dist && !f.startsWith(dist + path.sep)) || !existsSync(f) || statSync(f).isDirectory()) f = path.join(dist, 'index.html');
  res.setHeader('content-type', types[path.extname(f)] ?? 'application/octet-stream');
  createReadStream(f).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await pw[process.env.BROWSER ?? 'chromium'].launch();
const report = { sha: process.env.CANDIDATE_SHA ?? null, browser: browser.version(), speed: SPEED, scenarios: [] };
let failed = false;

const SCENARIOS = [
  { name: 'auto-win', index: 0, style: 'auto', expect: 'near' },
  { name: 'auto-loss-reload-mid-match', index: 1, style: 'auto', expect: 'far', reloadMid: true },
  { name: 'assisted-touch', index: 2, style: 'assisted' },
].filter(s => !process.env.ONLY || s.name === process.env.ONLY);

async function scenario(s) {
  const plan = PLAN[s.index % 3];
  const career = syntheticCareer(BASE + s.index * 1000, { plan });
  const row = { scenario: s.name, style: s.style, plan, createdAtMs: career.createdAtMs, checks: {} };
  const check = (name, cond, detail) => { row.checks[name] = Boolean(cond); if (!cond) { row.failure ??= { name, detail }; } };
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-US' });
  await ctx.addInitScript(([key, raw, speed]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    if (speed !== 1) { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => raf(t => cb(t * speed)); }
  }, [SAVE_KEY, career.rawDelta, SPEED]);
  const errors = [];
  const open = async url => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200))); await p.goto(base + url); return p; };
  const record = page => page.getByTestId('live-practice-proof').evaluate(el => el.dataset.record ?? null);
  const url = `/practice/live?entry=career&proof=1&pace=1.25&plan=${plan}&sportfirst=bplus-sport-hybrid-art&lang=en`;
  const touching = { on: true };
  async function assist(page) {
    const cdp = await ctx.newCDPSession(page);
    const box = await page.getByTestId('live-practice-court').boundingBox();
    const left = { x: Math.round(box.x + box.width * 0.3), y: Math.round(box.y + box.height * 0.74), id: 1 };
    const right = { x: Math.round(box.x + box.width * 0.82), y: Math.round(box.y + box.height * 0.74), id: 2 };
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }).catch(() => {});
    let flip = 1;
    while (touching.on) {
      await send('touchStart', [left, right]);
      await send('touchMove', [{ ...left, x: left.x + 40 * flip }, { ...right, x: right.x - 25 * flip, y: right.y - 60 }]);
      await page.waitForTimeout(160);
      await send('touchEnd', []);
      flip = -flip;
      await page.waitForTimeout(260);
    }
  }
  try {
    let page = await open(url);
    await page.locator('main.live-practice[data-phase="ready"], main.live-practice[data-phase="live"]').waitFor({ timeout: 30000 });
    check('ui-shows-exhibition-not-career-rewards', await page.locator('.live-practice-exhibition').count() === 1);
    if (s.reloadMid) {
      await page.waitForFunction(() => /^[1-9]/.test(document.querySelector('.live-practice-score, .live-practice-set')?.textContent ?? '') || true, null, { timeout: 5000 });
      await page.waitForTimeout(6000 / Math.max(1, SPEED / 2));
      check('no-record-while-set-unfinished', (await record(page)) === null);
      await page.reload();
      await page.locator('main.live-practice[data-phase="ready"], main.live-practice[data-phase="live"]').waitFor({ timeout: 30000 });
      check('mid-match-reload-keeps-career-save', await page.evaluate(k => localStorage.getItem(k), SAVE_KEY) === career.rawDelta);
      check('mid-match-reload-restarts-set-without-settlement', (await record(page)) === null);
    }
    const driver = s.style === 'assisted' ? assist(page) : Promise.resolve();
    await page.waitForFunction(() => document.querySelector('[data-testid=live-practice-proof]')?.dataset.record, null, { timeout: 420000, polling: 500 });
    touching.on = false; await driver;
    const rawRecord = await record(page);
    const rec = JSON.parse(rawRecord);
    const headless = playJourneySet(career.setup, 'auto', 0);
    row.uiOutcome = { winner: rec.outcome.winner, score: rec.outcome.finalScore, attempts: rec.attempts.length, inputs: rec.attempts.reduce((n, a) => n + a.inputs.length, 0), matchId: rec.matchId };
    check('ui-record-is-recorder-minted', rec.schema === 'padel.live-match' && rec.setup.seed === career.setup.seed && rec.kernelVersion === 'live-kernel-2');
    if (s.style === 'auto') {
      check('auto-has-no-inputs', row.uiOutcome.inputs === 0);
      check('ui-auto-equals-headless-replay-matchId', rec.matchId === headless.matchId, { ui: rec.matchId, headless: headless.matchId });
    } else check('assisted-produced-real-inputs', row.uiOutcome.inputs > 0);
    if (s.expect) check('expected-result', rec.outcome.winner === s.expect, rec.outcome.winner);
    const hudText = (await page.getByTestId('live-set-result').innerText().catch(() => '')) || '';
    row.hud = hudText.replace(/\s+/g, ' ').trim();
    check('hud-announces-a-result', hudText.length > 0);
    check('ui-never-wrote-career-save', await page.evaluate(k => localStorage.getItem(k), SAVE_KEY) === career.rawDelta);
    const keysAfterPlay = await page.evaluate(() => Object.keys(localStorage).sort());
    check('ui-wrote-no-live-or-authority-keys', !keysAfterPlay.some(k => /acareer|journey|settlement/.test(k)), keysAfterPlay);
    await page.close();

    // Settlement journey on the same origin: authority is IndexedDB, as in production design.
    const a = await open('/__journey/harness.html');
    const b = await open('/__journey/harness.html');
    const H = (p, fn, ...args) => p.evaluate(([f, x]) => window.H[f](...x), [fn, args]);
    check('rewards-flag-off', (await a.evaluate(() => window.H.rewardsEnabled)) === false);
    await H(a, 'adopt', career.model);
    const staleView = await H(b, 'state', career.identity);               // tab B keeps the pre-match revision
    const verified = await H(a, 'verify', rec);
    check('browser-replay-verifies-ui-record', verified.ok && verified.winner === rec.outcome.winner);
    await H(a, 'stage', rec);                                              // app persisted the record, then the tab dies before settling
    await a.close();
    const a2 = await open('/__journey/harness.html');                     // reload: pending record survives
    check('pending-record-survives-reload', await H(a2, 'hasPending'));
    const settled = await H(a2, 'settlePending');
    check('exactly-one-settlement-applied', settled.status === 'applied', settled);
    const afterOne = await H(a2, 'state', career.identity);
    check('career-advanced-one-slot-with-single-live-receipt', afterOne.save.matchSeq === career.setup.seq && afterOne.save.ledger.length === 1 && afterOne.save.ledger[0].source === 'live' && afterOne.save.ledger[0].matchId === rec.matchId, afterOne);
    check('claim-applied', (await H(a2, 'claim', rec.slot)) === 'applied');
    check('pending-cleared-after-final-status', !(await H(a2, 'hasPending')));
    // Second reload and a double delivery of the same record: duplicate, never a second receipt.
    await a2.reload();
    const again = await H(a2, 'settleRaw', rec);
    check('reload-redelivery-is-duplicate', again.status === 'duplicate' && again.applied === true, again);
    // A rematch of the same slot (other result/inputs) is refused.
    const rematch = playJourneySet(career.setup, s.style === 'auto' ? 'assisted' : 'auto', 0);
    const second = await H(a2, 'settleRaw', rematch);
    check('rematch-of-settled-slot-never-settles-twice', ['conflict', 'superseded'].includes(second.status) && rematch.matchId !== rec.matchId, second);
    // Stale writer: tab B still holds the pre-match revision and tries to write its old snapshot.
    const staleWrite = await H(b, 'staleCommit', career.identity, staleView.rev, staleView.save);
    check('stale-writer-fails-closed', staleWrite.ok === false && staleWrite.reason === 'stale', staleWrite);
    const afterStale = await H(a2, 'state', career.identity);
    check('stale-writer-did-not-overwrite', afterStale.save.ledger.length === 1 && afterStale.save.counter === undefined && afterStale.rev === afterOne.rev, afterStale);
    // The same stale tab recovers by re-applying its semantic change on fresh state.
    const bump = await H(b, 'autoBump', career.identity);
    const afterBump = await H(a2, 'state', career.identity);
    check('stale-writer-retry-keeps-settlement', bump.ok && afterBump.save.counter === 1 && afterBump.save.ledger.length === 1, afterBump);
    // Mirror: cleared storage and a rogue non-adopting writer are repaired from the authority.
    await H(a2, 'clearMirror', career.identity);
    check('cleared-mirror-repaired', (await H(a2, 'sync', career.identity)) === 'repaired');
    await H(a2, 'clobberMirror', career.identity, JSON.stringify(career.model));
    check('clobbered-mirror-repaired', (await H(a2, 'sync', career.identity)) === 'repaired' && JSON.parse(await H(a2, 'mirror', career.identity)).ledger.length === 1);
    // Auto settled the slot first through the authority on a second disposable career: live must be superseded.
    const rival = syntheticCareer(BASE + 50000 + s.index * 1000, { plan });
    const rivalRecord = playJourneySet(rival.setup, 'auto', 0);
    await H(a2, 'adopt', rival.model);
    await H(a2, 'autoSettleSlot', rival.identity, rival.setup.seq);
    const lost = await H(a2, 'settleRaw', rivalRecord);
    const rivalState = await H(a2, 'state', rival.identity);
    check('auto-first-then-live-is-superseded-single-receipt', lost.status === 'superseded' && rivalState.save.ledger.length === 1 && rivalState.save.ledger[0].source === 'auto', { lost, rivalState });
    check('real-career-save-untouched-by-whole-journey', (await a2.evaluate(k => localStorage.getItem(k), SAVE_KEY)) === career.rawDelta);
    check('no-page-errors', errors.length === 0, errors);
  } catch (e) {
    row.checks.completed = false; row.failure ??= { name: 'exception', detail: String(e?.stack ?? e).split('\n').slice(0, 4).join(' | ') };
  } finally {
    touching.on = false;
    await ctx.close();
  }
  row.pass = Object.values(row.checks).every(Boolean) && row.checks.completed !== false;
  failed ||= !row.pass;
  report.scenarios.push(row);
  console.log(`${row.pass ? 'PASS' : 'FAIL'} ${s.name} ${JSON.stringify(row.uiOutcome ?? {})}${row.failure ? ' ' + JSON.stringify(row.failure) : ''}`);
}

for (const s of SCENARIOS) await scenario(s);
await browser.close();
server.close();
report.pass = !failed;
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, scenarios: report.scenarios.map(s => ({ name: s.scenario, pass: s.pass, checks: Object.keys(s.checks).length })) }));
process.exit(failed ? 1 : 0);
