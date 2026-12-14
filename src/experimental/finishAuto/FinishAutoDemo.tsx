import { useRef, useState } from 'react';
import { stageSetup, type StageId } from '../livePractice/careerSetup';
import { PHYSICAL_POWER_V1_SCALE, type SportingSetup } from '../livePractice/sportingSetup';
import type { PracticePoint, Styles } from '../livePractice/simulation';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { AutoFinisher, finishAndSettle } from '../liveSettlement/finishAuto';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';

/**
 * P0.2 experimental harness (isolated, in-memory career; nothing here touches a real save). Route: /finish-auto
 * Demonstrates Finish Automatically from a fresh reserved set, from a partly played set with a manual prefix, and from an
 * in-flight rally, through the single Live kernel, with time-sliced execution and exactly-once settlement. `window.__finishAuto`
 * exposes the same operations so latency can be measured in the real browser.
 */
const NOW = 1796800400000;
const PAIRS: Record<string, Styles> = { 'bal-bal': { near: 'balanced', far: 'balanced' }, 'att-att': { near: 'attacking', far: 'attacking' }, 'def-def': { near: 'defensive', far: 'defensive' }, 'att-def': { near: 'attacking', far: 'defensive' } };
type Mode = 'fresh' | 'prefix' | 'active';
const macrotask = () => new Promise<void>(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

function manualStep(p: PracticePoint, t: number) {
  const phase = t % 150, move = t % 40 < 12 ? { x: p.ball.x > p.athletes[0]!.x ? 0.7 : -0.7, z: 0.2 } : null;
  if (p.racketVersion !== undefined && phase >= 60 && phase < 84) p.step(move, { x: 0.25, y: -0.8 }, { held: true });
  else p.step(move, null, p.racketVersion !== undefined ? { held: false } : undefined);
}
function stage(rec: LiveMatchRecorder, mode: Mode): PracticePoint | undefined {
  if (mode === 'fresh') return undefined;
  for (let i = 0; i < 6 && !rec.finished; i++) { const p = rec.newPoint(); for (let t = 0; !p.result && t < 20000; t++) manualStep(p, t); rec.complete(p); }
  if (mode === 'prefix') return undefined;
  const p = rec.newPoint(); for (let t = 0; t < 330 && !p.result; t++) manualStep(p, t);
  return p;
}
const pct = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? NaN; };

/** Simulation-only latency of one set (no career), sliced, with main-thread gap observation via rAF. */
export async function benchSim(n: number, stageId: StageId, pair: string, mode: Mode, slice: number, tag = 'b') {
  const base = stageSetup(stageId).setup; const rows: { total: number; finish: number; verify: number; ticks: number; ok: boolean; bytes: number }[] = [];
  let maxFrameGap = 0, last = performance.now(), alive = true;
  const tick = () => { if (!alive) return; const now = performance.now(); maxFrameGap = Math.max(maxFrameGap, now - last); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  for (let i = 0; i < n; i++) {
    const setup = { ...base, seed: base.seed + `#${tag}${i}`, styles: PAIRS[pair]! } as SportingSetup;
    const rec = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE);
    const active = stage(rec, mode);
    const fin = new AutoFinisher(rec, active);
    const t0 = performance.now();
    await fin.finish(slice, macrotask);
    const total = performance.now() - t0;
    const t1 = performance.now(); const record = fin.record(); const v = verifyLiveRecord(JSON.parse(JSON.stringify(record))); const verify = performance.now() - t1;
    rows.push({ total, finish: total, verify, ticks: fin.ticksRun, ok: v.ok, bytes: JSON.stringify(record).length });
  }
  alive = false;
  const f = rows.map(r => r.finish), v = rows.map(r => r.verify);
  return { n, stage: stageId, pair, mode, slice, finishMs: { p50: pct(f, .5), p95: pct(f, .95), max: Math.max(...f) }, verifyMs: { p50: pct(v, .5), p95: pct(v, .95), max: Math.max(...v) }, maxRafGapMs: maxFrameGap, allOk: rows.every(r => r.ok), ticksMean: rows.reduce((s, r) => s + r.ticks, 0) / n, bytesMean: rows.reduce((s, r) => s + r.bytes, 0) / n };
}

/** Longest synchronous slice (main-thread block) for a given slice size, measured directly. */
export function sliceCost(stageId: StageId, pair: string, slice: number, sets = 6) {
  const base = stageSetup(stageId).setup; const cost: number[] = [];
  for (let i = 0; i < sets; i++) {
    const rec = new LiveMatchRecorder({ ...base, seed: base.seed + `#s${i}`, styles: PAIRS[pair]! } as SportingSetup, PHYSICAL_POWER_V1_SCALE);
    const fin = new AutoFinisher(rec);
    for (;;) { const t = performance.now(); const s = fin.run(slice); cost.push(performance.now() - t); if (s !== 'running') break; }
  }
  return { slice, slices: cost.length, maxMs: Math.max(...cost), p95Ms: pct(cost, .95), meanMs: cost.reduce((a, b) => a + b, 0) / cost.length };
}

/** End to end on a disposable career: reserve -> optional manual prefix/in-flight rally -> finish -> verify -> settle exactly once. */
export async function e2e(mode: Mode, slice = 3000, tabs = 1, clicks = 1) {
  const authority = new MemoryAuthority(), career = new CandidateCareer(authority);
  await career.write(await career.open(NOW), { type: 'prepare', args: [false, 'balanced'] });
  const snap = await career.open(); const setup = preparedLiveSetup(snap.save.delta)!; const reservation = snap.save.reservation!;
  const seed = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE); const active = stage(seed, mode);
  const cp = seed.checkpoint();
  const t0 = performance.now();
  const runs: Promise<unknown>[] = [];
  const finishers = Array.from({ length: tabs }, (_, k) => new AutoFinisher(k === 0 && active ? seed : (() => { const r = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE); for (const a of cp.attempts) { const p = r.newPoint(); let ix = 0, mv: any = null, aim: any = null, held = false; for (let t = 1; t <= a.ticks && !p.result; t++) { let sw: any; if (a.inputs[ix]?.tick === t) { const inp = a.inputs[ix++]!; mv = inp.move; aim = inp.aim ?? null; if (inp.racket) { held = inp.racket.held; sw = inp.racket.swing; } } p.step(mv, aim, { held, ...(sw === undefined ? {} : { swing: sw }) }); } r.complete(p); } return r; })(), k === 0 ? active : undefined));
  for (const f of finishers) for (let c = 0; c < clicks; c++) runs.push(finishAndSettle(f, career, reservation, undefined, slice, macrotask));
  const results = await Promise.all(runs) as { settle?: { status: string }; matchId?: string }[];
  const ms = performance.now() - t0;
  const after = await career.open();
  return { mode, tabs, clicks, ms, statuses: results.map(r => r.settle?.status ?? 'none').sort(), uniqueMatchIds: new Set(results.map(r => r.matchId)).size, revDelta: after.row.rev - snap.row.rev, matchSeq: after.save.delta.matchSeq, resultSource: after.save.result?.source ?? null, activeRally: finishers[0]!.activeRally };
}

declare global { interface Window { __finishAuto?: { benchSim: typeof benchSim; sliceCost: typeof sliceCost; e2e: typeof e2e } } }
if (typeof window !== 'undefined') window.__finishAuto = { benchSim, sliceCost, e2e };

export function FinishAutoDemo() {
  const [log, setLog] = useState<string[]>(['Finish Automatically: same-kernel experiment (disposable in-memory career).']);
  const busy = useRef(false);
  const run = async (label: string, fn: () => Promise<unknown>) => {
    if (busy.current) return; busy.current = true;
    setLog(l => [...l, '> ' + label + ' ...']);
    try { const out = JSON.stringify(await fn()); setLog(l => [...l, out]); } catch (e) { setLog(l => [...l, 'ERROR ' + String(e)]); } finally { busy.current = false; }
  };
  return (
    <main style={{ padding: 16, font: '14px system-ui', maxWidth: 760, margin: '0 auto' }}>
      <h1>Finish Automatically (experiment)</h1>
      <p>One sporting engine: the remaining points run through the same Live kernel and recorder, time-sliced, then verified and settled exactly once.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={() => run('fresh set', () => e2e('fresh'))}>Finish: fresh reserved set</button>
        <button onClick={() => run('partial set (6 manual points)', () => e2e('prefix'))}>Finish: partial set</button>
        <button onClick={() => run('active rally', () => e2e('active'))}>Finish: active rally</button>
        <button onClick={() => run('4 tabs x 3 clicks', () => e2e('prefix', 3000, 4, 3))}>Race: 4 tabs x 3 clicks</button>
        <button onClick={() => run('benchmark', () => benchSim(10, 'advanced', 'bal-bal', 'fresh', 3000))}>Benchmark 10 sets</button>
      </div>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{log.join('\n')}</pre>
    </main>
  );
}
