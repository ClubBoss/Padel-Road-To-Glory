// Real two-tab race proof in Chromium (two pages of one browser context share IndexedDB and localStorage).
//   node scripts/live-settlement-race.mjs            ROUNDS=60 by default
// Needs Playwright (PADEL_BROWSER_ROOT or a global install) and esbuild (repo devDependency via vite).
import http from 'node:http';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import path from 'node:path';

const require = createRequire(process.env.PADEL_BROWSER_ROOT ? path.join(process.env.PADEL_BROWSER_ROOT, 'package.json') : import.meta.url);
const { chromium } = require('playwright');
const ROUNDS = Number(process.env.ROUNDS ?? 60);

const bundle = (await build({ entryPoints: ['scripts/live-settlement-harness.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', logLevel: 'error' })).outputFiles[0].text;
const server = http.createServer((req, res) => {
  if (req.url === '/app.js') { res.setHeader('content-type', 'text/javascript'); res.end(bundle); return; }
  res.setHeader('content-type', 'text/html'); res.end('<!doctype html><title>race</title><script src="/app.js"></script>');
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const report = [];
let failed = false;

async function scenario(name, withLocks, kind, same) {
  const ctx = await browser.newContext();
  if (!withLocks) await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'locks', { value: undefined, configurable: true }); });
  const [a, b] = [await ctx.newPage(), await ctx.newPage()];
  const errors = [];
  for (const p of [a, b]) { p.on('pageerror', e => errors.push(String(e))); await p.goto(url); }
  const lockKinds = [await a.evaluate(() => window.H.locks()), await b.evaluate(() => window.H.locks())];
  const tally = { applied: 0, duplicate: 0, conflict: 0, stale: 0, other: 0 };
  let appliedCareerEntries = 0, rounds = 0, lost = 0, doubleApplied = 0;
  for (let i = 0; i < ROUNDS; i += 1) {
    const slot = `race:${name}:${i}`;
    const t0 = Date.now() + 250;
    const [ra, rb] = await Promise.all([a.evaluate(([k, s, salt, t]) => window.H[k](s, salt, t), [kind, slot, 0, t0]), b.evaluate(([k, s, salt, t]) => window.H[k](s, salt, t), [kind, slot, same ? 0 : 777, t0])]);
    const career = await a.evaluate(s => window.H.career(s), slot);
    for (const r of [ra, rb]) tally[r.status in tally ? r.status : 'other'] += 1;
    appliedCareerEntries += career.length; rounds += 1;
    const winners = [ra, rb].filter(r => r.status === 'applied');
    if (winners.length !== 1) doubleApplied += 1;
    if (career.length !== 1) lost += 1;
    if (kind === 'settle' && (career.length !== 1 || winners.length !== 1 || !career.includes(winners[0]?.matchId))) failed = true;
  }
  if (kind === 'settle' && errors.length) failed = true;
  report.push({ scenario: name, mechanism: kind === 'settle' ? 'IndexedDB atomic claim' : 'revision recheck only (control)', webLocks: lockKinds, rounds, tally,
    roundsWithNotExactlyOneWinner: doubleApplied, roundsWithNotExactlyOneCareerWrite: lost, pageErrors: errors.length });
  await ctx.close();
}

for (const withLocks of [true, false]) {
  const tag = withLocks ? 'locks' : 'nolocks';
  await scenario(`duplicate-${tag}`, withLocks, 'settle', true);
  await scenario(`distinct-same-base-${tag}`, withLocks, 'settle', false);
}
await scenario('control-distinct-naive-nolocks', false, 'naive', false);
// Replay cost in the browser engine.
const ctx = await browser.newContext(); const p = await ctx.newPage(); await p.goto(url);
const costs = await p.evaluate(() => window.H.replayCost(20));
costs.sort((x, y) => x - y);
report.push({ replayCostMs: { n: costs.length, median: costs[costs.length >> 1], p95: costs[Math.floor(costs.length * 0.95)], max: costs.at(-1) } });
await browser.close(); server.close();
console.log(JSON.stringify(report, null, 1));
if (failed) { console.error('RACE PROOF FAILED'); process.exit(1); }
