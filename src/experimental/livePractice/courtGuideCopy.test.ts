import { describe, expect, it } from 'vitest';
import { LiveSet } from './liveSet';
import { liveSetStatus } from './goldenPoint';
import { activeServeHint, canTeachCourtGesture, englishSetGuide, idleCourtControlLabel } from './courtGuideCopy';

describe('read-only court guide', () => {
  it('agrees with every active scoring format, including the 3-point opener and full-set default', () => {
    for (const [format, phrase] of [
      ['points3', 'First to 3 points'], ['games1', 'One game wins'], ['games2', 'First to 2 games'],
      ['games3', 'First to 3 games'], ['set', 'First to 4 games by two'],
    ] as const) {
      const note = englishSetGuide(liveSetStatus(new LiveSet('near', format)));
      expect(note).toContain(phrase);
      expect(note).toContain('two serve attempts');
      if (format === 'points3') expect(note).not.toContain('0, 15, 30, 40');
      else expect(note).toContain('0, 15, 30, 40, game');
      if (format !== 'set') expect(note).not.toContain('4–4');
    }
    expect(englishSetGuide(liveSetStatus(new LiveSet()))).toContain('4–4');
    expect(englishSetGuide(undefined)).not.toMatch(/First to|One game wins/);
  });
  it('labels current auto assistance separately from the configured Auto mode', () => {
    expect(idleCourtControlLabel('assisted')).toBe('Assisted · Auto');
    expect(idleCourtControlLabel('auto')).toBe('Auto');
  });
  it('only asks a player to try gestures during a live receptive rally', () => {
    const now = { phase: 'live', serving: false, menu: false, result: false, changeover: false };
    expect(canTeachCourtGesture(now)).toBe(true);
    for (const phase of ['ready','loading','ended','paused']) expect(canTeachCourtGesture({...now, phase})).toBe(false);
    for (const flag of ['serving','menu','result','changeover'] as const) expect(canTeachCourtGesture({...now,[flag]:true})).toBe(false);
  });
});

it('changes the serve instruction only after an actual aimed serve request',()=>{
  expect(activeServeHint(false)).toBe('Hold aim or Auto');
  expect(activeServeHint(true)).toBe('Hold until hit');
});
