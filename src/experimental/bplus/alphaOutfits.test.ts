import { describe, expect, it } from 'vitest';
import { ALPHA_OUTFIT_SLOTS, describeAlphaOutfits } from './alphaOutfits';
import { ARCHIVE_MODELS, freshArchive, type ArchiveProgress } from './archive';

describe('isolated four-piece named archive outfit recognition', () => {
  const set = { ...freshArchive('sport-stable'), owned: [
    '1:jersey:common', '1:jersey:rare', '1:shorts:epic', '1:shoes:rare', '1:wristband:common',
    '2:shoes:common', '2:racket:rare', '2:overgrip:common',
  ] } satisfies ArchiveProgress;

  it('recognizes an existing 4/4 collection at any rarity without needing to wear or upgrade it', () => {
    const out = describeAlphaOutfits(set);
    expect(out.map(x => [x.tier, x.ownedCount, x.wornCount, x.collected, x.fullyWorn]))
      .toEqual([[1, 4, 0, true, false], [2, 1, 0, false, false]]);
    expect(out[0]?.slots[0]).toEqual({
      slot: 'jersey', ownedIds: ['1:jersey:common', '1:jersey:rare'], wornId: null,
    });
    expect(describeAlphaOutfits(set)).toEqual(out);
  });

  it('keeps independent racket and overgrip and allows mixed outfits without losing collection recognition', () => {
    const equipped = {
      jersey: '1:jersey:rare', shorts: '1:shorts:epic', wristband: '1:wristband:common',
      shoes: '1:shoes:rare', racket: '2:racket:rare', overgrip: '2:overgrip:common',
    } as const;
    expect(describeAlphaOutfits({ ...set, equipped })[0]?.fullyWorn).toBe(true);
    const mixed = describeAlphaOutfits({ ...set, equipped: { ...equipped, shoes: '2:shoes:common' } });
    expect(mixed.map(x => [x.ownedCount, x.wornCount, x.collected, x.fullyWorn]))
      .toEqual([[4, 3, true, false], [1, 1, false, false]]);
    expect(set.equipped).toEqual({});
  });

  it('ignores invalid or misplaced items, duplicate IDs, and gear-only interests', () => {
    expect(describeAlphaOutfits()).toEqual([]);
    expect(describeAlphaOutfits({ owned: ['2:racket:rare', '2:overgrip:common'], equipped: {} })).toEqual([]);
    const bad = { owned: ['1:jersey:legendary', '1:jersey:common', '1:jersey:common'], equipped: { jersey: '1:jersey:rare', shorts: '1:jersey:common' } } as unknown as ArchiveProgress;
    expect(describeAlphaOutfits(bad).map(x => [x.ownedCount, x.wornCount, x.collected])).toEqual([[1, 0, false]]);
  });

  it('reflects catalog constraints: real tier series, not a second same-tier family', () => {
    for (const slot of ALPHA_OUTFIT_SLOTS) {
      const tierOneCommon = ARCHIVE_MODELS.filter(x => x.tier === 1 && x.slot === slot && x.grade === 'common');
      expect(tierOneCommon).toHaveLength(1);
    }
    const tierTwo = ARCHIVE_MODELS.filter(x => x.tier === 2 && x.grade === 'common').map(x => x.id);
    expect(describeAlphaOutfits({ owned: tierTwo, equipped: {} }).map(x => [x.tier, x.ownedCount, x.collected]))
      .toEqual([[2, 4, true]]);
  });
});
