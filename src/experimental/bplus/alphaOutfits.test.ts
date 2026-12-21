import { describe, expect, it } from 'vitest';
import { ALPHA_OUTFIT_SLOTS, activeAlphaOutfitStyle, alphaOutfitBonus, describeAlphaOutfits, describeAlphaOutfitStyles, describeAlphaRarityOutfits } from './alphaOutfits';
import { ARCHIVE_MODELS, archiveBonus, archiveModel, freshArchive, type ArchiveProgress } from './archive';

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

describe('isolated exact Movement and Precision outfit recipes', () => {
  const movement = ['1:jersey:common', '1:shorts:rare', '1:shoes:rare', '1:wristband:common'] as const;
  const precision = ['1:jersey:rare', '1:shorts:common', '1:shoes:common', '1:wristband:rare'] as const;
  const rackets = ['1:racket:common', '1:racket:rare'] as const;
  const grip = '1:overgrip:epic' as const;
  const wornMovement = { jersey: movement[0], shorts: movement[1], shoes: movement[2], wristband: movement[3] };
  const wornPrecision = { jersey: precision[0], shorts: precision[1], shoes: precision[2], wristband: precision[3] };
  const wornMixed = { jersey: movement[0], shorts: precision[1], shoes: movement[2], wristband: precision[3] };
  const owned = [...new Set([...movement, ...precision, ...rackets, grip])];

  it('keeps the same budget and exact existing model identity, highlighting both available styles', () => {
    const options = describeAlphaOutfitStyles({ owned, equipped: {} });
    expect(options.map(r => [r.id, r.pieces.map(p => p.id), r.ownedCount, r.wornCount]))
      .toEqual([['movement', movement, 4, 0], ['precision', precision, 4, 0]]);
    for (const option of options) {
      expect(option.pieces.map(p => archiveModel(p.id).grade).sort()).toEqual(['common', 'common', 'rare', 'rare']);
      expect(option.pieces.some(p => /racket|overgrip/.test(p.id))).toBe(false);
    }
    expect(describeAlphaOutfitStyles({ owned: ['1:racket:rare'], equipped: {} })).toEqual([]);
  });

  it('applies bounded distinct contributions, independently of racket and grip', () => {
    for (const racket of rackets) {
      const independentGear = { racket, overgrip: grip };
      const agile = { owned, equipped: { ...wornMovement, ...independentGear } };
      expect(activeAlphaOutfitStyle(agile)?.id).toBe('movement');
      expect(alphaOutfitBonus(agile)).toEqual({ agility: .1, control: 0 });
      const controlled = { owned, equipped: { ...wornPrecision, ...independentGear } };
      expect(activeAlphaOutfitStyle(controlled)?.id).toBe('precision');
      expect(alphaOutfitBonus(controlled)).toEqual({ agility: 0, control: .1 });
    }
  });

  it('does not grant a bonus merely for owning a set, mixing a kit or wearing unowned IDs', () => {
    const mixed = { owned, equipped: wornMixed };
    expect(describeAlphaOutfitStyles(mixed).map(r => [r.ownedCount, r.wornCount])).toEqual([[4, 2], [4, 2]]);
    expect(alphaOutfitBonus(mixed)).toEqual({ agility: 0, control: 0 });
    expect(alphaOutfitBonus({ owned: [...movement.slice(0, 3)], equipped: wornMovement })).toEqual({ agility: 0, control: 0 });
    expect(alphaOutfitBonus()).toEqual({ agility: 0, control: 0 });
  });

  it('puts the same-budget mixed alternative between the specialties on both axes', () => {
    const total = (equipped: ArchiveProgress['equipped']) => {
      const base = archiveBonus(equipped);
      const fit = alphaOutfitBonus({ owned, equipped });
      return { agility: base.agility + fit.agility, control: base.control + fit.control };
    };
    expect(Object.values(wornMixed).map(id => archiveModel(id).grade).sort()).toEqual(['common', 'common', 'rare', 'rare']);
    const mov = total(wornMovement), prec = total(wornPrecision), hybrid = total(wornMixed);
    expect(mov.agility).toBeGreaterThan(hybrid.agility);
    expect(prec.control).toBeGreaterThan(hybrid.control);
    expect(hybrid.agility).toBeGreaterThan(prec.agility);
    expect(hybrid.control).toBeGreaterThan(mov.control);
    expect(mov.agility).toBeCloseTo(2.335);
    expect(mov.control).toBeCloseTo(.89);
    expect(prec.agility).toBeCloseTo(1.905);
    expect(prec.control).toBeCloseTo(1.05);
    expect(hybrid.agility).toBeCloseTo(2.1);
    expect(hybrid.control).toBeCloseTo(.98);
  });
});

describe('independent same-rarity cosmetic outfit collection overlay', () => {
  it('offers only complete legal catalog recipes for actually discovered tiers', () => {
    const outfits = describeAlphaRarityOutfits({ owned: ['1:jersey:common', '2:shoes:rare', '3:shorts:legendary', '4:wristband:epic'], equipped: {} });
    expect(outfits.map(o => o.id)).toEqual([
      '1:common', '1:rare', '1:epic', '2:common', '2:rare', '2:epic',
      '3:common', '3:rare', '3:epic', '3:legendary', '4:common', '4:rare', '4:epic', '4:legendary',
    ]);
    for (const outfit of outfits) {
      expect(outfit.pieces.map(p => p.slot)).toEqual(ALPHA_OUTFIT_SLOTS);
      expect(outfit.pieces.every(p => archiveModel(p.id).grade === outfit.rarity)).toBe(true);
      expect(outfit.pieces.every(p => archiveModel(p.id).tier === outfit.tier)).toBe(true);
    }
    expect(describeAlphaRarityOutfits({ owned: ['4:overgrip:legendary', '4:racket:rare'], equipped: {} })).toEqual([]);
  });

  it.each(['common', 'rare', 'epic', 'legendary'] as const)('recognizes a collected %s recipe exactly once and separately from wear', rarity => {
    const owned = ARCHIVE_MODELS.filter(x => x.tier === 3 && x.grade === rarity).map(x => x.id);
    const worn = Object.fromEntries(ALPHA_OUTFIT_SLOTS.map(slot => [slot, `3:${slot}:${rarity}`]));
    const alwaysOwned = [...owned, ...owned];
    const marked = describeAlphaRarityOutfits({ owned: alwaysOwned, equipped: worn });
    expect(marked.filter(outfit => outfit.collected).map(o => o.id)).toEqual([`3:${rarity}`]);
    expect(marked.find(o => o.collected)).toMatchObject({ ownedCount: 4, wornCount: 4, fullyWorn: true });
    const afterSwitch = describeAlphaRarityOutfits({ owned: alwaysOwned, equipped: {} });
    expect(afterSwitch.find(o => o.collected)).toMatchObject({ id: `3:${rarity}`, ownedCount: 4, wornCount: 0, fullyWorn: false });
    expect(alphaOutfitBonus({ owned: alwaysOwned, equipped: worn })).toEqual({ agility: 0, control: 0 });
  });

  it('does not combine different rarity/tier, count orphan IDs, or trust unowned equipped items', () => {
    const archive = { owned: ['1:jersey:legendary', '1:jersey:rare', '1:shorts:common', '1:shoes:rare', '2:wristband:rare'], equipped: {
      jersey: '1:jersey:rare', shorts: '1:shorts:rare', shoes: '1:shoes:rare', wristband: '1:wristband:rare',
    } } as unknown as ArchiveProgress;
    const rows = describeAlphaRarityOutfits(archive);
    expect(rows.every(row => !row.collected && !row.fullyWorn)).toBe(true);
    expect(rows.find(row => row.id === '1:rare')).toMatchObject({ ownedCount: 2, wornCount: 2 });
  });
});
