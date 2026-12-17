import { describe, expect, it } from 'vitest';
import { isResolvedSwingCue, liveReadoutPriority } from './clubhouseLiveCue';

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
