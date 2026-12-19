import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { focusKitFitting, focusableAxes, kitLean } from './kitFocus';
import { applyKitFitting, createKitFitting, kitFittingPreview } from './kitFitting';

function fixture(): DeltaState {
  const base = createArchiveCareer(1000, 'sport-stable');
  return { ...base, archive: { ...base.archive!, revision: 4,
    owned: ['1:racket:common', '1:shoes:common', '1:overgrip:common', '1:racket:rare', '1:shoes:rare', '1:overgrip:rare', '1:wristband:common'],
    equipped: { racket: '1:racket:common', shoes: '1:shoes:common', overgrip: '1:overgrip:common' } } };
}

describe('goal-focused owned kit fitting', () => {
  it('describes a kit by its real bonus lean without inventing an archetype', () => {
    expect(kitLean({}).lean).toBe('empty');
    expect(kitLean({ shoes: '1:shoes:common' }).lean).toBe('agility');
    expect(kitLean({ wristband: '1:wristband:common' }).lean).toBe('control');
    expect(kitLean({ racket: '1:racket:common', shoes: '1:shoes:common' }).lean).toBe('balanced');
  });

  it('proposes different real swaps per goal and leaves slots that do not feed the axis', () => {
    const state = fixture(), snapshot = JSON.stringify(state);
    const agility = focusKitFitting(state, 'agility')!;
    expect(Object.keys(agility.changes).sort()).toEqual(['racket', 'shoes']);
    expect(Object.keys(focusKitFitting(state, 'power')!.changes).sort()).toEqual(['overgrip', 'racket']);
    const control = focusKitFitting(state, 'control')!;
    expect(control.changes).toEqual({ racket: '1:racket:rare', shoes: '1:shoes:rare', overgrip: '1:overgrip:rare', wristband: '1:wristband:common' });
    expect(focusableAxes(state)).toEqual(['power', 'agility', 'control']);
    const preview = kitFittingPreview(state, agility)!;
    expect(preview.projected.agility).toBeGreaterThan(preview.before.agility);
    expect(applyKitFitting(state, agility).archive?.equipped.shoes).toBe('1:shoes:rare');
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('offers nothing without a strictly better owned item or during a match', () => {
    const state = fixture();
    const worn = { ...state, archive: { ...state.archive!, equipped: { racket: '1:racket:rare', shoes: '1:shoes:rare', overgrip: '1:overgrip:rare' } as const } };
    expect(focusKitFitting(worn, 'power')).toBeUndefined();
    expect(focusKitFitting({ ...state, draft: {} as NonNullable<DeltaState['draft']> }, 'power')).toBeUndefined();
    expect(focusKitFitting({ ...state, archive: undefined }, 'power')).toBeUndefined();
  });
});

it('fills only untouched fitting slots for a role without replacing a chosen item or taking a new match',()=>{
  const s=fixture(), before=JSON.stringify(s);
  // Keep deliberately chosen grip regardless of what the Agility auto-fit would propose.
  const ownedChoice=createKitFitting(s,{overgrip:'1:overgrip:rare'})!;
  const next=focusKitFitting(s,'agility',ownedChoice)!;
  expect(next.changes).toEqual({overgrip:'1:overgrip:rare',shoes:'1:shoes:rare',racket:'1:racket:rare'});
  const baseline=kitFittingPreview(s,ownedChoice)!;
  const proposed=kitFittingPreview(s,next)!;
  expect(proposed.projected.control).toBeGreaterThan(baseline.projected.control);
  expect(proposed.projected.agility).toBeGreaterThan(baseline.projected.agility);
  expect(JSON.stringify(s)).toBe(before);
  const equipped=applyKitFitting(s,next);
  expect(equipped.archive?.equipped).toEqual(proposed.after);
  expect(equipped.archive?.owned).toEqual(s.archive?.owned);
  expect(equipped.archive?.ppHalf).toBe(s.archive?.ppHalf);
  expect(equipped.athlete.economy).toBe(s.athlete.economy);
  expect(equipped.matchSeq).toBe(s.matchSeq);
  expect(applyKitFitting(equipped,next)).toBe(equipped);
});

it('does not replace a purposely selected lower Agility item, show a duplicate fill, or salvage a stale fitting',()=>{
  const s=fixture();
  const base={...s,archive:{...s.archive!,equipped:{...s.archive!.equipped,shoes:undefined}}};
  const handPicked=createKitFitting(base,{shoes:'1:shoes:common',racket:'1:racket:rare'})!;
  expect(focusKitFitting(base,'agility',handPicked)).toBeUndefined();
  expect(focusableAxes(base,handPicked)).toEqual(['power','control']);
  const control=focusKitFitting(base,'control',handPicked)!;
  expect(control.changes).toMatchObject({shoes:'1:shoes:common',racket:'1:racket:rare',overgrip:'1:overgrip:rare',wristband:'1:wristband:common'});
  const stale={...base,archive:{...base.archive,revision:base.archive.revision+1}};
  expect(focusKitFitting(stale,'control',handPicked)).toBeUndefined();
  expect(focusKitFitting(base,'control',{...handPicked,changes:{shoes:'1:shoes:epic'}})).toBeUndefined();
});
