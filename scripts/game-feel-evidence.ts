// Deterministic evidence for the live-practice game-feel wave. Run: bun scripts/game-feel-evidence.ts
import { LocomotionTracker } from '../src/experimental/livePractice/locomotion';
import { PracticePoint, SCENARIOS, STEP, STYLES, type Direction, type Scenario, type Style } from '../src/experimental/livePractice/simulation';

const pct = (n: number, d: number) => `${(100 * n / d).toFixed(0)}%`;

console.log('## Locomotion: sprite-pose changes per athlete-second (auto rallies, 3 scenarios x 24 seeds)');
{
  let legacy = 0; let tracked = 0; let athleteSeconds = 0; let sideFlipsLegacy = 0; let sideFlipsTracked = 0;
  for (const sc of SCENARIOS) for (let seed = 1; seed <= 24; seed += 1) {
    const p = new PracticePoint(sc, seed); const tr = new LocomotionTracker();
    const lastL = new Map<string, string>(); const lastT = new Map<string, string>();
    while (!p.result && p.tick < 1800) {
      p.step(null); athleteSeconds += 4 * STEP;
      for (const a of p.athletes) {
        const l = a.stroke ? 'stroke' : Math.hypot(a.vx, a.vz) > 0.35 ? (a.vx < 0 ? 'run_left' : 'run_right') : 'ready';
        const r = tr.resolve(a, p.tick).action; const t = a.stroke ? 'stroke' : r;
        const pl = lastL.get(a.id); const pt = lastT.get(a.id);
        if (pl && pl !== l) { legacy += 1; if (pl.startsWith('run') && l.startsWith('run')) sideFlipsLegacy += 1; }
        if (pt && pt !== t) { tracked += 1; if (pt.startsWith('run') && t.startsWith('run')) sideFlipsTracked += 1; }
        lastL.set(a.id, l); lastT.set(a.id, t);
      }
    }
  }
  console.log(`legacy ${(legacy / athleteSeconds).toFixed(2)}/s (left<->right flips ${(sideFlipsLegacy / athleteSeconds).toFixed(2)}/s)`);
  console.log(`tracked ${(tracked / athleteSeconds).toFixed(2)}/s (left<->right flips ${(sideFlipsTracked / athleteSeconds).toFixed(2)}/s)`);
}

console.log('\n## Rally pace (simulation is unchanged; presentation pace multiplies wall-clock time)');
{
  const secs: number[] = []; const hitsA: number[] = [];
  for (const sc of SCENARIOS) for (let seed = 1; seed <= 100; seed += 1) {
    const p = new PracticePoint(sc, seed); while (!p.result && p.tick < 3600) p.step(null);
    secs.push(p.tick * STEP); hitsA.push(p.hits);
  }
  const mean = secs.reduce((a, b) => a + b, 0) / secs.length;
  const hits = hitsA.reduce((a, b) => a + b, 0) / hitsA.length;
  const ball = 0; void ball;
  for (const pace of [1, 0.85, 0.75]) console.log(`pace ${pace.toFixed(2)}x: mean point ${(mean / pace).toFixed(1)} s on screen, ${(hits / (mean / pace)).toFixed(2)} strokes/s`);
}

console.log('\n## Tactical styles: win % of row style vs column style (sides averaged, 3 scenarios x 80 seeds) and mean point length');
{
  const N = 80; const win: Record<string, number> = {}; const len: Record<string, number> = {};
  for (const a of STYLES) for (const b of STYLES) {
    let w = 0; let s = 0;
    for (const sc of SCENARIOS) for (let seed = 1; seed <= N; seed += 1) {
      const p = new PracticePoint(sc, seed, { near: a, far: b }); while (!p.result && p.tick < 3600) p.step(null);
      if (p.result?.winner === 'near') w += 1; s += p.tick * STEP;
    }
    win[a + b] = w / (3 * N); len[a + b] = s / (3 * N);
  }
  for (const a of STYLES) console.log(a.padEnd(10), STYLES.map(b => `${b.slice(0, 4)} ${(100 * (win[a + b] + 1 - win[b + a]) / 2).toFixed(0)}% / ${((len[a + b] + len[b + a]) / 2).toFixed(0)}s`).join(' | '));
}

console.log('\n## Positive agency: Alex-only manual policy vs competent Auto from identical start states (balanced vs balanced, 300 seeds)');
{
  const toward = (p: PracticePoint, x: number, z: number): Direction => {
    const a = p.athletes[0]; const dx = x - a.x; const dz = z - a.z; const d = Math.hypot(dx, dz);
    return d < 0.25 ? { x: 0.001, z: 0 } : { x: dx / d, z: dz / d };
  };
  const policies: Record<string, (p: PracticePoint) => Direction | null> = {
    'Auto': () => null,
    'Hold the back, shadow the ball side': p => p.ball.hitter === 'near' && p.hits > 0 ? toward(p, p.ball.x > 0 ? 1.2 : -1.2, 6.3) : null,
    'Rush the net after hitting': p => p.ball.hitter === 'near' && p.hits > 0 ? toward(p, -1.4, 5.0) : null,
    'Walk away from the ball (poor decision)': p => p.tick > 78 && p.tick < 150 ? { x: 1, z: 0 } : null,
  };
  const N = 300;
  for (const [name, policy] of Object.entries(policies)) {
    const row = (SCENARIOS as readonly Scenario[]).map(sc => {
      let w = 0;
      for (let seed = 1; seed <= N; seed += 1) { const p = new PracticePoint(sc, seed); while (!p.result && p.tick < 3600) p.step(policy(p)); if (p.result?.winner === 'near') w += 1; }
      return `${sc} ${pct(w, N)}`;
    });
    console.log(name.padEnd(42), row.join(' | '));
  }
}
void ({} as Style);
