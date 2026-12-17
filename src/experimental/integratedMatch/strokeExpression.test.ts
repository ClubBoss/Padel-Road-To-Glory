import { describe, expect, it } from 'vitest';
import { strokeExpression, strokeRecovery } from './strokeExpression';

describe('opted-in stroke expression', () => {
  const cp = 0.46;
  const at = (action: Parameters<typeof strokeExpression>[0], follow: number) =>
    strokeExpression(action, cp + (1 - cp) * follow, cp);
  it('does not move the registered contact or snap away from the end pose', () => {
    for (const action of ['serve', 'lob', 'volley_fh', 'volley_bh', 'smash', 'glass_recover_bh', 'forehand'] as const) {
      expect(at(action, 0)).toBe(0);
      expect(at(action, 1)).toBe(0);
      expect(Math.abs(at(action, 0.999))).toBeLessThan(0.01);
    }
  });
  it('reads as a short punch at the net, a sustained lift for the lob and a faster overhead finish', () => {
    expect(at('volley_fh', 0.20)).toBeGreaterThan(at('volley_fh', 0.60));
    expect(at('lob', 0.60)).toBeGreaterThan(at('lob', 0.20));
    expect(at('smash', 0.26)).toBeGreaterThan(at('forehand', 0.26));
    expect(at('glass_recover_bh', 0.40)).toBeLessThan(at('forehand', 0.40));
  });
});

it('gives the confirmed strokes different recovery cadences with shared contact and end poses', () => {
  const actions = ['volley_fh', 'lob', 'smash', 'bandeja', 'glass_recover_fh', 'forehand'] as const;
  for (const action of actions) {
    expect(strokeRecovery(action, 0)).toBe(0);
    expect(strokeRecovery(action, 1)).toBe(1);
    expect(strokeRecovery(action, 0.8)).toBeGreaterThan(strokeRecovery(action, 0.4));
  }
  expect(strokeRecovery('volley_fh', 0.3)).toBeGreaterThan(strokeRecovery('lob', 0.3));
  expect(strokeRecovery('smash', 0.3)).toBeGreaterThan(strokeRecovery('bandeja', 0.3));
});
