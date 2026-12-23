import { describe, expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDelta, canPlayChampion, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { archiveModel, archivePurchaseAllowed, buyArchiveCase, type ArchiveCase } from '../bplus/archive';
import { startHomeProgram } from '../v10c/development';
import { compareToEquipped } from './gearCompare';
import { confirmReceiptPreparation, equipFromReceipt, receiptAction } from './resultReceipt';
import { earnedCaseForLastSet } from './waveX2Model';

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
  it('requires agreement between base and ordinary Live verdict before suggesting immediate fitting',()=>{
    expect(receiptAction(false,'upgrade','mixed')).toBe('inspect');
    expect(receiptAction(false,'upgrade','weaker')).toBe('inspect');
    expect(receiptAction(false,'mixed','upgrade')).toBe('inspect');
    expect(receiptAction(false,'upgrade','upgrade')).toBe('equip');
    expect(receiptAction(false,'starter','starter')).toBe('equip');
    expect(receiptAction(false,'equipped','equipped')).toBe('worn');
    expect(receiptAction(true,'starter','starter')).toBe('none');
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
  it('keeps the actual earned receipt and its equip review after a legal case purchase at the same set', () => {
    // Fixed disposable engine career. Both the earned receipt and available PP come from normal transactions.
    let s = createArchiveCareer(1796700000800, 'sport-stable');
    const request = { kind: 'sport' } as const;
    for (let i = 0; i < 6; i++) {
      const axes = ['power', 'agility', 'control'] as const;
      const axis = [...axes].sort((a,b) => s.athlete.axes[a] - s.athlete.axes[b])[0]!;
      s = improveDeltaAxis(advanceDelta(startHomeProgram(s, axis, true), s.clockMs + 300_000), axis);
      s = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s, canPlayChampion(s), 'balanced'), 'balanced'), 'balanced');
      const latest = s.archive!.cases.at(-1);
      if (latest?.kind === 'earned' && latest.seq === s.matchSeq && latest.draws.some(draw => !draw.duplicate) &&
          archivePurchaseAllowed(s, 1, request, s.archive!.revision)) break;
    }
    const original = s.archive!.cases.at(-1)!;
    expect(original).toMatchObject({ kind: 'earned', seq: s.matchSeq });
    expect(earnedCaseForLastSet(s)).toBe(original);
    const model = original.draws.find(draw => !draw.duplicate)!.id;
    const bought = buyArchiveCase(s, 1, request, s.archive!.revision);
    expect(bought.matchSeq).toBe(s.matchSeq);
    expect(bought.archive!.cases).toHaveLength(s.archive!.cases.length + 1);
    expect(bought.archive!.cases.at(-1)).toMatchObject({kind:'sport', seq:s.matchSeq, ppHalf:-24});
    const restored = deserializeDelta(serializeDelta(bought));
    expect(restored).not.toBeNull();
    expect(restored!.last).toEqual(s.last);
    expect(earnedCaseForLastSet(restored!)).toEqual(original);
    expect(equipFromReceipt(s, model)(restored!)).toBe(restored!); // The pre-purchase action is stale.
    const reviewed = equipFromReceipt(restored!, model)(restored!);
    expect(reviewed.archive!.equipped).toEqual({ [archiveModel(model).slot]: model });
    expect(reviewed.archive!.cases).toBe(restored!.archive!.cases);
    expect(reviewed.archive!.ppHalf).toBe(restored!.archive!.ppHalf);
    expect(reviewed.athlete).toBe(restored!.athlete);
  });

  it('does not relabel an older award or a current paid case as the current earned receipt', () => {
    const s = fixture();
    const bought: ArchiveCase = {
      kind:'sport', seq:s.matchSeq + 1, tier:1, ppHalf:-24, cashCents:0,
      draws:[{id:'1:jersey:common', duplicate:false}],
    };
    const next = {...s, matchSeq:s.matchSeq + 1, archive:{...s.archive!, cases:[...s.archive!.cases, bought]}};
    expect(earnedCaseForLastSet(next)).toBeUndefined();
    expect(equipFromReceipt(next, '1:shoes:rare')(next)).toBe(next);
  });

  it('fails closed for inconsistent multiple earned receipts for the same set', () => {
    const s = fixture();
    const first = s.archive!.cases[0]!;
    const duplicateClaim: ArchiveCase = {
      kind:'earned', milestone:'milestone:first-win', seq:s.matchSeq, tier:1, ppHalf:6, cashCents:0,
      draws:[{id:'1:jersey:common', duplicate:false}],
    };
    const ambiguous = {...s, archive:{...s.archive!, cases:[first, duplicateClaim]}};
    expect(earnedCaseForLastSet(ambiguous)).toBeUndefined();
    expect(equipFromReceipt(ambiguous, '1:shoes:rare')(ambiguous)).toBe(ambiguous);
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
