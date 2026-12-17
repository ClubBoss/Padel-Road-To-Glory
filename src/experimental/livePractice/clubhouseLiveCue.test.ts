import { describe, expect, it } from 'vitest';
import { fastAutoTouchHint, appliedSoftAngle, isResolvedSwingCue, liveReadoutPriority, manualHandoffReadout, manualReturnCue, missedSwingCue } from './clubhouseLiveCue';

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

describe('actual Soft Angle contact receipt', () => {
  const volley = {kind:'stroke', actor:'alex', action:'volley_bh', tick:17, x:0, y:.9, z:2,
    reach:.4, speed:16, stretch:.35, incoming:8, offGlass:false} as const;
  it('only acknowledges an actual shorter volley target, not mere loadout/intent or a point result', () => {
    expect(appliedSoftAngle({...volley,softAngle:{fromDepth:3.1,toDepth:2.5}})).toBe(true);
    expect(appliedSoftAngle(volley)).toBe(false);
    expect(appliedSoftAngle({...volley,action:'forehand',softAngle:{fromDepth:3.1,toDepth:2.5}})).toBe(false);
    expect(appliedSoftAngle({...volley,actor:'mateo',softAngle:{fromDepth:3.1,toDepth:2.5}})).toBe(false);
    expect(appliedSoftAngle({...volley,softAngle:{fromDepth:2.5,toDepth:2.5}})).toBe(false);
    expect(appliedSoftAngle({...volley,softAngle:{fromDepth:3.1,toDepth:NaN}})).toBe(false);
  });
  it('keeps active aim acknowledgment above a positive technique cue', () => {
    expect(liveReadoutPriority('softAngle',true,true)).toBe('aim');
    expect(liveReadoutPriority('softAngle',false,true)).toBe('cue');
  });
});


it('shows the recorded miss above held aim without promising the next ball', () => {
  const miss = { kind:'whiff', actor:'alex', tick:17, reason:'unreachable' } as const;
  for (const reason of ['unreachable', 'illegal_contact'] as const) {
    const event = { ...miss, reason };
    const cue = missedSwingCue(event, true);
    expect(cue).toBe(reason === 'unreachable' ? 'swingOutOfReach' : 'swingNotPlayable');
    expect(liveReadoutPriority(cue, true, true)).toBe('cue');
    expect(missedSwingCue(event, false)).toBe('whiff');
  }
});


it('acknowledges only Alex’s observed, manually committed return in the existing readout', () => {
  const shot = { explicit: true, madeContact: true, impact: 17 } as const;
  const hit = { kind: 'stroke', actor: 'alex', action: 'forehand', tick: 17, incoming: 8,
    x: 0, y: 1, z: 5, reach: .4, speed: 16, stretch: .4, offGlass: false } as const;
  expect(manualReturnCue(hit, shot)).toBe('manualReturn');
  expect(manualReturnCue({ ...hit, action: 'lob' }, shot)).toBe('manualLob');
  expect(manualReturnCue({ ...hit, resolved: 'pressure' }, shot)).toBe('manualPressure');
  expect(manualReturnCue({ ...hit, incoming: 0 }, shot)).toBeUndefined();
  expect(manualReturnCue({ ...hit, actor: 'mateo' }, shot)).toBeUndefined();
  expect(manualReturnCue(hit, { ...shot, explicit: undefined })).toBeUndefined();
  expect(manualReturnCue(hit, { ...shot, impact: 16 })).toBeUndefined();
  expect(manualReturnCue(hit, { ...shot, madeContact: false })).toBeUndefined();
  expect(liveReadoutPriority('manualLob', true, true)).toBe('cue');
});

describe('short touch takeover help within the existing Auto status', () => {
  const fast = { eligible:true, phase:'live', authority:'auto', speed:2, speedEnabled:true, blocked:false } as const;
  it('appears only when an eligible automatic rally is playing faster', () => {
    expect(fastAutoTouchHint(fast)).toBe(true);
    expect(fastAutoTouchHint({...fast,speed:3})).toBe(true);
    expect(fastAutoTouchHint({...fast,speed:1})).toBe(false);
    expect(fastAutoTouchHint({...fast,speedEnabled:false})).toBe(false);
    expect(fastAutoTouchHint({...fast,eligible:false})).toBe(false);
    expect(fastAutoTouchHint({...fast,authority:'manual'})).toBe(false);
    expect(fastAutoTouchHint({...fast,authority:'shot'})).toBe(false);
  });
  it('never competes with a served point, interruption, aim or actual court feedback', () => {
    for (const phase of ['loading','ready','paused','ended','error']) {
      expect(fastAutoTouchHint({...fast,phase})).toBe(false);
    }
    expect(fastAutoTouchHint({...fast,blocked:true})).toBe(false);
    expect(fastAutoTouchHint({...fast,cue:'floor'})).toBe(false);
    expect(fastAutoTouchHint({...fast,cue:'takeover'})).toBe(false);
    expect(fastAutoTouchHint({...fast,aimLabel:'Lob'})).toBe(false);
  });
});
