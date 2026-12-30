import { describe, expect, it } from 'vitest';
import { courtLawBuilds } from './courtLaw';
import { hasRallyLawMark, helpedPerk, RALLY_HELP, rallyHelp } from './rallyLaw';

const card = { power: 5, agility: 5, control: 5 };
const setup = { courtLawV1: 1 as const, shotSkillV1: 1 as const, rivalName: 'Mia & Leo', frontierIndex: 0, champion: false, chemistry: 0,
  styles: { near: 'balanced' as const, far: 'balanced' as const }, athletes: [card, card, card, card].map(effective => ({ effective })) };

describe('rally law 1', () => {
  it('gives all four players the same help and leaves their strength alone', () => {
    const plain = courtLawBuilds(setup), helped = courtLawBuilds({ ...setup, rallyLawV1: 1 }), help = RALLY_HELP[0]!;
    for (const id of ['alex', 'mateo', 'mia', 'leo'] as const) {
      const { perk, wait, ...rest } = helped[id]!, { perk: before, ...same } = plain[id]!;
      expect(rest).toEqual(same); expect(wait).toBe(help.wait);
      expect(perk!.lob! - (before?.lob ?? 0)).toBeCloseTo(help.plain); expect(perk!.smash! - (before?.smash ?? 0)).toBeCloseTo(help.smash);
    }
  });
  it('fades club by club and is gone at the fourth', () => {
    expect(RALLY_HELP.map(h => h.plain)).toEqual([...RALLY_HELP.map(h => h.plain)].sort((a, b) => b - a));
    expect(courtLawBuilds({ ...setup, frontierIndex: 3, rallyLawV1: 1 })).toEqual(courtLawBuilds({ ...setup, frontierIndex: 3 }));
  });
  it('is off without the mark, in an Arena cup and after the Crown', () => {
    expect([rallyHelp({ frontierIndex: 0 }), rallyHelp({ rallyLawV1: 1, frontierIndex: 0, arenaEvent: 'glass' }), rallyHelp({ rallyLawV1: 1, frontierIndex: 0, groundV1: 0 })]).toEqual([undefined, undefined, undefined]);
    expect([hasRallyLawMark({ rallyLawV1: 2 }), hasRallyLawMark({})]).toEqual([true, false]);
  });
  it('adds to what a player already does better', () => {
    expect(helpedPerk({ plain: 1, smash: 2, wait: 1 }, { smash: 3, lob: .5 })).toMatchObject({ smash: 5, lob: 1.5, forehand: 1, overhead_finish: 2 });
  });
});
