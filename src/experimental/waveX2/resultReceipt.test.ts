import { describe, expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { type ArchiveCase } from '../bplus/archive';
import { compareToEquipped } from './gearCompare';
import { confirmReceiptPreparation, equipFromReceipt, receiptAction } from './resultReceipt';

function fixture() {
  const state = createArchiveCareer(1000, 'sport-stable');
  const receipt: ArchiveCase = {
    kind: 'earned', milestone: 'test', seq: 1, tier: 1, ppHalf: 4, cashCents: 120,
    draws: [
      { id: '1:shoes:rare', duplicate: false }, { id: '1:racket:epic', duplicate: true },
      { id: '1:shorts:rare', duplicate: false }, { id: '1:shoes:common', duplicate: false },
    ],
  };
  state.matchSeq = receipt.seq;
  state.archive!.cases = [receipt];
  state.archive!.owned = receipt.draws.map(d => d.id);
  return state;
}

describe('beta receipt actions', () => {
  it('does not equip mixed, equal or weaker gear as an upgrade', () => {
    // Current catalogue scales the same slot vector. Mixed is a presentation contract only.
    expect(receiptAction(false, 'mixed')).toBe('inspect');
    expect(receiptAction(false, compareToEquipped({ shoes: '1:shoes:epic' }, '2:shoes:common').verdict)).toBe('inspect');
    expect(receiptAction(false, compareToEquipped({ shoes: '1:shoes:epic' }, '1:shoes:common').verdict)).toBe('inspect');
    expect(receiptAction(false, compareToEquipped({ shoes: '1:shoes:common' }, '1:shoes:epic').verdict)).toBe('equip');
    expect(receiptAction(true, 'starter')).toBe('none');
  });
  it('equips each expressly chosen gain; rechecks the slot and rejects obsolete taps', () => {
    const s = fixture();
    const oldShorts = equipFromReceipt(s, '1:shorts:rare');
    const a = equipFromReceipt(s, '1:shoes:rare')(s);
    expect(a.archive!.equipped).toEqual({shoes:'1:shoes:rare'});
    expect(oldShorts(a)).toBe(a);
    expect(equipFromReceipt(a,'1:shoes:common')(a)).toBe(a);
    const b = equipFromReceipt(a, '1:shorts:rare')(a);
    expect(b.archive!.equipped).toEqual({shoes:'1:shoes:rare', shorts:'1:shorts:rare'});
    expect(b.archive!.cases).toBe(s.archive!.cases);
    expect(b.athlete).toBe(s.athlete);
    expect(b.matchSeq).toBe(1);
    expect(b.archive!.revision).toBe(s.archive!.revision + 2);
  });
  it('fences duplicates, unrelated items and a different set', () => {
    const s = fixture();
    expect(equipFromReceipt(s, '1:racket:epic')(s)).toBe(s);
    expect(equipFromReceipt(s, '1:shorts:epic')(s)).toBe(s);
    const next = { ...s, matchSeq: 2 };
    expect(equipFromReceipt(s, '1:shorts:rare')(next)).toBe(next);
  });
});

describe('Clubhouse result-to-match handoff', () => {
  const shown = fixture();
  const prepared = prepareDeltaMatch(shown, false, 'balanced');
  it('does not dismiss a result during the write or after a rejected/no-draft write', async () => {
    const dismiss = vi.fn();
    let finish!: (state: typeof shown | undefined) => void;
    const wait = confirmReceiptPreparation(new Promise(resolve => { finish = resolve; }), dismiss);
    expect(dismiss).not.toHaveBeenCalled();
    finish(undefined);
    expect(await wait).toBe(false);
    expect(await confirmReceiptPreparation(Promise.resolve(shown), dismiss)).toBe(false);
    expect(dismiss).not.toHaveBeenCalled();
  });
  it('dismisses only after a draft is committed', async () => {
    const dismiss = vi.fn();
    expect(await confirmReceiptPreparation(Promise.resolve(prepared), dismiss)).toBe(true);
    expect(dismiss).toHaveBeenCalledExactlyOnceWith(prepared);
  });
});
