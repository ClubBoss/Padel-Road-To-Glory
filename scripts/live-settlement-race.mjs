// Real multi-tab proofs in Chromium (pages of one browser context share IndexedDB and localStorage).
//   node scripts/live-settlement-race.mjs            ROUNDS=60 by default
// Needs Playwright (PADEL_BROWSER_ROOT or a global install) and esbuild (repo devDependency via vite).
//
// Invariant for every round of every settle scenario, checked on the CAREER SAVE (not just the claim):
//   exactly one settlement of the slot (matchSeq advanced once, one ledger entry) after reconciliation, and the claim row agrees
//   with which writer won ('applied' for live, 'superseded' for a legacy Auto write).
import http from 'node:http';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import path from 'node:path';

const require = createRequire(process.env.PADEL_BROWSER_ROOT ? path.join(process.env.PADEL_BROWSER_ROOT, 'package.json') : import.meta.url);
const browserName = process.env.BROWSER ?? 'chromium';
const browserType = require('playwright')[browserName];
const ROUNDS = Number(process.env.ROUNDS ?? 60);
const ONLY = process.env.ONLY;

const bundle = (await build({ entryPoints: ['scripts/live-settlement-harness.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', logLevel: 'error',
  // Plain esbuild has no Vite env: the harness is a non-DEV build (the court setup it imports reads the flag on load).
  define: { 'import.meta.env.DEV': 'false' } })).outputFiles[0].text;
const server = http.createServer((req, res) => {
  if (req.url === '/app.js') { res.setHeader('content-type', 'text/javascript'); res.end(bundle); return; }
  res.setHeader('content-type', 'text/html'); res.end('<!doctype html><title>race</title><script src="/app.js"></script>');
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await browserType.launch();
const report = [];
let failed = false;
const call = (page, fn, ...args) => page.evaluate(([f, a]) => window.H[f](...a), [fn, args]);

async function pages(withLocks) {
  const ctx = await browser.newContext();
  if (!withLocks) await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'locks', { value: undefined, configurable: true }); });
  const errors = [];
  const open = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(String(e))); await p.goto(url); return p; };
  return { ctx, open, errors };
}

/** kind: 'live-live' | 'live-legacy' | 'live-legacy-stale' | 'tab-killed' */
async function scenario(name, withLocks, kind) {
  const { ctx, open, errors } = await pages(withLocks);
  const a = await open(); let b = await open(); const c = await open();
  const lockKinds = [await call(a, 'locks'), await call(b, 'locks')];
  const row = { scenario: name, webLocks: lockKinds, rounds: ROUNDS, liveWon: 0, autoWon: 0, notExactlyOneSettlement: 0, claimDisagrees: 0, liveToldAppliedButLost: 0, statuses: {} };
  for (let i = 0; i < ROUNDS; i += 1) {
    const id = `${name}${i}`;
    await call(a, 'init', id);
    const t0 = Date.now() + 250;
    let results;
    if (kind === 'tab-killed') {
      // Page A claims, then stalls before the career write and is closed mid-apply; page B then reconciles.
      const doomed = await ctx.newPage(); await doomed.goto(url);
      const pending = call(doomed, 'live', id, 0, t0, 5000).catch(() => ({ status: 'killed' }));
      await new Promise(r => setTimeout(r, 450));
      await doomed.close();
      results = [await pending];
    } else if (kind === 'live-live') {
      results = await Promise.all([call(a, 'live', id, 0, t0), call(b, 'live', id, 777, t0)]);
    } else {
      results = await Promise.all([call(a, 'live', id, 0, t0), call(b, kind === 'live-legacy' ? 'legacy' : 'legacyStale', id, t0)]);
    }
    for (const r of results) row.statuses[r.status] = (row.statuses[r.status] ?? 0) + 1;
    // Later startup: both remaining tabs reconcile at once (exactly one may win each lease).
    await Promise.all([call(b, 'reconcile', id, 'rb'), call(c, 'reconcile', id, 'rc')]);
    const career = await call(c, 'career', id); const claim = await call(c, 'claim', id);
    const ok = career.matchSeq === 1 && career.ledger.length === 1;
    if (!ok) row.notExactlyOneSettlement += 1;
    const src = career.ledger[0]?.source;
    if (src === 'live') row.liveWon += 1; else if (src === 'auto') row.autoWon += 1;
    if (results.some(x => x.status === 'applied') && src !== 'live') row.liveToldAppliedButLost += 1;
    const expectedClaim = src === 'live' ? 'applied' : 'superseded';
    if (claim !== expectedClaim) row.claimDisagrees += 1;
  }
  row.pageErrors = errors.length;
  if (row.notExactlyOneSettlement || row.claimDisagrees || errors.length) failed = true;
  report.push(row);
  await ctx.close();
}

if (ONLY !== 'authority') {
  for (const withLocks of [true, false]) {
    const tag = withLocks ? 'locks' : 'nolocks';
    await scenario(`livelive-${tag}`, withLocks, 'live-live');
    await scenario(`livelegacy-${tag}`, withLocks, 'live-legacy');
    await scenario(`livestale-${tag}`, withLocks, 'live-legacy-stale');
  }
  await scenario('tabkilled-nolocks', false, 'tab-killed');
}

// Shared career-write authority (IndexedDB): all writers adopt, then with a non-adopting stale writer present.
async function authorityScenario(name, rogue) {
  const { ctx, open, errors } = await pages(true);
  const a = await open(), b = await open(), c = await open();
  const row = { scenario: name, mechanism: 'IndexedDB career authority + claims in one transaction', rounds: ROUNDS, notExactlyOneSettlement: 0, liveToldAppliedButLost: 0,
    otherMutationsLost: 0, mirrorMismatchAfterSync: 0, mirrorRepairedRounds: 0, staleRetries: 0, liveWon: 0, autoWon: 0 };
  for (let i = 0; i < ROUNDS; i += 1) {
    const id = `${name}${i}`; await call(a, 'aInit', id);
    const t0 = Date.now() + 250;
    const jobs = [call(a, 'aLive', id, 0, t0), call(c, 'aOther', id, t0, 3)];
    jobs.push(rogue ? call(b, 'aRogue', id, t0) : call(b, 'aAuto', id, t0));
    if (!rogue) jobs.push(call(b, 'aOther', id, t0, 3));
    const [live, other, third, other2] = await Promise.all(jobs);
    const repaired = await call(c, 'aSync', id);
    if (repaired === 'repaired') row.mirrorRepairedRounds += 1;
    const f = await call(c, 'aFinal', id);
    const okOthers = other.ok + (other2?.ok ?? 0);
    row.staleRetries += other.retries + (other2?.retries ?? 0) + (third?.retries ?? 0);
    if (f.authority.matchSeq !== 1 || f.authority.ledger.length !== 1) row.notExactlyOneSettlement += 1;
    const src = f.authority.ledger[0]?.source;
    if (src === 'live') row.liveWon += 1; else row.autoWon += 1;
    if (live.status === 'applied' && src !== 'live') row.liveToldAppliedButLost += 1;
    if (f.authority.counter !== okOthers) row.otherMutationsLost += 1;
    if (JSON.stringify(f.mirror) !== JSON.stringify(f.authority)) row.mirrorMismatchAfterSync += 1;
  }
  row.pageErrors = errors.length;
  if (row.notExactlyOneSettlement || row.liveToldAppliedButLost || row.otherMutationsLost || row.mirrorMismatchAfterSync || errors.length) failed = true;
  report.push(row); await ctx.close();
}
{
  const { ctx, open, errors } = await pages(false);
  const page = await open();
  const probes = await call(page, 'authorityProbes');
  if (!Object.values(probes).every(Boolean) || errors.length) failed = true;
  report.push({ scenario: 'authority-recovery-probes', ...probes, pageErrors: errors.length });
  await ctx.close();
}
await authorityScenario('authority-all-adopt', false);
await authorityScenario('authority-with-rogue', true);

// Control: revision recheck only. This is the mechanism that is NOT sufficient.
if (ONLY !== 'authority') {
  const { ctx, open } = await pages(false); const a = await open(); const b = await open();
  let both = 0;
  for (let i = 0; i < ROUNDS; i += 1) {
    const id = 'naive' + i; const t0 = Date.now() + 250;
    const rs = await Promise.all([call(a, 'naive', id, 0, t0), call(b, 'naive', id, 777, t0)]);
    if (rs.every(r => r.status === 'applied')) both += 1;
  }
  report.push({ scenario: 'control-revision-recheck-only', rounds: ROUNDS, roundsWhereBothTabsBelievedTheySettled: both });
  await ctx.close();
}
{
  const ctx = await browser.newContext(); const p = await ctx.newPage(); await p.goto(url);
  const costs = await call(p, 'replayCost', 20); costs.sort((x, y) => x - y);
  report.push({ replayCostMs: { n: costs.length, median: costs[costs.length >> 1], p95: costs[Math.floor(costs.length * 0.95)], max: costs.at(-1) } });
}
await browser.close(); server.close();
const evidence = process.env.CANDIDATE_SHA ? { sha: process.env.CANDIDATE_SHA, browser: browserName, report } : report;
console.log(JSON.stringify(evidence, null, 1));
if (failed) { console.error('RACE PROOF FAILED'); process.exit(1); }
