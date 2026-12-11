// Scripted-policy agency and build comparison. These are fixed heuristics, NOT evidence of human skill.
// Alex is the only varied athlete; everything else is Auto. Invocation (also printed in the header):
//   bun scripts/agency-benchmark.ts                      discovery: scenarios reach,glass,coverage, seeds 1-150
//   SET=holdout bun scripts/agency-benchmark.ts          holdout: scenarios wide,short,high, seeds 1001-1150
//   SEEDS=150 FROM=1 bun scripts/agency-benchmark.ts
import { BUILD_PRESETS, HOLDOUT_SCENARIOS, PracticePoint, SCENARIOS, type Aim, type Builds, type Direction } from '../src/experimental/livePractice/simulation';

const SET = process.env.SET === 'holdout' ? 'holdout' : 'discovery';
const SEEDS = Number(process.env.SEEDS ?? 150);
const FROM = Number(process.env.FROM ?? (SET === 'holdout' ? 1001 : 1));
const scenarios = SET === 'holdout' ? HOLDOUT_SCENARIOS : SCENARIOS;
const LIMIT = 3600;
interface Policy { aim?: (p: PracticePoint) => Aim | null; move?: (p: PracticePoint) => Direction | null }
interface Out { n: number; win: number; lose: number; to: number; alexFaults: number; alexWinners: number; shots: number; glassAtt: number; glassFault: number }

function run(policy: Policy, builds: Builds = {}): Out {
  const o: Out = { n: 0, win: 0, lose: 0, to: 0, alexFaults: 0, alexWinners: 0, shots: 0, glassAtt: 0, glassFault: 0 };
  for (const sc of scenarios) for (let seed = FROM; seed < FROM + SEEDS; seed += 1) {
    const p = new PracticePoint(sc, seed, undefined, builds);
    while (!p.result && p.tick < LIMIT) p.step(policy.move?.(p) ?? null, policy.aim?.(p) ?? null);
    o.n += 1; o.shots += p.hits;
    const strokes = p.events.filter(e => e.kind === 'stroke');
    const last = strokes.at(-1);
    for (const e of strokes) if (e.kind === 'stroke' && e.actor === 'alex' && e.offGlass) o.glassAtt += 1;
    if (!p.result) { o.to += 1; continue; }
    if (p.result.winner === 'near') o.win += 1; else o.lose += 1;
    const byAlex = last?.kind === 'stroke' && last.actor === 'alex';
    if (p.result.reason === 'second_bounce' && p.result.winner === 'near' && byAlex) o.alexWinners += 1;
    if (p.result.winner === 'far' && p.result.reason !== 'second_bounce' && byAlex) { o.alexFaults += 1; if (last.kind === 'stroke' && last.offGlass) o.glassFault += 1; }
  }
  return o;
}
const fmt = (o: Out) => `win/all ${(100 * o.win / o.n).toFixed(0)}%  win/decided ${(100 * o.win / Math.max(1, o.win + o.lose)).toFixed(0)}%  TO ${(100 * o.to / o.n).toFixed(0)}%  Alex winners ${(100 * o.alexWinners / o.n).toFixed(0)}%  Alex faults ${(100 * o.alexFaults / o.n).toFixed(0)}%  shots/pt ${(o.shots / o.n).toFixed(1)}`;

const openSide = (p: PracticePoint, y: number, mag: number): Aim => {
  const r = p.athletes.filter(a => a.team === 'far');
  return { x: (r[0].x + r[1].x) / 2 > 0 ? -mag : mag, y };
};
const toward = (p: PracticePoint, x: number, z: number): Direction => {
  const a = p.athletes[0]; const dx = x - a.x; const dz = z - a.z; const d = Math.hypot(dx, dz);
  return d < 0.25 ? { x: 0.001, z: 0 } : { x: dx / d, z: dz / d };
};
const policies: Record<string, Policy> = {
  'Auto': {},
  'Aim only: open side (0.6)': { aim: p => openSide(p, 0, 0.6) },
  'Aim only: open side at the line (1.0)': { aim: p => openSide(p, 0, 1.0) },
  'Aim only: pressure to open side': { aim: p => openSide(p, -0.9, 0.6) },
  'Aim only: finesse to open side': { aim: p => openSide(p, 0.9, 0.6) },
  'Aim only: pressure, centre (poor)': { aim: () => ({ x: 0, y: -0.9 }) },
  'Aim only: into nearer rival (poor)': { aim: p => { const r = p.athletes.filter(a => a.team === 'far'); return { x: Math.sign((r[0].x + r[1].x) / 2 || 1) * 0.5, y: 0 }; } },
  'Move only: hold back, shadow ball side': { move: p => p.ball.hitter === 'near' && p.hits > 0 ? toward(p, p.ball.x > 0 ? 1.2 : -1.2, 6.3) : null },
  'Move only: take the net when rivals are pushed back': { move: p => { const r = p.athletes.filter(a => a.team === 'far'); return p.ball.hitter === 'near' && p.hits > 0 && Math.min(Math.abs(r[0].z), Math.abs(r[1].z)) > 6.2 ? toward(p, -1.4, 3.2) : null; } },
  'Move only: rush the net (poor)': { move: p => p.ball.hitter === 'near' && p.hits > 0 ? toward(p, -1.4, 3.0) : null },
  'Move only: walk away (poor)': { move: p => p.tick > 78 && p.tick < 150 ? { x: 1, z: 0 } : null },
  'Move + Aim: hold back + pressure open side': { move: p => p.ball.hitter === 'near' && p.hits > 0 ? toward(p, p.ball.x > 0 ? 1.2 : -1.2, 6.3) : null, aim: p => openSide(p, -0.9, 0.6) },
};
console.log(`agency-benchmark set=${SET} scenarios=${scenarios.join(',')} seeds=${FROM}..${FROM + SEEDS - 1} points/policy=${scenarios.length * SEEDS} limit=${LIMIT / 60}s Balanced vs Balanced, Alex varied`);
console.log('Scripted heuristics: they show what the mechanics allow, not how well a person plays.\n');
for (const [name, policy] of Object.entries(policies)) console.log(name.padEnd(46), fmt(run(policy)));

console.log('\nBuilds (Alex only), Auto and Aim-only-pressure-to-open-side:');
for (const [name, build] of Object.entries(BUILD_PRESETS)) {
  const a = run({}, { alex: build }); const b = run(policies['Aim only: pressure to open side'], { alex: build });
  console.log(name.padEnd(10), 'Auto:', fmt(a)); console.log(''.padEnd(10), 'Aim :', fmt(b));
}
