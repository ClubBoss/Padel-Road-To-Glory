import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { freshArchive, type ArchiveCase, type ModelId } from '../bplus/archive';
import { freshLiving } from '../livingHome/rules';
import { compareToEquipped } from '../waveX2/gearCompare';
import { startingAxis } from '../waveX2/KitFittingPanel';
import { CONVERGENCE_SCALE, setupBuilds, type SportingSetup } from '../livePractice/sportingSetup';
import { axis } from '../livePractice/simulation';
import earned from '../matchHighlights/earned-rally.fixture.json';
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
    expect(ctx?.roleNote).toContain('same tier and rarity budget');
  });

  it('explains when a merged lower-rarity item beats or matches nominal higher rarity', () => {
    const worn: ModelId = '2:shoes:epic';
    const cand: ModelId = '2:shoes:rare';
    // 10 duplicate copies -> Level V Rare matches Epic I under rarityOverlapV1 / kitPoints
    const state = makeState([worn, cand], { shoes: worn }, [dupCase(cand, 10)]);
    const cmp = compareToEquipped(state.archive!.equipped, cand, state.archive);
    const ctx = gearCompareContext(state, cand, cmp);
    expect(cmp.verdict).toBe('equal');
    expect(ctx?.mergeValueNote).toContain('Level 5');
    expect(ctx?.mergeValueNote).toContain('Epic Level 1');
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
      ...earned.setup, courtLawV1: 1,
      kitLawV1: { v: 1, bare, points, mate: 0 },
      depthLawV1: { v: 1, rise: 0, ranks },
      athletes: earned.setup.athletes,
    } as unknown as SportingSetup;
    const kernel = setupBuilds(setup, CONVERGENCE_SCALE).alex!;
    const expectedPower = (axis(kernel.power) * 5 + 5).toFixed(2);
    expect(startingAxis(setup, 'power')).toBe(expectedPower);
    expect(startingAxis(setup, 'power')).not.toBe((bare.power + points.power).toFixed(2));
    for (const a of ['power','agility','control'] as const) expect(startingAxis(setup,a)).toBe((axis(kernel[a])*5+5).toFixed(2));
    expect(Number(startingAxis(setup,'power'))).toBeLessThanOrEqual(20);
  });
});
