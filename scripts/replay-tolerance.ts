// Measures how far a replay's end tick can drift from the recorded one across engines and under synthetic float noise.
//   bun scripts/replay-tolerance.ts gen > records.json                 mint 30 records (3 careers x 10 input policies) under this engine
//   RECORDS=records.json bun scripts/replay-tolerance.ts               replay them here (works under node after bundling with esbuild)
//   NOISE=1e-8 RECORDS=records.json ...                                perturb Math.hypot / Math.atan2 by a relative factor
import { readFileSync } from 'node:fs';
import { stageSetup } from '../src/experimental/livePractice/careerSetup';
import { replayPoint, RULES_VERSION } from '../src/experimental/livePractice/simulation';
import { setupBuilds } from '../src/experimental/livePractice/sportingSetup';
import { liveSeed } from '../src/experimental/liveSettlement/digest';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
import type { LiveMatchRecord } from '../src/experimental/liveSettlement/record';

if (process.argv[2] === 'gen') {
  const out: LiveMatchRecord[] = [];
  for (const st of ['early', 'intermediate', 'advanced'] as const) for (let salt = 0; salt < 10; salt += 1) out.push(playLiveSet(stageSetup(st).setup, undefined, 'wander', salt));
  console.log(JSON.stringify(out));
} else {
  const recs = JSON.parse(readFileSync(process.env.RECORDS ?? 'records.json', 'utf8')) as LiveMatchRecord[];
  const noise = Number(process.env.NOISE ?? 0);
  if (noise) {
    const h = Math.hypot, at = Math.atan2; let n = 0;
    Math.hypot = (...a: number[]) => h(...a) * (1 + noise * Math.sin(++n * 12.9898));
    Math.atan2 = (y: number, x: number) => at(y, x) * (1 + noise * Math.cos(++n * 78.233));
  }
  let points = 0, differing = 0, maxDiff = 0, unfinished = 0;
  for (const r of recs) {
    const builds = setupBuilds(r.setup, r.scale);
    r.attempts.forEach((a, i) => {
      const p = replayPoint({ version: RULES_VERSION, scenario: 'serve', seed: liveSeed(r.setup.seed, i), ticks: a.ticks + 1200, inputs: a.inputs as never, styles: r.setup.styles, builds, receiver: 'near', serve: a.spec });
      points += 1;
      if (!p.result) { unfinished += 1; return; }
      const d = Math.abs(p.tick - a.ticks);
      if (d) differing += 1;
      maxDiff = Math.max(maxDiff, d);
    });
  }
  console.log(JSON.stringify({ engine: process.versions.bun ? 'bun (JavaScriptCore)' : 'node ' + process.versions.node + ' (V8)', noise, points, pointsWithEndTickDifference: differing, maxEndTickDifference: maxDiff, unfinishedWithin1200Extra: unfinished }));
}
