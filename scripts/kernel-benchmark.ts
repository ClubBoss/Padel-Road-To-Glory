// Sporting-kernel benchmark. Reports every terminal cause, wins/losses/timeouts separately, win rates over all
// initiated and over decided points, rally length distributions, glass recovery, second-bounce winners and positioning.
// Invocation (parameters are printed in the header):
//   bun scripts/kernel-benchmark.ts            discovery seeds 1-100, 3 visible scenarios
//   SET=holdout bun scripts/kernel-benchmark.ts holdout seeds 1001-1100, 3 hidden scenarios
//   SEEDS=50 FROM=1 bun scripts/kernel-benchmark.ts
import type { Team } from '../src/experimental/livePractice/ball';
import { BUILD_PRESETS, HOLDOUT_SCENARIOS, PracticePoint, SCENARIOS, STEP, STYLES, type Builds, type Style } from '../src/experimental/livePractice/simulation';

const SET = process.env.SET === 'holdout' ? 'holdout' : 'discovery';
const SEEDS = Number(process.env.SEEDS ?? 100);
const FROM = Number(process.env.FROM ?? (SET === 'holdout' ? 1001 : 1));
const scenarios = SET === 'holdout' ? HOLDOUT_SCENARIOS : SCENARIOS;
const LIMIT = 3600;
const FAULTS = new Set(['direct_wall', 'own_floor', 'own_mesh', 'net', 'out']);
const q = (xs: number[], p: number) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0; };

interface Agg { points: number; wins: number; losses: number; timeouts: number; reasons: Record<string, number>; secs: number[]; hits: number[];
  glassAttempts: number; glassFaults: number; glassUnreached: number; winners: number; faults: number; depth: number; net: number; ticks: number; lobs: number }
const blank = (): Agg => ({ points: 0, wins: 0, losses: 0, timeouts: 0, reasons: {}, secs: [], hits: [], glassAttempts: 0, glassFaults: 0, glassUnreached: 0, winners: 0, faults: 0, depth: 0, net: 0, ticks: 0, lobs: 0 });

export function play(a: Style, b: Style, aTeam: Team, builds: Builds = {}, into = blank()): Agg {
  for (const sc of scenarios) for (let seed = FROM; seed < FROM + SEEDS; seed += 1) {
    const styles = aTeam === 'near' ? { near: a, far: b } : { near: b, far: a };
    const p = new PracticePoint(sc, seed, styles, builds);
    while (!p.result && p.tick < LIMIT) {
      p.step(null);
      if (p.tick > 80) for (const x of p.athletes) if (x.team === aTeam) { into.ticks += 1; into.depth += Math.abs(x.z); if (Math.abs(x.z) < 3.2) into.net += 1; }
    }
    into.points += 1; into.secs.push(p.tick * STEP); into.hits.push(p.hits);
    const strokes = p.events.filter(e => e.kind === 'stroke');
    const teamOf = (id: string) => p.athletes.find(x => x.id === id)!.team;
    into.lobs += strokes.filter(e => e.kind === 'stroke' && e.action === 'lob' && teamOf(e.actor) === aTeam).length;
    for (const e of strokes) if (e.kind === 'stroke' && e.offGlass && teamOf(e.actor) === aTeam) into.glassAttempts += 1;
    if (!p.result) { into.timeouts += 1; continue; }
    const { winner, reason } = p.result;
    into.reasons[reason] = (into.reasons[reason] ?? 0) + 1;
    if (winner === aTeam) into.wins += 1; else into.losses += 1;
    const last = strokes.at(-1);
    if (reason === 'second_bounce') {
      // The loser failed to reach: a genuine unreachable (or unreached) ball, not a fault.
      into.winners += 1;
      if (p.ball.offGlass && winner !== aTeam) into.glassUnreached += 1;
    } else if (FAULTS.has(reason)) {
      into.faults += 1;
      if (last?.kind === 'stroke' && last.offGlass && teamOf(last.actor) === aTeam && winner !== aTeam) into.glassFaults += 1;
    }
  }
  return into;
}
const merge = (x: Agg, y: Agg): Agg => {
  const m = blank();
  for (const k of ['points', 'wins', 'losses', 'timeouts', 'glassAttempts', 'glassFaults', 'glassUnreached', 'winners', 'faults', 'depth', 'net', 'ticks', 'lobs'] as const) m[k] = x[k] + y[k];
  m.secs = [...x.secs, ...y.secs]; m.hits = [...x.hits, ...y.hits];
  for (const r of [x, y]) for (const [k, v] of Object.entries(r.reasons)) m.reasons[k] = (m.reasons[k] ?? 0) + v;
  return m;
};
export const mirrored = (a: Style, b: Style, builds: Builds = {}) => merge(play(a, b, 'near', builds), play(a, b, 'far', builds));

function report(label: string, g: Agg) {
  const decided = g.wins + g.losses;
  const causes = Object.entries(g.reasons).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(100 * v / g.points).toFixed(0)}%`).join(', ');
  console.log(`${label}`);
  console.log(`  points ${g.points}  wins ${g.wins}  losses ${g.losses}  timeouts ${g.timeouts}  win/all ${(100 * g.wins / g.points).toFixed(0)}%  win/decided ${(100 * g.wins / Math.max(1, decided)).toFixed(0)}%`);
  console.log(`  causes (all points): ${causes}  | faults ${(100 * g.faults / g.points).toFixed(0)}% unreached-winners ${(100 * g.winners / g.points).toFixed(0)}%`);
  console.log(`  length s p10/50/90 ${q(g.secs, .1).toFixed(0)}/${q(g.secs, .5).toFixed(0)}/${q(g.secs, .9).toFixed(0)}  shots p10/50/90 ${q(g.hits, .1)}/${q(g.hits, .5)}/${q(g.hits, .9)}  depth ${(g.depth / g.ticks).toFixed(1)}m net ${(100 * g.net / g.ticks).toFixed(0)}% lobs/pt ${(g.lobs / g.points).toFixed(2)}`);
  console.log(`  glass recovery: attempts ${g.glassAttempts}, faulted ${g.glassFaults}, ball unreached ${g.glassUnreached}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(`kernel-benchmark set=${SET} scenarios=${scenarios.join(',')} seeds=${FROM}..${FROM + SEEDS - 1} sides=mirrored limit=${LIMIT / 60}s`);
  console.log('\n## Style pairings (row style is the reported side; wins/losses are the row style)');
  for (const a of STYLES) for (const b of STYLES) if (STYLES.indexOf(b) >= STYLES.indexOf(a)) report(`${a} vs ${b}`, mirrored(a, b));
  console.log('\n## Builds: build on both Alex and Mateo vs neutral opponents (Balanced), near side reported');
  for (const [name, build] of Object.entries(BUILD_PRESETS)) report(`near ${name}`, play('balanced', 'balanced', 'near', { alex: build, mateo: build }));
}
