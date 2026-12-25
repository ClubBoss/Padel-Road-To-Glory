import { describe, expect, it } from 'vitest';
import { courtLawBuilds } from './courtLaw';
import { hasTitleEaseMark, titleEase } from './titleEase';

const card = { power: 9, agility: 9, control: 9 };
const setup = { courtLawV1: 1 as const, shotSkillV1: 1 as const, rivalName: 'Camila & Diego', frontierIndex: 1, champion: true, chemistry: 0,
  styles: { near: 'balanced' as const, far: 'attacking' as const }, athletes: [card, card, card, card].map(effective => ({ effective })) };

describe('title ease 1', () => {
  it('lowers only the title pair of the second club, and nobody on our side', () => {
    const plain = courtLawBuilds(setup), eased = courtLawBuilds({ ...setup, titleEaseV1: 1 });
    expect(eased.mia!.power).toBeLessThan(plain.mia!.power); expect(eased.leo!.control).toBeLessThan(plain.leo!.control);
    expect([eased.alex, eased.mateo]).toEqual([plain.alex, plain.mateo]);
    for (const other of [{ champion: false }, { frontierIndex: 0 }, { frontierIndex: 2 }, { frontierIndex: 3 }])
      expect(courtLawBuilds({ ...setup, ...other, titleEaseV1: 1 })).toEqual(courtLawBuilds({ ...setup, ...other }));
  });
  it('is off without the mark and in an Arena cup', () => {
    expect([titleEase({ frontierIndex: 1, champion: true }), titleEase({ titleEaseV1: 1, frontierIndex: 1, champion: true, arenaEvent: 'x' }), titleEase({ titleEaseV1: 1, courtLawV1: 2, frontierIndex: 1, champion: true })]).toEqual([0, 0, 0]);
    expect([hasTitleEaseMark({ titleEaseV1: 2 }), hasTitleEaseMark({})]).toEqual([true, false]);
  });
});
