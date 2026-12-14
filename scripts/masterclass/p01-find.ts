// P0.1: find over-budget (> LIMITS.maxTicksPerAttempt) points under the recorded Auto harness and run them unbounded to see if/when they end.
// Usage: tsx scripts/masterclass/p01-find.ts <stage> <pair> <tag> <N> [fat|nofat]
import { writeFileSync, mkdirSync } from 'node:fs';
import { stageSetup, withAthletes, KERNEL, LIMITS, type StageId, type Styles } from './lib';
import { LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import { PHYSICAL_POWER_V1_SCALE } from '../../src/experimental/livePractice/sportingSetup';
const stage = process.argv[2] as StageId, pair = process.argv[3]!, tag = process.argv[4]!, N = +process.argv[5]!, fat = process.argv[6] ?? 'fat';
KERNEL.fatigue = fat !== 'nofat';
const PAIRS: Record<string, Styles> = { 'bal-bal': { near: 'balanced', far: 'balanced' }, 'att-att': { near: 'attacking', far: 'attacking' }, 'def-def': { near: 'defensive', far: 'defensive' },
  'att-def': { near: 'attacking', far: 'defensive' }, 'def-att': { near: 'defensive', far: 'attacking' }, 'att-bal': { near: 'attacking', far: 'balanced' }, 'bal-att': { near: 'balanced', far: 'attacking' },
  'def-bal': { near: 'defensive', far: 'balanced' }, 'bal-def': { near: 'balanced', far: 'defensive' } };
const base = stageSetup(stage).setup;
const HARD = 60 * 3600; // one hour of simulated play per point: a safety net for this measurement only
const out: any[] = []; let sets = 0, setsWithOver = 0; const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const setup = withAthletes(base, `#${tag}${i}`, undefined, undefined, PAIRS[pair]);
  const rec = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE);
  let g = 0, flagged = false; sets++;
  while (!rec.finished && g++ < 500) {
    const p = rec.newPoint(); const idx = rec.attempts.length;
    for (let t = 0; t < HARD && !p.result; t++) { p.step(null, null, undefined); if (t === LIMITS.maxTicksPerAttempt - 1 && !p.result) flagged = true; }
    if (flagged || !p.result) { setsWithOver++; out.push({ stage, pair, tag, i, idx, ticks: p.tick, done: !!p.result, hits: p.hits, seed: p.seed, result: p.result ?? null, serve: p.serve, scoredBefore: rec.set.history.length }); break; }
    rec.complete(p);
  }
}
mkdirSync('out-masterclass', { recursive: true });
writeFileSync(`out-masterclass/p01-over-${stage}-${pair}-${tag}-${fat}.json`, JSON.stringify({ stage, pair, tag, N, fat, sets, setsWithOver, over: out }, null, 1));
console.log(stage, pair, tag, fat, 'sets', sets, 'over', setsWithOver, out.map(o => `${o.i}:${o.ticks}${o.done ? '' : '!'}`).join(' '), 'sec', ((Date.now() - t0) / 1000).toFixed(0));
