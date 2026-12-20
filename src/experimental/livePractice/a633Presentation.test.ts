import {expect,it} from 'vitest';
import {a633CancelCue,buildA633ReachVisual} from './a633Presentation';

it('uses live preparation while holding, committed stroke preparation in windup, and never fills a committed shot automatically',()=>{
  const state={groundReach:1.6,preparation:0.7,strokePreparation:0.29,aimY:-0.7};
  expect(buildA633ReachVisual({...state,commandPhase:'holding'})).toMatchObject({groundReach:1.6,preparation:0.7,phase:'preparing',intent:'pressure'});
  expect(buildA633ReachVisual({...state,commandPhase:'committed'})).toMatchObject({preparation:0.29,phase:'committed'});
  expect(buildA633ReachVisual({...state,commandPhase:'release'})).toBeUndefined();
  expect(buildA633ReachVisual({...state,commandPhase:'committed',strokePreparation:undefined})).toBeUndefined();
  expect(buildA633ReachVisual({...state,commandPhase:'holding',groundReach:NaN})).toBeUndefined();
});
it('only confirms a recent neutral cancellation during live play and yields to new intent or stronger feedback',()=>{
  const s={tick:212,cancelledAt:200,active:true,phase:'live',priority:false,commandPhase:undefined};
  expect(a633CancelCue(s)).toBe(true);
  for(const other of [{phase:'paused'},{phase:'ended'},{priority:true},{active:false},{commandPhase:'committed'},{commandPhase:'holding'},{tick:199},{tick:232},{cancelledAt:undefined}] as const)
    expect(a633CancelCue({...s,...other})).toBe(false);
});
