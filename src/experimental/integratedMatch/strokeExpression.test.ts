import { describe, expect, it } from 'vitest';
import { strokeExpression } from './strokeExpression';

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
