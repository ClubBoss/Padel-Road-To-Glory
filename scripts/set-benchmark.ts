// Live set benchmark: full short sets (serve, faults, rotation, tie-break) with deterministic auto play.
//   SETS=100 FROM=1 bun scripts/set-benchmark.ts [near=balanced far=balanced] [build=balanced]
import { LiveSet } from '../src/experimental/livePractice/liveSet';
import { BUILD_PRESETS, KERNEL, PracticePoint, STYLES, type Builds, type Style } from '../src/experimental/livePractice/simulation';

// DEPTH_AWARE=1 evaluates the rejected alternative (Auto keeps its depth aim inside the back glass).
if (process.env.DEPTH_AWARE === '1') KERNEL.depthAwareAim = true;
const SETS = Number(process.env.SETS ?? 100);
const FROM = Number(process.env.FROM ?? 1);
const LIMIT = Number(process.env.LIMIT ?? 60 * 90);
const arg = (key: string, fallback: string) => process.argv.find(a => a.startsWith(key + '='))?.split('=')[1] ?? fallback;
const near = arg('near', 'balanced') as Style;
const far = arg('far', 'balanced') as Style;
const build = arg('build', 'balanced') as keyof typeof BUILD_PRESETS;
const builds: Builds = { alex: BUILD_PRESETS[build] };
if (!STYLES.includes(near) || !STYLES.includes(far)) throw new Error('unknown style');

const pct = (n: number, d: number) => d ? `${(100 * n / d).toFixed(1)}%` : 'n/a';
const q = (values: number[], p: number) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * p)] ?? 0;
let points = 0, serves = 0, firstFaults = 0, secondServes = 0, doubles = 0, timeouts = 0, serverWins = 0, nearWins = 0, ties = 0, hitsTotal = 0;
const causes: Record<string, number> = {};
const lengths: number[] = []; const seconds: number[] = []; const games: number[] = []; const hits: number[] = [];
for (let n = 0; n < SETS; n += 1) {
  const seed = FROM + n;
  const set = new LiveSet(n % 2 ? 'far' : 'near');
  let ticks = 0, pointIndex = 0;
  while (!set.winner && pointIndex < 400) {
    const spec = set.next();
    const point = new PracticePoint('serve', seed * 1009 + pointIndex * 31 + spec.attempt, { near, far }, builds, 'near', { server: spec.server, attempt: spec.attempt, deuce: spec.deuce });
    for (let t = 0; t < LIMIT && !point.result; t += 1) point.step(null);
    serves += 1;
    ticks += point.tick + 132; // settle time included in session duration
    const result = point.result ?? (timeouts += 1, { winner: spec.team === 'near' ? 'far' as const : 'near' as const, reason: 'out' as const });
    if (spec.attempt === 2) secondServes += 1;
    if (spec.attempt === 1 && result.reason === 'service_fault') firstFaults += 1;
    const entry = set.record(result, point.hits);
    if (entry) {
      points += 1; pointIndex += 1;
      if (entry.winner === 'near') nearWins += 0;
      if (entry.doubleFault) doubles += 1;
      else { causes[result.reason] = (causes[result.reason] ?? 0) + 1; hits.push(point.hits); }
      if (entry.winner === entry.server) serverWins += 1;
      lengths.push(point.tick / 60);
    }
  }
  if (set.winner === 'near') nearWins += 1;
  if (set.tieBreak || set.games.near + set.games.far >= 9) ties += 1;
  games.push(set.games.near + set.games.far);
  seconds.push(ticks / 60);
  hitsTotal += 0;
}
console.log(`set-benchmark sets=${SETS} seeds=${FROM}..${FROM + SETS - 1} styles near=${near} far=${far} alexBuild=${build} limit=${LIMIT / 60}s`);
console.log(`near wins ${pct(nearWins, SETS)}  tie-breaks ${pct(ties, SETS)}  games/set p10/50/90 ${q(games, .1)}/${q(games, .5)}/${q(games, .9)}  points/set ${(points / SETS).toFixed(1)}`);
console.log(`serve: first-serve fault ${pct(firstFaults, serves - secondServes)}  double faults ${pct(doubles, points)} of points  server wins point ${pct(serverWins, points)}  timeouts ${pct(timeouts, serves)} of serve attempts`);
console.log(`rally hits p10/50/90 ${q(hits, .1)}/${q(hits, .5)}/${q(hits, .9)}  causes ${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, hits.length)}`).join(', ')}`);
console.log(`session length incl. serve prep and settle, minutes p10/50/90 ${(q(seconds, .1) / 60).toFixed(1)}/${(q(seconds, .5) / 60).toFixed(1)}/${(q(seconds, .9) / 60).toFixed(1)}`);
