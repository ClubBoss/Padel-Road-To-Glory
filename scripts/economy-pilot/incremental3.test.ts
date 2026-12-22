import { expect, it } from 'vitest';
import { archiveModel, LEGENDARY_GUARANTEE, legendaryDryCases, validArchive } from '../../src/experimental/bplus/archive';
import type { DeltaState } from '../../src/experimental/w19/deltaEngine';
import { playCareer, type Profile } from './playable';

async function finalState(profile: Profile) {
  let last: DeltaState | undefined;
  await playCareer(1796800400000, 'active', profile, 1000, 'mixed', async (save, n) => { if (n === 1000) last = save.delta; });
  return last!;
}

it('guarantees a missing Legendary every few tier cases in 3.0 only, and the archive still replays exactly', async () => {
  const [rpg3, challenger] = [await finalState('rpg3'), await finalState('challenger')];
  const guaranteed = (s: DeltaState) => s.archive!.cases.flatMap(c => c.draws).filter(d => d.protection === 'legendary');
  expect(guaranteed(challenger)).toHaveLength(0);
  expect(guaranteed(rpg3).length).toBeGreaterThan(0);
  for (const d of guaranteed(rpg3)) expect(archiveModel(d.id).grade).toBe('legendary');
  expect(guaranteed(rpg3).every(d => !d.duplicate)).toBe(true);
  expect(validArchive(rpg3)).toBe(true);
  expect(legendaryDryCases(rpg3.archive!, 4)).toBeLessThan(LEGENDARY_GUARANTEE);
  const legendaries = (s: DeltaState) => s.archive!.owned.filter(id => archiveModel(id).grade === 'legendary').length;
  expect(legendaries(rpg3)).toBeGreaterThan(legendaries(challenger));
  expect(legendaries(rpg3)).toBeLessThanOrEqual(12);
}, 120_000);
