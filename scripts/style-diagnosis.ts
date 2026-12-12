// Why does Net Pressure beat Patient Defense? Variants of the style profile, same sets, matched seeds.
//   SETS=60 FROM=1 bun scripts/style-diagnosis.ts
import { LiveSet } from '../src/experimental/livePractice/liveSet';
import { PracticePoint, STYLE_PROFILES, type Style } from '../src/experimental/livePractice/simulation';

const SETS = Number(process.env.SETS ?? 60);
const FROM = Number(process.env.FROM ?? 1);
const base = JSON.parse(JSON.stringify(STYLE_PROFILES)) as typeof STYLE_PROFILES;
const reset = () => { for (const k of Object.keys(base) as Style[]) Object.assign(STYLE_PROFILES[k], base[k]); };
function run(near: Style, far: Style) {
  let wins = 0, points = 0, nearPts = 0, winners = 0, errors = 0, hits = 0;
  for (let n = 0; n < SETS; n += 1) {
    const set = new LiveSet(n % 2 ? 'far' : 'near');
    let i = 0;
    while (!set.winner && i < 300) {
      const spec = set.next();
      const p = new PracticePoint('serve', (FROM + n) * 1009 + i * 31 + spec.attempt, { near, far }, {}, 'near', { server: spec.server, attempt: spec.attempt, deuce: spec.deuce });
      for (let t = 0; t < 5400 && !p.result; t += 1) p.step(null);
      i += 1;
      const r = p.result ?? { winner: spec.team === 'near' ? 'far' as const : 'near' as const, reason: 'out' as const };
      if (set.record(r, p.hits)) { points += 1; if (r.winner === 'near') nearPts += 1; if (r.reason === 'second_bounce') winners += 1; else errors += 1; hits += p.hits; }
    }
    if (set.winner === 'near') wins += 1;
  }
  return `set win ${(100 * wins / SETS).toFixed(0)}%  point share ${(100 * nearPts / points).toFixed(1)}%  winners ${(100 * winners / points).toFixed(0)}% errors ${(100 * errors / points).toFixed(0)}%  hits/pt ${(hits / points).toFixed(1)}`;
}
const variants: [string, () => void][] = [
  ['as shipped (risk 0.9 / 1.0 / 1.3)', () => {}],
  ['equal risk (all 1.0)', () => { for (const k of Object.keys(STYLE_PROFILES) as Style[]) STYLE_PROFILES[k].risk = 1; }],
  ['aggression costs accuracy (attacking 1.15, defensive 0.9)', () => { STYLE_PROFILES.attacking.risk = 1.15; STYLE_PROFILES.defensive.risk = 0.9; }],
  ['equal position (attacking rest as balanced)', () => { STYLE_PROFILES.attacking.restLow = 5.0; STYLE_PROFILES.attacking.restHigh = 6.5; }],
  ['equal risk and position', () => { for (const k of Object.keys(STYLE_PROFILES) as Style[]) STYLE_PROFILES[k].risk = 1; STYLE_PROFILES.attacking.restLow = 5.0; STYLE_PROFILES.attacking.restHigh = 6.5; }],
];
console.log(`style-diagnosis sets=${SETS} seeds=${FROM}..${FROM + SETS - 1}; rows = Net Pressure (near) vs Patient Defense (far) and vs Balanced`);
for (const [name, apply] of variants) {
  reset(); apply();
  console.log(`${name}\n  NP vs PD: ${run('attacking', 'defensive')}\n  NP vs Bal: ${run('attacking', 'balanced')}\n  Bal vs PD: ${run('balanced', 'defensive')}`);
}
reset();
