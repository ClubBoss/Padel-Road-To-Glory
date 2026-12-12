// One counterfactual per serve attempt. Replay the same live point through the
// first realised Power attack. Up to that touch the two versions share the ball,
// movement, contacts, seed and tactics. Measure the immediate opponent response.
import assert from 'node:assert/strict';
import { mean, paired, stageSetup, STAGE_IDS } from '../wave5/lib';
import { PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { PracticePoint, RACKET_COORDINATION_V1, type PracticeEvent } from '../../src/experimental/livePractice/simulation';
import { LiveMatchRecorder, LIMITS } from '../../src/experimental/liveSettlement/record';

type Strike = Extract<PracticeEvent, { kind: 'stroke' }>;
const keys = ['pace', 'return', 'time', 'stretch', 'winner', 'fault', 'point'] as const;
const holdout = process.env.MODE === 'holdout';
const n = Number(process.env.N ?? 18);
function reaction(point: PracticePoint, hit: Strike) {
  const events = point.events.filter(e => e.tick > hit.tick);
  const next = events.find((e): e is Strike => e.kind === 'stroke');
  const end = events.find(e => e.kind === 'point');
  assert(end?.kind === 'point');
  const shooter = hit.actor === 'alex' || hit.actor === 'mateo' ? 'near' : 'far';
  return {
    pace: hit.speed, return: Number(Boolean(next)), time: next ? (next.tick - hit.tick) / 60 : NaN, stretch: next?.stretch ?? NaN,
    winner: Number(!next && end.terminal?.kind === 'winner'), fault: Number(!next && Boolean(end.terminal?.kind.endsWith('error'))),
    point: Number(end.winner === shooter),
  };
}
for (const stage of STAGE_IDS) for (const scale of [PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE]) {
  const setup = stageSetup(stage).setup;
  const [hero, ...others] = setup.athletes;
  const developed = { ...hero, effective: { ...hero.effective, power: hero.effective.power + 5 } };
  const reports = Array.from({ length: n }, (_, i) => {
    const seed = setup.seed + ':vb-corrected:opportunities:' + (holdout ? 'holdout' : 'discovery') + ':' + i;
    const rec = new LiveMatchRecorder({ ...setup, seed, athletes: [developed, ...others] }, scale);
    const matches = [];
    while (!rec.finished) {
      const candidate = rec.newPoint();
      while (!candidate.result && candidate.tick < LIMITS.maxTicksPerAttempt) candidate.step(null);
      if (!candidate.result) break;
      rec.complete(candidate);
      const hit = candidate.events.find((e): e is Strike => e.kind === 'stroke' && Boolean(e.powerAttack));
      if (hit?.actor !== 'alex') continue;
      const historical = new PracticePoint('serve', candidate.seed, candidate.styles, candidate.builds, candidate.receiver, candidate.serve, RACKET_COORDINATION_V1);
      while (!historical.result && historical.tick < hit.tick) historical.step(null);
      const rivals = historical.athletes.filter(a => a.team === 'far');
      const opening = {
        rivalsDeep: rivals.every(a => a.z < -6.95),
        rivalsBehind: rivals.every(a => a.z < -5.5),
        open: Math.min(...rivals.map(a => Math.hypot(a.x - hit.target!.x, a.z - hit.target!.z))) >= 3.6,
        comfortable: hit.stretch <= .55,
      };
      while (!historical.result && historical.tick < LIMITS.maxTicksPerAttempt) historical.step(null);
      if (!historical.result) continue;
      assert.deepEqual(candidate.events.filter(e => e.tick < hit.tick), historical.events.filter(e => e.tick < hit.tick));
      const prior = historical.events.find((e): e is Strike => e.kind === 'stroke' && e.tick === hit.tick);
      assert(prior?.actor === hit.actor && prior.reach === hit.reach && prior.y === hit.y && prior.preparation === hit.preparation);
      matches.push([reaction(candidate, hit), reaction(historical, prior), opening] as const);
    }
    return matches;
  });
  const matches = reports.flat();
  const report = Object.fromEntries(keys.map(key => {
    const matched = matches.filter(row => Number.isFinite(row[0][key]) && Number.isFinite(row[1][key]));
    const averages = reports.map(set => set.filter(row => Number.isFinite(row[0][key]) && Number.isFinite(row[1][key]))).filter(set => set.length);
    // Cluster confidence intervals by match seed. Intercept time/stretch are
    // conditional on both balls being returned.
    return [key, { contacts: matched.length, candidate: mean(matched.map(m => m[0][key])), control: mean(matched.map(m => m[1][key])),
      delta: paired(averages.map(set => mean(set.map(m => m[0][key]))), averages.map(set => mean(set.map(m => m[1][key])))) }];
  }));
  const contexts = Object.fromEntries((['rivalsDeep', 'rivalsBehind', 'open', 'comfortable'] as const).map(context => {
    const subset = matches.filter(row => row[2][context]);
    return [context, { n: subset.length, ...Object.fromEntries(keys.map(key => {
      const paired = subset.filter(row => Number.isFinite(row[0][key]) && Number.isFinite(row[1][key]));
      return [key, mean(paired.map(row => row[0][key] - row[1][key]))];
    })) }];
  }));
  console.log(JSON.stringify({ stage, scale, holdout, n, opportunities: matches.length, report, contexts }));
}
