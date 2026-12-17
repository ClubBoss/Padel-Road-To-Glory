import { describe, expect, it } from 'vitest';
import { isResolvedSwingCue, liveReadoutPriority, manualHandoffReadout } from './clubhouseLiveCue';

describe('Clubhouse live readout', () => {
  it('shows a real missed or downgraded swing in the existing cue slot rather than held aim', () => {
    expect(liveReadoutPriority('whiff',true,true)).toBe('cue');
    expect(liveReadoutPriority('downgrade',true,true)).toBe('cue');
  });
  it('keeps held aim above ordinary court cues with no extra status or legacy changes', () => {
    for (const event of ['rearGlass','floor','smash','recovery','takeover']) {
      expect(liveReadoutPriority(event,true,true)).toBe('aim');
      expect(isResolvedSwingCue(event)).toBe(false);
    }
    expect(liveReadoutPriority('whiff',true,false)).toBe('aim');
    expect(liveReadoutPriority('floor',false,true)).toBe('cue');
    expect(liveReadoutPriority('takeover',false,true)).toBeUndefined();
  });
});

describe('Clubhouse handoff in the existing status', () => {
  const moving = { clubhouse:true, phase:'live', authority:'manual', speed:1,
    speedEnabled:true, cue:'takeover' } as const;
  it('acknowledges actual takeover and stops the acknowledgement as soon as Auto resumes', () => {
    expect(manualHandoffReadout(moving)).toEqual({takeover:true,releaseHint:true});
    expect(manualHandoffReadout({...moving,authority:'auto'})).toEqual({takeover:false,releaseHint:false});
    expect(manualHandoffReadout({...moving,speed:2}).takeover).toBe(false);
    expect(manualHandoffReadout({...moving,speedEnabled:false}).takeover).toBe(false);
    expect(manualHandoffReadout({...moving,phase:'paused'})).toEqual({takeover:false,releaseHint:false});
    expect(manualHandoffReadout({...moving,clubhouse:false})).toEqual({takeover:false,releaseHint:false});
  });
  it('never replaces aim, a resolved outcome, or service guidance, and does not promise immediate Auto after a pending shot', () => {
    expect(manualHandoffReadout({...moving,aimLabel:'Release'})).toEqual({takeover:false, releaseHint:false});
    expect(manualHandoffReadout({...moving,cue:'whiff'})).toEqual({takeover:false, releaseHint:false});
    expect(manualHandoffReadout({...moving,phase:'ready'})).toEqual({takeover:true, releaseHint:false});
    expect(manualHandoffReadout({...moving,authority:'shot'})).toEqual({takeover:true, releaseHint:false});
  });
});
