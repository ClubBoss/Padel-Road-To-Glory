// Deterministic career-state fixtures for baseline vs challenger comparison.
// Uses only public engine functions; no economy or reward logic is changed.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { prepareDeltaMatch, lockDeltaTactic, settleDeltaMatch, improveDeltaAxis, advanceDelta, canPlayChampion } from '../../src/experimental/w19/deltaEngine';
import { startHomeProgram } from '../../src/experimental/v10c/development';
import { archivePurchaseAllowed, buyArchiveCase, equipArchiveModel } from '../../src/experimental/bplus/archive';
import { serializeDelta } from '../../src/experimental/w19/deltaStorage';

const out = process.argv[2] ?? '/tmp/states';
mkdirSync(out, { recursive: true });
const axes = ['power', 'agility', 'control'] as const;
const seed = process.env.SEED_AGO_HOURS ? Date.now() - Number(process.env.SEED_AGO_HOURS) * 3600000 : 1_800_000_000_000;
let s = createArchiveCareer(seed, 'sport-stable');
const save = (name: string) => writeFileSync(`${out}/${name}.json`, JSON.stringify({ raw: serializeDelta(s), wins: s.wins, matches: s.matchSeq }));
save('fresh');
const request = { kind: 'sport' } as const;
const seen = new Set<string>();
for (let i = 1; i <= 40; i++) {
  const a = [...axes].sort((x, y) => s.athlete.axes[x] - s.athlete.axes[y])[0];
  s = advanceDelta(startHomeProgram(s, a, true), s.clockMs + 300000);
  s = improveDeltaAxis(s, a);
  const champion = canPlayChampion(s);
  s = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s, champion, 'balanced', champion && s.cleared === 4 ? 'glass' : undefined), 'balanced'), 'balanced');
  for (const tier of [1, 2] as const) if (archivePurchaseAllowed(s, tier, request as never, s.archive!.revision)) {
    s = buyArchiveCase(s, tier, request as never, s.archive!.revision);
    const d = s.archive!.cases.at(-1)!.draws[0]!;
    if (!d.duplicate && process.env.EQUIP !== '0') s = equipArchiveModel(s, d.id, s.archive!.revision);
    const key = d.duplicate ? 'duplicate' : d.id.split(':')[2]!;
    if (!seen.has(key)) { seen.add(key); save(`reward-${key}`); console.log('reward state', key, d.id, 'after set', i); }
  }
  if (i === 3) save('early');
  if (i === 12) save('mid');
  if (i === 40) save('late');
}
console.log('wins', s.wins, 'titles', s.titles, 'owned', s.archive?.owned.length);

