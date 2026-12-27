import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { freshArchive, type ArchiveCase, type ModelId } from '../bplus/archive';
import { freshLiving } from '../livingHome/rules';
import { compareToEquipped } from '../waveX2/gearCompare';
import { startingAxis } from '../waveX2/KitFittingPanel';
import { dressedCourt } from '../livePractice/kitLaw';
import { talentLean } from '../livePractice/depthLaw';
import type { SportingSetup } from '../livePractice/sportingSetup';
import { gearCompareContext } from './gearCompareContext';

const makeState = (owned: ModelId[], equipped: DeltaState['archive'] extends infer A ? A extends { equipped: infer E } ? E : never : never, cases: ArchiveCase[] = [], living = false): DeltaState => ({
  ...createDelta(1796800400000),
  ...(living ? { livingV1: freshLiving() } : {}),
  archive: {
    ...freshArchive('sport-stable'),
    racketRolesV1: 1,
    rarityOverlapV1: 1,
    equipmentMastery: 1,
    owned,
    equipped,
    cases,
  },
});

const dupCase = (id: ModelId, count: number): ArchiveCase => ({
  kind: 'earned',
  milestone: `m:${id}`,
  seq: 1,
  tier: 2,
  draws: Array.from({ length: count }, () => ({ id, duplicate: true })),
  ppHalf: 0,
  cashCents: 0,
  masteryChest: { version: 1, bonusPpHalf: 0, pricePpHalf: 0 },
});

describe('contextual gear comparison & truthful court-law kit scale', () => {
  it('explains same-tier Drive vs Precision racket role trade-offs without auto-equipping', () => {
    const worn: ModelId = '2:racket:rare:drive';
    const cand: ModelId = '2:racket:rare:precision';
    const state = makeState([worn, cand], { racket: worn });
    const cmp = compareToEquipped(state.archive!.equipped, cand, state.archive);
    const ctx = gearCompareContext(state, cand, cmp);
    expect(ctx?.roleNote).toContain('Precision role');
    expect(ctx?.roleNote).toContain('same tier budget');
  });

  it('explains when a merged lower-rarity item beats or matches nominal higher rarity', () => {
    const worn: ModelId = '2:shoes:epic';
    const cand: ModelId = '2:shoes:rare';
    // 10 duplicate copies -> Level V Rare matches Epic I under rarityOverlapV1 / kitPoints
    const state = makeState([worn, cand], { shoes: worn }, [dupCase(cand, 10)]);
    const cmp = compareToEquipped(state.archive!.equipped, cand, state.archive);
    const ctx = gearCompareContext(state, cand, cmp);
    expect(cmp.verdict).toBe('equal');
    expect(ctx?.mergeValueNote).toContain('Merge V');
    expect(ctx?.mergeValueNote).toContain('Epic I');
  });

  it('shows exact Living Home gear requirement impact (meets, narrows, or drops below gate)', () => {
    const worn: ModelId = '1:racket:common:drive';
    const strong: ModelId = '4:racket:epic:drive';
    const state = makeState([worn, strong], { racket: worn }, [], true);
    const cmp = compareToEquipped(state.archive!.equipped, strong, state.archive);
    const meets = gearCompareContext(state, strong, cmp, { title: 'Open Cup', need: 6 });
    expect(meets?.livingGateNote).toContain('Meets Open Cup (6)');
    const stillShort = gearCompareContext(state, strong, cmp, { title: 'World Cup', need: 16 });
    expect(stillShort?.livingGateNote).toContain('short of World Cup (16)');
  });

  it('reports actual court-law build in KitFittingPanel instead of misleading bare + points', () => {
    const bare = { power: 24, agility: 20, control: 18 };
    const points = { power: 5.5, agility: 3.0, control: 4.0 };
    const ranks = { power: 6, agility: 2, control: 1 };
    const setup = {
      kitLawV1: { v: 1, bare, points, mate: 0 },
      depthLawV1: { v: 1, rise: 0, ranks },
      athletes: [{ effective: { power: 29.5, agility: 23, control: 22 } }],
    } as unknown as SportingSetup;
    const expectedPower = (dressedCourt(bare, points).power + talentLean(ranks).power).toFixed(2);
    expect(startingAxis(setup, 'power')).toBe(expectedPower);
    expect(startingAxis(setup, 'power')).not.toBe((bare.power + points.power).toFixed(2));
  });
});
