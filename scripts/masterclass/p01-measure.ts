// P0.1 measurement: every over-budget seed found (r + held-out h) completed under live-limits-3, versus the legacy policy.
// Reports CPU (ms), heap delta, record size, verification cost, and checks the legacy/v3 equivalence on ordinary sets. Usage: tsx scripts/masterclass/p01-measure.ts
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stageSetup, withAthletes, KERNEL, PHYSICAL_POWER_V1_SCALE, type Styles } from './lib';
import { LiveMatchRecorder, verifyLiveRecord, type LimitsVersion } from '../../src/experimental/liveSettlement/record';
KERNEL.fatigue = true;
const PAIRS: Record<string, Styles> = { 'bal-bal': { near: 'balanced', far: 'balanced' }, 'att-att': { near: 'attacking', far: 'attacking' }, 'def-def': { near: 'defensive', far: 'defensive' }, 'att-def': { near: 'attacking', far: 'defensive' } };
function play(setup: any, lim: LimitsVersion) {
  const rec = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE, lim); let blocked: { idx: number; ticks: number } | null = null, g = 0, ticks = 0, longest = 0;
  const c0 = process.cpuUsage(), h0 = process.memoryUsage().heapUsed;
  while (!rec.finished && g++ < 500) {
    const p = rec.newPoint(); const idx = rec.attempts.length;
    while (!p.result && rec.withinBudget(p)) p.step(null, null, undefined);
    if (!p.result) { blocked = { idx, ticks: p.tick }; break; }
    ticks += p.tick; longest = Math.max(longest, p.tick); rec.complete(p);
  }
  const c = process.cpuUsage(c0); return { rec, blocked, ticks, longest, cpuMs: (c.user + c.system) / 1000, heapKB: (process.memoryUsage().heapUsed - h0) / 1024 };
}
const over: any[] = [];
for (const f of readdirSync('out-masterclass').filter(f => /^p01-over-.*-fat\.json$/.test(f) && !f.includes('nofat'))) { const j = JSON.parse(readFileSync('out-masterclass/' + f, 'utf8')); for (const o of j.over) over.push(o); }
const rows: any[] = [];
for (const o of over) {
  const setup = withAthletes(stageSetup(o.stage).setup, `#${o.tag}${o.i}`, undefined, undefined, PAIRS[o.pair]);
  const legacy = play(setup, 'live-limits-2');
  const v3 = play(setup, 'live-limits-3');
  const rec = v3.rec.build(); const json = JSON.stringify(rec);
  const vt: number[] = []; let ok = false; for (let k = 0; k < 3; k++) { const t0 = performance.now(); const r = verifyLiveRecord(JSON.parse(json)); vt.push(performance.now() - t0); ok = r.ok && JSON.stringify(r.outcome) === JSON.stringify(rec.outcome); }
  rows.push({ stage: o.stage, pair: o.pair, tag: o.tag + o.i, longTicks: o.ticks, legacyBlockedAt: legacy.blocked, v3Finished: v3.rec.finished, winner: rec.outcome.winner, score: rec.outcome.finalScore, attempts: rec.attempts.length, setTicks: v3.ticks, longestPointSec: +(v3.longest / 60).toFixed(1), mintCpuMs: +v3.cpuMs.toFixed(0), mintHeapKB: +v3.heapKB.toFixed(0), recordBytes: json.length, verifyMsMedian: +vt.sort((a, b) => a - b)[1]!.toFixed(0), verified: ok, matchId: rec.matchId });
}
// Ordinary sets: v2 vs v3 identical records, cost parity.
const ord: any[] = [];
for (const pair of ['bal-bal', 'def-def', 'att-def']) {
  let same = 0, n = 0, cpu2 = 0, cpu3 = 0, bytes = 0, ver = 0;
  for (let i = 0; i < 60; i++) {
    const setup = withAthletes(stageSetup('advanced').setup, `#ord${i}`, undefined, undefined, PAIRS[pair]);
    const a = play(setup, 'live-limits-2'), b = play(setup, 'live-limits-3'); if (!a.rec.finished) continue; n++;
    cpu2 += a.cpuMs; cpu3 += b.cpuMs; const ra = a.rec.build(), rb = b.rec.build(); if (ra.matchId === rb.matchId && ra.outcomeDigest === rb.outcomeDigest) same++;
    bytes += JSON.stringify(rb).length; const t0 = performance.now(); verifyLiveRecord(JSON.parse(JSON.stringify(rb))); ver += performance.now() - t0;
  }
  ord.push({ pair, sets: n, identicalMatchIds: same, cpuMsPerSetV2: +(cpu2 / n).toFixed(0), cpuMsPerSetV3: +(cpu3 / n).toFixed(0), bytesPerRecord: Math.round(bytes / n), verifyMsPerRecord: +(ver / n).toFixed(0) });
}
writeFileSync('out-masterclass/p01-measure.json', JSON.stringify({ node: process.version, overBudgetSets: rows, ordinary: ord }, null, 1));
console.log(JSON.stringify({ n: rows.length, allFinished: rows.every(r => r.v3Finished), allVerified: rows.every(r => r.verified), allLegacyBlocked: rows.every(r => r.legacyBlockedAt), maxLongSec: Math.max(...rows.map(r => r.longestPointSec)), maxCpu: Math.max(...rows.map(r => r.mintCpuMs)), maxVerify: Math.max(...rows.map(r => r.verifyMsMedian)), maxBytes: Math.max(...rows.map(r => r.recordBytes)), ord }));
