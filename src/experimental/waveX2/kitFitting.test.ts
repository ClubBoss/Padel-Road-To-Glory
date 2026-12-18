import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { applyKitFitting, createKitComparison, nextComparedKit, createKitFitting, kitFittingCommitted, kitFittingEnabled, kitFittingPreview, kitFittingSlots } from './kitFitting';

const worn = { racket: '1:racket:common', shoes: '1:shoes:common', overgrip: '1:overgrip:common' } as const;
const next = { racket: '1:racket:rare', shoes: '1:shoes:rare' } as const;
function fixture(): DeltaState {
  const base = createArchiveCareer(1000, 'sport-stable');
  return {...base, archive: {...base.archive!, revision: 8, owned:[...Object.values(worn),...Object.values(next)], equipped: {...worn}}};
}

describe('existing owned kit fitting (synthetic inventory fixture)', () => {
  it('opts in on the exact playtest route only', () => {
    expect(kitFittingEnabled('/playtest', '?gearFitting=1')).toBe(true);
    expect(kitFittingEnabled('/playtest/', '?gearFitting=1')).toBe(true);
    expect(kitFittingEnabled('/', '?gearFitting=1')).toBe(false);
    expect(kitFittingEnabled('/playtest', '')).toBe(false);
    expect(kitFittingEnabled('/playtest', '?gearFitting=0')).toBe(false);
    expect(kitFittingEnabled('/playtest', '?gearFitting=1&gearFitting=0')).toBe(false);
  });

  it('plans two owned slots without writing or promising an effect', () => {
    const state = fixture(), snapshot = JSON.stringify(state);
    expect(kitFittingSlots(state).map(x => x.slot)).toEqual(['racket','shoes']);
    const fitting = createKitFitting(state, next)!;
    expect(kitFittingPreview(state,fitting)).toEqual({
      after:{...worn,...next},
      before:{power:1.1,agility:1.25,control:1.75},
      projected:{power:1.37,agility:1.625,control:2.08},
    });
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('applies only explicitly selected models using existing archive rules', () => {
    const state = fixture();
    const fitting = createKitFitting(state, next)!;
    const committed = applyKitFitting(state, fitting);
    expect(kitFittingCommitted(state, fitting)).toBe(false);
    expect(kitFittingCommitted(committed, fitting)).toBe(true);
    expect(committed).toEqual({...state, archive:{...state.archive!, revision: 10, equipped:{...worn,...next}}});
    expect(applyKitFitting(committed,fitting)).toBe(committed);
  });

  it('switches deliberate owned kits back and forth without fees or touching match state', () => {
    const state = fixture();
    const fitting = createKitFitting(state,next)!;
    const pair = createKitComparison(state,fitting)!;
    const alternate = applyKitFitting(state,fitting);
    const back = nextComparedKit(alternate,pair)!;
    expect(back.destination).toBe('original');
    expect(back.fitting.revision).toBe(10);
    const original = applyKitFitting(alternate,back.fitting);
    expect(original).toEqual({...state,archive:{...state.archive!,revision:12}});
    const forward = nextComparedKit(original,pair)!;
    expect(forward.destination).toBe('alternate');
    expect(applyKitFitting(original,forward.fitting).archive?.equipped).toEqual({...worn,...next});
  });

  it('refuses to represent starter slots as reversible, or carry comparison to another match or third kit', () => {
    const state = fixture();
    const starter = {...state,archive:{...state.archive!,equipped:{...worn,shoes:undefined}}};
    expect(createKitComparison(starter,createKitFitting(starter,next)!)).toBeUndefined();
    const pair = createKitComparison(state,createKitFitting(state,next)!)!;
    const third = {...state,archive:{...state.archive!,equipped:{...worn,shoes:next.shoes}}};
    const revoked = {...state,archive:{...state.archive!,owned:state.archive!.owned.filter(id=>id!==next.shoes)}};
    for (const invalid of [third,revoked,{...state,matchSeq:state.matchSeq+1},{...state,draft:{} as NonNullable<DeltaState['draft']>}])
      expect(nextComparedKit(invalid,pair)).toBeUndefined();
  });

  it('fails the whole change on wrong slot, unowned, stale or busy state', () => {
    const state = fixture();
    expect(createKitFitting(state, {...next, shoes:'1:shorts:rare' as never})).toBeUndefined();
    expect(createKitFitting(state, {...next, shoes:'1:shoes:epic'})).toBeUndefined();
    expect(createKitFitting(state, worn)).toBeUndefined();
    const fitting = createKitFitting(state,next)!;
    const changedWorn = {...state, archive:{...state.archive!, equipped:{...worn,shoes:next.shoes}}};
    const revision = {...state,archive:{...state.archive!,revision:9}};
    const lostOwnership = {...state,archive:{...state.archive!,owned:state.archive!.owned.filter(id=>id!==next.shoes)}};
    const draft = {...state,draft:{} as NonNullable<typeof state.draft>};
    const otherCareer = {...state,athlete:{...state.athlete,createdAtMs:1001}};
    const activeTour = {...state,tour:{active:{}} as NonNullable<typeof state.tour>};
    for (const rejected of [revision,lostOwnership,changedWorn,draft,otherCareer,activeTour]){
      expect(kitFittingPreview(rejected,fitting)).toBeUndefined();
      expect(applyKitFitting(rejected,fitting)).toBe(rejected);
    }
  });
});
