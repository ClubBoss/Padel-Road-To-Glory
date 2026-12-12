// Per-scenario, per-cause comparison of Alex builds under Auto (Balanced vs Balanced, others neutral).
// Run: bun scripts/control-investigation.ts   (seeds 1-150 discovery, 1001-1150 holdout)
import { BUILD_PRESETS, HOLDOUT_SCENARIOS, PracticePoint, SCENARIOS, type Builds } from '../src/experimental/livePractice/simulation';
const N = Number(process.env.SEEDS ?? 150);
function run(sc: string, from: number, builds: Builds) {
  const r: Record<string, number> = { n: 0, win: 0 }; const first: Record<string, number> = {};
  for (let seed = from; seed < from + N; seed += 1) {
    const p = new PracticePoint(sc as never, seed, undefined, builds);
    while (!p.result && p.tick < 3600) p.step(null);
    r.n += 1; if (p.result?.winner === 'near') r.win += 1;
    const key = p.result ? `${p.result.winner === 'near' ? 'W' : 'L'}:${p.result.reason}` : 'TO';
    r[key] = (r[key] ?? 0) + 1;
    const f = p.events.find(e => e.kind === 'stroke'); if (f?.kind === 'stroke') first[f.actor] = (first[f.actor] ?? 0) + 1;
  }
  return { r, first };
}
console.log(`control-investigation seeds/scenario=${N}; win% of all points, then top causes (W=near wins, L=near loses)`);
for (const [set, list, from] of [['discovery', SCENARIOS, 1], ['holdout', HOLDOUT_SCENARIOS, 1001]] as const) for (const sc of list) {
  for (const [name, b] of Object.entries(BUILD_PRESETS)) {
    const { r } = run(sc, from, { alex: b });
    const causes = Object.entries(r).filter(([k]) => k !== 'n' && k !== 'win').sort((a, b2) => b2[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${(100 * v / r.n).toFixed(0)}%`).join(' ');
    console.log(`${set.padEnd(9)} ${sc.padEnd(9)} ${name.padEnd(9)} win ${(100 * r.win / r.n).toFixed(0).padStart(3)}%  ${causes}`);
  }
}
