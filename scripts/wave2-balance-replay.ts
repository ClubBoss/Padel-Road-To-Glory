// Usage: npx --no-install tsx scripts/wave2-balance-replay.ts wave2-balance.json
// This diagnostic never makes an overlong attempt eligible for reward.
import { readFileSync } from 'node:fs';
import { PracticePoint } from '../src/experimental/livePractice/simulation';
import { setupBuilds } from '../src/experimental/livePractice/sportingSetup';
import { LEGACY_ATTEMPT_TICK_LIMIT, type LiveMatchRecord } from '../src/experimental/liveSettlement/record';

type Failure = {
  cohort: string;
  fixture: string;
  detail: {
    setup: LiveMatchRecord['setup'];
    assisted: boolean;
    stuck?: { seed: number; spec: NonNullable<PracticePoint['serve']>; hits: number };
  };
};

const report = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as { failures: Failure[] };
const diagnostics = report.failures.flatMap(({ cohort, fixture, detail }) => {
  if (!detail.stuck) return [];
  const { setup, assisted, stuck } = detail;
  const point = new PracticePoint('serve', stuck.seed, setup.styles, setupBuilds(setup), 'near', stuck.spec);
  const step = () => {
    const phase = point.tick % 240;
    const move = assisted && phase < 20 ? { x: point.ball.x > point.athletes[0]!.x ? 0.6 : -0.6, z: 0 } : null;
    const aim = assisted && phase >= 100 && phase < 160 ? { x: -0.35, y: 0.7 } : null;
    point.step(move, aim);
  };
  while (point.tick < LEGACY_ATTEMPT_TICK_LIMIT && !point.result) step();
  if (point.result || point.hits !== stuck.hits) throw new Error('Recorder-bound noncompletion did not replay');
  while (point.tick < 4 * LEGACY_ATTEMPT_TICK_LIMIT && !point.result) step();
  return [{ cohort, fixture, slot: setup.seed, pointSeed: stuck.seed, assisted,
    replayedUnfinishedAt: LEGACY_ATTEMPT_TICK_LIMIT, hitsAtBound: stuck.hits,
    endTick: point.tick, endHits: point.hits, result: point.result ?? null }];
});
process.stdout.write(JSON.stringify(diagnostics, null, 2) + '\n');
