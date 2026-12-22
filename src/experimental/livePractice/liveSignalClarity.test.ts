import { describe, expect, it } from 'vitest';
import type { PracticeEvent } from './simulation';
import {
  shouldClearPriorShotCue,
  suppressRedundantFloorAudio,
  terminalPointCue,
} from './liveSignalClarity';

describe('liveSignalClarity', () => {
  it('retires stale mid-rally cues on point end while preserving terminal cues', () => {
    expect(terminalPointCue('rearGlass', false)).toBeUndefined();
    expect(terminalPointCue('floor', false)).toBeUndefined();
    expect(terminalPointCue('lob', false)).toBeUndefined();
    expect(terminalPointCue('netTouch', false)).toBeUndefined();
    expect(terminalPointCue('winner', false)).toBe('winner');
    expect(terminalPointCue('recoveryWin', false)).toBe('recoveryWin');
    expect(terminalPointCue('rearGlass', true)).toBe('fault');
  });

  it('clears leftover previous-shot badges on the next authoritative stroke', () => {
    const stroke: PracticeEvent = {
      kind: 'stroke', tick: 30, actor: 'mia', action: 'forehand', x: -1, y: 1, z: -6,
      reach: 1.5, offGlass: false, speed: 18, stretch: 0.3, incoming: 15,
    };
    const floor: PracticeEvent = { kind: 'surface', surface: 'floor', team: 'far', tick: 25, x: -1, y: 0, z: -6 };
    expect(shouldClearPriorShotCue('lob', stroke)).toBe(true);
    expect(shouldClearPriorShotCue('smash', stroke)).toBe(true);
    expect(shouldClearPriorShotCue('partnerReturn', stroke)).toBe(true);
    expect(shouldClearPriorShotCue('lob', floor)).toBe(false);
    expect(shouldClearPriorShotCue('recovery', stroke)).toBe(false);
  });

  it('suppresses redundant floor audio when a higher-priority contact, glass, or point cadence shares the drain', () => {
    const floor: PracticeEvent = { kind: 'surface', surface: 'floor', team: 'near', tick: 10, x: 1, y: 0, z: 7 };
    const glass: PracticeEvent = { kind: 'surface', surface: 'glass', wall: 'rear_near', team: 'near', tick: 11, x: 1, y: 1, z: 9.8 };
    const stroke: PracticeEvent = {
      kind: 'stroke', tick: 12, actor: 'alex', action: 'forehand', x: 1, y: 1, z: 8,
      reach: 1.5, offGlass: true, speed: 19, stretch: 0.4, incoming: 14,
    };

    expect(suppressRedundantFloorAudio([floor], 0, floor, false)).toBe(false);
    expect(suppressRedundantFloorAudio([floor, glass], 0, floor, false)).toBe(true);
    expect(suppressRedundantFloorAudio([floor, stroke], 0, floor, false)).toBe(true);
    expect(suppressRedundantFloorAudio([floor], 0, floor, true)).toBe(true);
    expect(suppressRedundantFloorAudio([floor, glass], 0, glass, false)).toBe(false);
  });
});

it('does not attribute a previously applied technique to the opponent reply or the terminal point',()=>{
 const stroke:PracticeEvent={kind:'stroke',tick:30,actor:'mia',action:'forehand',x:-1,y:1,z:-6,reach:1.5,offGlass:false,speed:18,stretch:.3,incoming:15};
 expect(shouldClearPriorShotCue('appliedTechnique',stroke)).toBe(true);
 for(const cue of ['appliedTechnique','smash','recovery','downgrade','whiff','swingOutOfReach','manualPressure','takeover'])expect(terminalPointCue(cue,false)).toBeUndefined();
 expect(terminalPointCue('recoveryWin',false)).toBe('recoveryWin');
});
