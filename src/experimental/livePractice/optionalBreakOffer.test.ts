import {describe,expect,it} from 'vitest';
import {canRequestTacticsAtBreak} from './optionalBreakOffer';
describe('voluntary first-game tactical offer',()=>{
  const legal={pilot:true,boundary:true,completedPoint:true,phase:'ended',alreadyOpen:false,transferred:false};
  it('offers only the existing completed-game break on an eligible local carrier',()=>{
    expect(canRequestTacticsAtBreak(legal)).toBe(true);
    for(const field of ['pilot','boundary','completedPoint'] as const)
      expect(canRequestTacticsAtBreak({...legal,[field]:false})).toBe(false);
  });
  it('can never rewind a ready, played, paused, or transferred point or reopen an active chooser',()=>{
    for(const phase of ['ready','live','paused','loading','error'])
      expect(canRequestTacticsAtBreak({...legal,phase})).toBe(false);
    expect(canRequestTacticsAtBreak({...legal,alreadyOpen:true})).toBe(false);
    expect(canRequestTacticsAtBreak({...legal,transferred:true})).toBe(false);
  });
});
