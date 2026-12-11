// Mirrored, matched-seed tactical benchmark. Unfinished rallies are reported separately, never as wins.
// Run: bun scripts/style-benchmark.ts
import type { Team } from '../src/experimental/livePractice/ball';
import { PracticePoint, SCENARIOS, STEP, STYLES, type Style } from '../src/experimental/livePractice/simulation';

const N = Number(process.env.N ?? 100);
const LIMIT = 3600; // 60 simulated seconds
interface Cell { wins: number; losses: number; timeouts: number; n: number; secs: number; hits: number; depth: number; depthN: number; netTicks: number; lobs: number; reasons: Record<string, number> }
const empty = (): Cell => ({ wins: 0, losses: 0, timeouts: 0, n: 0, secs: 0, hits: 0, depth: 0, depthN: 0, netTicks: 0, lobs: 0, reasons: {} });

function play(a: Style, b: Style, aTeam: Team): Cell {
  const c = empty();
  for (const sc of SCENARIOS) for (let seed = 1; seed <= N; seed += 1) {
    const styles = aTeam === 'near' ? { near: a, far: b } : { near: b, far: a };
    const p = new PracticePoint(sc, seed, styles);
    while (!p.result && p.tick < LIMIT) {
      p.step(null);
      if (p.tick > 80) for (const x of p.athletes) if (x.team === aTeam) { c.depth += Math.abs(x.z); c.depthN += 1; if (Math.abs(x.z) < 3.2) c.netTicks += 1; }
    }
    c.n += 1; c.secs += p.tick * STEP; c.hits += p.hits;
    c.lobs += p.events.filter(e => e.kind === 'stroke' && e.action === 'lob' && p.athletes.find(x => x.id === e.actor)?.team === aTeam).length;
    if (!p.result) c.timeouts += 1;
    else {
      if (p.result.winner === aTeam) c.wins += 1; else c.losses += 1;
      const key = `${p.result.winner === aTeam ? 'W' : 'L'}:${p.result.reason}`;
      c.reasons[key] = (c.reasons[key] ?? 0) + 1;
    }
  }
  return c;
}

console.log(`Row style vs column style. Both sides mirrored, ${SCENARIOS.length} scenarios x ${N} matched seeds x 2 sides per cell.`);
console.log('win% = wins / decided points. TO = timeouts (60 s) as % of all points.\n');
for (const a of STYLES) for (const b of STYLES) {
  if (STYLES.indexOf(b) < STYLES.indexOf(a)) continue;
  const x = play(a, b, 'near'); const y = play(a, b, 'far');
  const t = empty();
  for (const k of ['wins', 'losses', 'timeouts', 'n', 'secs', 'hits', 'depth', 'depthN', 'netTicks', 'lobs'] as const) t[k] = x[k] + y[k];
  for (const r of [x, y]) for (const [k, v] of Object.entries(r.reasons)) t.reasons[k] = (t.reasons[k] ?? 0) + v;
  const decided = t.wins + t.losses;
  const top = Object.entries(t.reasons).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([k, v]) => `${k} ${(100 * v / t.n).toFixed(0)}%`).join(', ');
  console.log(`${a.padEnd(9)} vs ${b.padEnd(9)} ${a} win ${(100 * t.wins / decided).toFixed(0)}%  TO ${(100 * t.timeouts / t.n).toFixed(0)}%  len ${(t.secs / t.n).toFixed(1)}s  hits ${(t.hits / t.n).toFixed(1)}  ${a} depth ${(t.depth / t.depthN).toFixed(1)}m net ${(100 * t.netTicks / t.depthN).toFixed(0)}% lobs/pt ${(t.lobs / t.n).toFixed(2)}`);
  console.log(`   causes: ${top}`);
}
