import { describe, expect, it } from 'vitest';
import { courtImpact } from './sportingFeedback';
import { PracticePoint, RACKET_CONVERGENCE_V1 } from "./simulation";

import { appliedNetRush, clubhouseGlassCue, clearPriorFlightCueAtContact, fastAutoTouchHint, appliedSoftAngle, heldAimHoldCue, isManualResolutionCue, isResolvedSwingCue, liveRallyCounterVisible, liveReadoutPriority, manualHandoffReadout, manualReturnCue, mergeShotCueActor, missedSwingCue, ordinaryNetTouchCue, rallyShotCue, retainOrdinaryManualOutcome, surfaceCueSubordinatedToManual } from './clubhouseLiveCue';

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
    // Fully Manual is not a temporary takeover; lifting the thumb stops movement.
    expect(manualHandoffReadout({...moving, manualOnly:true})).toEqual({takeover:false,releaseHint:false});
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
    // Steering and a pending right-zone shot can coexist on a touch screen.
    expect(manualHandoffReadout({...moving,racketPending:true})).toEqual({takeover:true, releaseHint:false});
    expect(manualHandoffReadout({...moving,racketPending:false})).toEqual({takeover:true, releaseHint:true});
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

describe('actual glass rebounds in the compact live readout', () => {
  const glass = { kind:'surface', tick: 20, surface:'glass', wall:'side_left',
    team:'near', x:-5, y:.6, z:6 } as const;

  it('distinguishes both side walls and rear walls without calling an ended point playable', () => {
    expect(clubhouseGlassCue(glass, false)).toBe('sideGlass');
    expect(clubhouseGlassCue({...glass,wall:'side_right'}, false)).toBe('sideGlass');
    expect(clubhouseGlassCue({...glass,wall:'rear_near'}, false)).toBe('rearGlass');
    expect(clubhouseGlassCue({...glass,wall:'rear_far'}, false)).toBe('rearGlass');
    expect(clubhouseGlassCue(glass, true)).toBeUndefined();
    expect(clubhouseGlassCue({...glass, surface:'mesh'}, false)).toBeUndefined();
    expect(clubhouseGlassCue({...glass, wall:undefined}, false)).toBeUndefined();
    expect(liveReadoutPriority('sideGlass', true, true)).toBe('aim');
  });

  it('expires a prior flight’s surface cue at the next actual stroke, not a change of control', () => {
    const stroke = { kind:'stroke', tick:30, actor:'alex', action:'forehand', x:0, y:.6, z:7,
      reach:.4, incoming:8, speed:16, stretch:.2, offGlass:false } as const;
    for (const cue of ['floor','rearGlass','sideGlass','recovery']) {
      expect(clearPriorFlightCueAtContact(cue, stroke)).toBe(true);
      expect(clearPriorFlightCueAtContact(cue, {...glass,tick:30})).toBe(false);
    }
    expect(clearPriorFlightCueAtContact('softAngle', stroke)).toBe(false);
    expect(clearPriorFlightCueAtContact('manualReturn', stroke)).toBe(false);
  });

  it('retires the prior technique on the next ordinary contact, even one without a named shot cue', () => {
    const reply = { kind:'stroke', tick:30, actor:'mia', action:'forehand', x:0, y:.6, z:-7,
      reach:.4, incoming:8, speed:16, stretch:.2, offGlass:false } as const;
    expect(rallyShotCue(reply, true, false)).toBeUndefined();
    for (const technique of ['softAngle', 'netRush']) {
      expect(clearPriorFlightCueAtContact(technique, reply, true)).toBe(true);
      expect(clearPriorFlightCueAtContact(technique, {...reply, actor:'mateo'}, true)).toBe(true);
      expect(clearPriorFlightCueAtContact(technique, {...glass, tick:29}, true)).toBe(false);
      expect(clearPriorFlightCueAtContact(technique, reply, false)).toBe(false);
    }
    expect(clearPriorFlightCueAtContact('swingOutOfReach', reply, true)).toBe(false);
    expect(clearPriorFlightCueAtContact('downgrade', reply, true)).toBe(false);
  });
});

it('uses existing glass practice seed 8 to witness side rebounds and a new contact', () => {
  const point = new PracticePoint('glass', 8);
  const sides = new Set<string>();
  let nextContact = false;
  let cue: string | undefined;
  for (let i = 0; i < 650 && !point.result; i++) {
    const before = point.events.length;
    point.step(null);
    for (const event of point.events.slice(before)) {
      if (clearPriorFlightCueAtContact(cue, event)) {
        cue = undefined;
        nextContact = true;
      }
      if (event.kind === 'surface' && clubhouseGlassCue(event, Boolean(point.result)) === 'sideGlass') {
        sides.add(event.wall!);
        cue = 'sideGlass';
      }
    }
  }
  expect([...sides].sort()).toEqual(['side_left', 'side_right']);
  expect(nextContact).toBe(true);
});

describe('held-aim hold-until-hit cue in ordinary Clubhouse sets', () => {
  const holding = {
    ordinaryClubhouse: true,
    heldAimMode: true,
    phase: 'live',
    authority: 'auto' as const,
    aimHolding: true,
  };

  it('shows only while actively holding an aim on an ordinary Clubhouse court', () => {
    expect(heldAimHoldCue(holding)).toBe(true);
    expect(heldAimHoldCue({ ...holding, authority: 'shot' })).toBe(true);
    expect(heldAimHoldCue({ ...holding, ordinaryClubhouse: false })).toBe(false);
    expect(heldAimHoldCue({ ...holding, heldAimMode: false })).toBe(false);
    expect(heldAimHoldCue({ ...holding, aimHolding: false })).toBe(false);
    expect(heldAimHoldCue({ ...holding, authority: 'manual' })).toBe(false);
  });

  it('yields to non-live phases and resolved swing cues', () => {
    for (const phase of ['loading', 'ready', 'paused', 'ended', 'error']) {
      expect(heldAimHoldCue({ ...holding, phase })).toBe(false);
    }
    for (const cue of ['whiff', 'downgrade', 'swingOutOfReach', 'swingNotPlayable', 'manualReturn', 'manualLob', 'manualPressure']) {
      expect(heldAimHoldCue({ ...holding, cue })).toBe(false);
    }
    expect(heldAimHoldCue({ ...holding, cue: 'floor' })).toBe(true);
  });
});

describe('ordinary Clubhouse match-legibility subordination', () => {
  it('keeps surface rebounds subordinate to active Manual resolution cues on the ordinary Clubhouse court', () => {
    for (const cue of ['whiff', 'downgrade', 'swingOutOfReach', 'swingNotPlayable', 'manualReturn', 'manualLob', 'manualPressure']) {
      expect(isManualResolutionCue(cue)).toBe(true);
      expect(surfaceCueSubordinatedToManual(cue, true)).toBe(true);
      expect(surfaceCueSubordinatedToManual(cue, false)).toBe(false);
    }
    for (const cue of [undefined, 'floor', 'rearGlass', 'sideGlass', 'recovery', 'smash', 'softAngle', 'takeover', 'partnerReturn']) {
      expect(isManualResolutionCue(cue)).toBe(false);
      expect(surfaceCueSubordinatedToManual(cue, true)).toBe(false);
    }
  });

  it('preserves a real missed-swing cue across the immediately following glass rebound in a deterministic glass rally', () => {
    const point = new PracticePoint('glass', 8, undefined, undefined, 'near', undefined, RACKET_CONVERGENCE_V1);
    let cue: string | undefined;
    let preservedAcrossGlass = false;
    for (let tick = 1; tick <= 220 && !point.result && !preservedAcrossGlass; tick += 1) {
      const before = point.events.length;
      const racket = tick === 73 ? { held: false, swing: null } : { held: false };
      point.step(null, null, racket);
      for (const event of point.events.slice(before)) {
        if (event.kind === 'whiff') cue = missedSwingCue(event, true);
        if (event.kind === 'surface') {
          const rebound = clubhouseGlassCue(event, Boolean(point.result));
          if (rebound) {
            if (surfaceCueSubordinatedToManual(cue, true)) preservedAcrossGlass = true;
            else cue = rebound;
          }
        }
      }
    }
    expect(preservedAcrossGlass).toBe(true);
    expect(cue).toBe('swingOutOfReach');
  });

  it('keeps the informational rally counter subordinate to Manual aim, Manual resolution, release hints and live cues', () => {
    const base = {
      ordinaryClubhouse: true,
      phase: 'live',
      shots: 6,
      priority: undefined as 'aim' | 'cue' | undefined,
      aimLabel: undefined as string | undefined,
      showAimHoldCue: false,
      releaseHint: false,
      cue: undefined as string | undefined,
    };
    expect(liveRallyCounterVisible(base)).toBe(true);
    expect(liveRallyCounterVisible({ ...base, shots: 5 })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, ordinaryClubhouse: false })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, phase: 'ready' })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, aimLabel: 'Aim: pressure · deep' })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, showAimHoldCue: true })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, releaseHint: true })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, priority: 'cue', cue: 'recovery' })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, cue: 'manualPressure' })).toBe(false);
    expect(liveRallyCounterVisible({ ...base, cue: 'swingOutOfReach' })).toBe(false);
  });

  it('attributes real lob, bandeja, and smash contacts on Clubhouse live courts and clears actor across phase/cue changes', () => {
    const stroke = (action: 'lob' | 'bandeja' | 'smash' | 'forehand', actor: 'alex' | 'mateo' | 'mia' | 'leo', extra = {}) => ({
      kind: 'stroke' as const, tick: 40, actor, action, x: 0, y: 1.5, z: -4,
      reach: 0.5, offGlass: false, speed: 18, stretch: 0.4, incoming: 12, ...extra,
    });
    expect(rallyShotCue(stroke('lob', 'leo'), true, false)).toEqual({ cue: 'lob', actor: 'leo' });
    expect(rallyShotCue(stroke('bandeja', 'mia'), true, false)).toEqual({ cue: 'bandeja', actor: 'mia' });
    expect(rallyShotCue(stroke('smash', 'mateo'), true, false)).toEqual({ cue: 'smash', actor: 'mateo' });
    expect(rallyShotCue(stroke('forehand', 'alex'), true, false)).toBeUndefined();
    expect(rallyShotCue(stroke('lob', 'leo', { incoming: 0 }), true, false)).toBeUndefined();
    expect(rallyShotCue(stroke('lob', 'leo', { offGlass: true }), true, false)).toBeUndefined();
    expect(rallyShotCue(stroke('lob', 'leo'), false, false)).toBeUndefined();
    expect(rallyShotCue(stroke('lob', 'leo'), true, true)).toBeUndefined();

    expect(mergeShotCueActor(undefined, { cue: 'bandeja', shotActor: 'mia' })).toBe('mia');
    expect(mergeShotCueActor('mia', {})).toBe('mia');
    expect(mergeShotCueActor('mia', { cue: 'floor' })).toBeUndefined();
    expect(mergeShotCueActor('mia', { cue: undefined })).toBeUndefined();
    expect(mergeShotCueActor('mia', { phase: 'paused' })).toBeUndefined();
    expect(mergeShotCueActor('mia', { phase: 'ended' })).toBeUndefined();

    expect(appliedNetRush(stroke('forehand', 'alex', { tendency: 'net_attacker' }))).toBe(true);
    expect(appliedNetRush(stroke('forehand', 'alex', { tendency: 'net_attacker', incoming: 0 }))).toBe(false);
    expect(appliedNetRush(stroke('forehand', 'mia', { tendency: 'net_attacker' }))).toBe(false);
    expect(appliedNetRush(stroke('forehand', 'alex'))).toBe(false);
  });
});

describe('ordinary Live right-zone guidance during a rapid contact sequence', () => {
  const waiting = {ordinaryClubhouse:true, heldAimMode:true, phase:'live', authority:'shot', aimHolding:true} as const;

  it('uses the held-aim instruction alone while glass or a new ball flight is still informational', () => {
    for (const cue of ['floor','sideGlass','rearGlass','recovery','bandeja','smash','partnerReturn']) {
      const hold = heldAimHoldCue({...waiting,cue});
      expect(hold).toBe(true);
      expect(liveReadoutPriority(cue,false,true,hold)).toBeUndefined();
      expect(liveReadoutPriority(cue,false,true,false)).toBe('cue');
    }
  });

  it('leaves an actual resolution visible and does not change the legacy readout', () => {
    for (const cue of ['manualLob','manualPressure','swingOutOfReach','downgrade']) {
      const hold = heldAimHoldCue({...waiting,cue});
      expect(hold).toBe(false);
      expect(liveReadoutPriority(cue,true,true,hold)).toBe('cue');
    }
    expect(liveReadoutPriority('rearGlass',false,false,true)).toBe('cue');
  });
});


it('puts an actual continuing ordinary net touch in the same feedback slot without stealing a pending player action', () => {
  const tape = {kind:'surface',surface:'net',tick:41,x:.4,y:.92,z:0,team:'near'} as const;
  const plain = {ordinary:true,pointEnded:false,serveOpening:false,manualAction:false};
  expect(ordinaryNetTouchCue(tape,plain)).toBe('netTouch');
  expect(courtImpact(tape)?.kind).toBe('net');
  expect(ordinaryNetTouchCue(tape,{...plain,cue:'rearGlass'})).toBe('netTouch');
  for(const change of [{ordinary:false},{pointEnded:true},{serveOpening:true},{manualAction:true},{cue:'manualPressure'},{cue:'whiff'}])
    expect(ordinaryNetTouchCue(tape,{...plain,...change})).toBeUndefined();
  expect(ordinaryNetTouchCue({...tape,surface:'floor'},plain)).toBeUndefined();
  const reply = {kind:'stroke',actor:'mateo',action:'forehand',tick:45,x:.3,y:.7,z:1,
    reach:.3,offGlass:false,speed:14,incoming:11,stretch:.4} as const;
  expect(clearPriorFlightCueAtContact('netTouch',reply,true)).toBe(true);
  expect(clearPriorFlightCueAtContact('netTouch',tape,true)).toBe(false);
  expect(liveReadoutPriority('netTouch',false,true,true)).toBeUndefined(); // hold instruction still wins
});


it('retains a recent Manual outcome through another athlete’s new flight, without owning the next Alex contact, pause or terminal', () => {
  const rival = { kind:'stroke', actor:'mia', tick:38, action:'lob', incoming:6, x:0, y:1, z:-4,
    reach:.5, speed:12, stretch:.4, offGlass:false } as const;
  const opts = { cue:'swingOutOfReach', expires:85, tick:38, ordinary:true, live:true } as const;
  for (const cue of ['swingOutOfReach','swingNotPlayable','manualPressure','manualReturn','downgrade']) {
    expect(retainOrdinaryManualOutcome({...opts,cue}, rival)).toBe(true);
  }
  expect(retainOrdinaryManualOutcome(opts, {...rival, actor:'mateo', offGlass:true})).toBe(true);
  expect(retainOrdinaryManualOutcome(opts, {...rival, actor:'alex'})).toBe(false);
  expect(retainOrdinaryManualOutcome({...opts, tick:85}, rival)).toBe(false);
  expect(retainOrdinaryManualOutcome({...opts, live:false}, rival)).toBe(false);
  expect(retainOrdinaryManualOutcome({...opts, ordinary:false}, rival)).toBe(false);
  expect(retainOrdinaryManualOutcome({...opts, cue:'partnerReturn'}, rival)).toBe(false);
});
