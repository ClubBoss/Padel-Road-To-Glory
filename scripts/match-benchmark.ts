// Match-like slice benchmark: alternating feeds over six start states, first to 7 points, Auto everywhere.
// Run: bun scripts/match-benchmark.ts   (MATCHES=200, seeds 16+index*7 plus match offset)
import { HOLDOUT_SCENARIOS, PracticePoint, SCENARIOS, STEP, type ScenarioId } from '../src/experimental/livePractice/simulation';
const MATCHES = Number(process.env.MATCHES ?? 200);
const ORDER: readonly ScenarioId[] = [...SCENARIOS, ...HOLDOUT_SCENARIOS];
const TARGET = 7;
let nearWins = 0; const pointsPer: number[] = []; const secs: number[] = []; const margin: number[] = []; let tos = 0; let rec = { near: 0, nearN: 0, far: 0, farN: 0 };
for (let m = 0; m < MATCHES; m += 1) {
  let near = 0; let far = 0; let i = 0; let t = 0;
  while (Math.max(near, far) < TARGET && i < 40) {
    const receiver = i % 2 === 1 ? 'far' : 'near';
    const p = new PracticePoint(ORDER[(i + m) % ORDER.length], 16 + i * 7 + m * 101, undefined, {}, receiver);
    while (!p.result && p.tick < 3600) p.step(null);
    t += p.tick * STEP;
    if (!p.result) { tos += 1; i += 1; continue; }
    if (p.result.winner === 'near') near += 1; else far += 1;
    // Receiving advantage check: does the receiver win the point?
    if (receiver === 'near') { rec.nearN += 1; if (p.result.winner === 'near') rec.near += 1; } else { rec.farN += 1; if (p.result.winner === 'far') rec.far += 1; }
    i += 1;
  }
  if (near > far) nearWins += 1;
  pointsPer.push(i); secs.push(t); margin.push(Math.abs(near - far));
}
const q = (x: number[], p: number) => [...x].sort((a, b) => a - b)[Math.floor(p * x.length)];
console.log(`match-benchmark matches=${MATCHES} target=${TARGET} feeds=alternating order=${ORDER.join(',')} timeouts=${tos}`);
console.log(`near wins ${(100 * nearWins / MATCHES).toFixed(0)}%  points p10/50/90 ${q(pointsPer, .1)}/${q(pointsPer, .5)}/${q(pointsPer, .9)}  match length s p10/50/90 ${q(secs, .1).toFixed(0)}/${q(secs, .5).toFixed(0)}/${q(secs, .9).toFixed(0)}  margin p50 ${q(margin, .5)}`);
console.log(`receiver wins the point: near ${(100 * rec.near / rec.nearN).toFixed(0)}%  far ${(100 * rec.far / rec.farN).toFixed(0)}%`);
