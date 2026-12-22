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

it('builds an optional Legacy Wing from late Cash, which only raises the Peak ceiling and validates exactly', async () => {
  const { BASE_SEED } = await import('./trace');
  const { validInc, wingQuote, INC_VERSION_V2 } = await import('../../src/experimental/incrementalV02/state');
  const { peakMastery } = await import('../../src/experimental/peakMastery/peakMastery');
  let found: { delta: DeltaState; inc: import('../../src/experimental/incrementalV02/state').IncState } | undefined;
  for (let i = 0; i < 3 && !found; i++) {
    await playCareer(BASE_SEED + i, 'returning', 'rpg3', 1000, 'mixed', async (save, n) => {
      if (n === 1000 && save.inc?.legacyWings) found = { delta: save.delta, inc: save.inc };
    }, [], 1);
  }
  expect(found).toBeDefined();
  const { delta, inc } = found!;
  expect(inc.legacyWings).toBe(1);
  expect(validInc(inc, delta, INC_VERSION_V2, 'rpg3')).toBe(true);
  expect(wingQuote(inc)).toBe(15_000_000);
  expect(peakMastery(delta, inc)!.homeCap).toBe(9);
  expect(peakMastery(delta, { ...inc, legacyWings: undefined })!.homeCap).toBe(8);
  // Tampering: a wing that was never paid for, or a wing outside the 3.0 profile, is rejected.
  expect(validInc({ ...inc, legacyWings: 2 }, delta, INC_VERSION_V2, 'rpg3')).toBe(false);
  expect(validInc({ ...inc, legacyWings: 0 }, delta, INC_VERSION_V2, 'rpg3')).toBe(false);
  expect(validInc({ ...inc, tier: inc.tier - 1 }, delta, INC_VERSION_V2, 'rpg3')).toBe(false);
}, 300_000);
