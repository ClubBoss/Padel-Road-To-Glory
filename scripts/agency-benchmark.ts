// Stage B/C/E evidence: aiming intents, gestures and builds, on matched seeds, Alex-only variation. Run: bun scripts/agency-benchmark.ts
import { PracticePoint, SCENARIOS, BUILD_PRESETS, type Aim, type Builds } from '../src/experimental/livePractice/simulation';

const N = Number(process.env.N ?? 200);
type AimPolicy = (p: PracticePoint) => Aim | null;
interface Out { win: number; lose: number; to: number; errors: number; hits: number }

function run(aim: AimPolicy, builds: Builds = {}): Out {
  const o: Out = { win: 0, lose: 0, to: 0, errors: 0, hits: 0 };
  for (const sc of SCENARIOS) for (let seed = 1; seed <= N; seed += 1) {
    const p = new PracticePoint(sc, seed, undefined, builds);
    while (!p.result && p.tick < 3600) p.step(null, aim(p));
    o.hits += p.hits;
    if (!p.result) o.to += 1;
    else if (p.result.winner === 'near') o.win += 1; else o.lose += 1;
    // Alex's own final stroke ending the point against his team counts as an error.
    const last = p.events.filter(e => e.kind === 'stroke').at(-1);
    if (p.result?.winner === 'far' && p.result.reason === 'direct_wall' && last?.kind === 'stroke' && last.actor === 'alex') o.errors += 1;
  }
  return o;
}
const pct = (o: Out) => `${(100 * o.win / Math.max(1, o.win + o.lose)).toFixed(0)}% win (TO ${(100 * o.to / (3 * N)).toFixed(0)}%, Alex errors ${(100 * o.errors / (3 * N)).toFixed(1)}%)`;

// Policy helper: aim away from the nearer opponent's side.
const away = (p: PracticePoint, y: number, mag = 0.8): Aim => {
  const rivals = p.athletes.filter(a => a.team === 'far');
  const mean = (rivals[0].x + rivals[1].x) / 2;
  return { x: mean > 0 ? -mag : mag, y };
};
const policies: Record<string, AimPolicy> = {
  'Auto (no intent)': () => null,
  'Aim open side, safe margin (0.6)': p => away(p, 0, 0.6),
  'Aim open side, at the line (1.0)': p => away(p, 0, 1.0),
  'Aim open side + pressure gesture': p => away(p, -0.9, 0.6),
  'Pressure gesture only (centre)': () => ({ x: 0, y: -0.9 }),
  'Aim open side + finesse gesture': p => away(p, 0.9, 0.6),
  'Aim at the nearer opponent (poor)': p => { const m = p.athletes.filter(a => a.team === 'far'); const x = (m[0].x + m[1].x) / 2; return { x: Math.sign(x || 1) * 0.5, y: 0 }; },
};
console.log(`Alex intent policy vs Auto Alex; identical start states, ${3 * N} points each, Balanced vs Balanced.\n`);
for (const [name, policy] of Object.entries(policies)) console.log(name.padEnd(38), pct(run(policy)));

console.log('\nBuild expression: Alex build vs neutral Alex (Auto, then with Aim-open-side). Mateo and opponents neutral.');
for (const [name, build] of Object.entries(BUILD_PRESETS)) {
  console.log(name.padEnd(10), 'Auto:', pct(run(() => null, { alex: build })).padEnd(52), ' Aimed:', pct(run(policies['Aim open side, safe margin (0.6)'], { alex: build })));
}

console.log('\nWhere each build shows: Alex pressure shots into the open side (Aimed + pressure), per build.');
for (const [name, build] of Object.entries(BUILD_PRESETS)) {
  let speed = 0; let strokes = 0; let winners = 0; let reachFails = 0; let contacts = 0; let reach = 0;
  for (const sc of SCENARIOS) for (let seed = 1; seed <= N; seed += 1) {
    const p = new PracticePoint(sc, seed, undefined, { alex: build });
    while (!p.result && p.tick < 3600) p.step(null, away(p, -0.9, 0.6));
    for (const e of p.events) if (e.kind === 'stroke' && e.actor === 'alex') { contacts += 1; reach += e.reach; if (e.resolved === 'pressure') { speed += e.speed; strokes += 1; } }
    const last = p.events.filter(e => e.kind === 'stroke').at(-1);
    if (p.result?.winner === 'near' && p.result.reason === 'second_bounce' && last?.kind === 'stroke' && last.actor === 'alex') winners += 1;
    reachFails += 0;
  }
  console.log(name.padEnd(10), `pressure ball speed ${(speed / strokes).toFixed(1)} m/s`.padEnd(30), `Alex winners ${winners}/${3 * N}`.padEnd(22), `mean contact distance ${(reach / contacts).toFixed(2)} m`);
}
