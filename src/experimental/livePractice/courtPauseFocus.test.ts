import { describe, expect, it } from 'vitest';
import { courtPauseFocusTarget } from './courtPauseFocus';

const paused = {phase:'paused', menu:false, hidden:false} as const;

describe('ordinary Live pause focus follows the requested action, not an interruption', () => {
  it('focuses Continue on explicit pause and returns to the toolbar when the sheet disappears', () => {
    expect(courtPauseFocusTarget('pause', paused)).toBe('continue');
    expect(courtPauseFocusTarget('resume', paused)).toBeUndefined();
    expect(courtPauseFocusTarget('resume', {...paused,phase:'live'})).toBe('toolbar');
    expect(courtPauseFocusTarget('resume', {...paused,phase:'ready'})).toBe('toolbar');
    expect(courtPauseFocusTarget('resume', {...paused,phase:'ended'})).toBe('toolbar');
    expect(courtPauseFocusTarget(undefined, paused)).toBeUndefined();
  });

  it('moves from a removed Finish button to status and then to the actual recovery action', () => {
    expect(courtPauseFocusTarget('finish', {...paused,finishing:'running'})).toBe('finishing');
    expect(courtPauseFocusTarget('finish', {...paused,finishing:'failed'})).toBe('reopen');
    expect(courtPauseFocusTarget('finish', {...paused,finishing:'resource_limit'})).toBe('reopen');
    expect(courtPauseFocusTarget('finish', paused)).toBeUndefined();
  });

  it('does not jump into a hidden document or wrest focus from Settings', () => {
    expect(courtPauseFocusTarget('pause', {...paused,hidden:true})).toBeUndefined();
    expect(courtPauseFocusTarget('resume', {...paused,phase:'live',menu:true})).toBeUndefined();
    expect(courtPauseFocusTarget('finish', {...paused,finishing:'failed',menu:true})).toBeUndefined();
  });
});
