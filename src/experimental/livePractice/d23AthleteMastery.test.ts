import { describe, expect, it } from 'vitest';
import type { Ball } from './ball';
import { nominalMasteryFlight, selectD23AthleteMastery, type MasteryContext } from './d23AthleteMastery';

const incoming: Ball = { x: 1.8, y: 1.45, z: 2.4, vx: 0, vy: -2, vz: 16, hitter: 'far', bounced: true, offGlass: false };
const ordinary = { x: 2.2, z: -4.3, arc: 0.62 };
const soft = { option: 'soft-angle', aim: { x: 2.2, z: -3.65, arc: 0.695 } } as const;
const mateAt = (x:number,z:number): MasteryContext['returnSlack'] =>
  f => 1.4 + 4 * f.flightSeconds - Math.hypot(x - f.bounce.x, z - f.bounce.z);
const base: MasteryContext = { contact: 'volley', enabled: true, manual: false, incoming, ordinary,
  option: soft, paceCap: Infinity, returnSlack: mateAt(2.2, -7) };

describe('D23 nominal volley decision with existing court physics', () => {
  it('offers a different legal first bounce on an open court, not a speed/accuracy bonus', () => {
    const normal = nominalMasteryFlight(incoming, ordinary, Infinity)!;
    const trained = selectD23AthleteMastery(base);
    expect(trained).toEqual(soft);
    const short = nominalMasteryFlight(incoming, trained!.aim, Infinity)!;
    expect(short.bounce.z).toBeGreaterThan(normal.bounce.z + 0.5);
    expect(short.flightSeconds).toBeGreaterThanOrEqual(normal.flightSeconds);
    expect(incoming.offGlass).toBe(false);
    expect(incoming.vz).toBe(16);
  });
  it('keeps the same ordinary shot if the pair already covers the short ball', () => {
    expect(selectD23AthleteMastery({ ...base, returnSlack: mateAt(2.2, -2) })).toBeUndefined();
  });
  it('does not run any candidate evaluation for Manual or unlearned access', () => {
    const forbidden = () => { throw new Error('must not probe'); };
    expect(selectD23AthleteMastery({ ...base, manual: true, returnSlack: forbidden })).toBeUndefined();
    expect(selectD23AthleteMastery({ ...base, enabled: false, returnSlack: forbidden })).toBeUndefined();
  });
  it('keeps ordinary when the alternate hits a wall first, exceeds the cap, or is missing evidence', () => {
    const illegal = { ...soft, aim: { ...soft.aim, z: -11 } };
    expect(selectD23AthleteMastery({ ...base, option: illegal })).toBeUndefined();
    expect(selectD23AthleteMastery({ ...base, paceCap: 1 })).toBeUndefined();
    expect(selectD23AthleteMastery({ ...base, returnSlack: () => undefined })).toBeUndefined();
    expect(selectD23AthleteMastery({ ...base, returnSlack: () => Infinity })).toBeUndefined();
  });
  it('rejects an overhead on a volley and a reset that is not an actual glass return', () => {
    expect(selectD23AthleteMastery({ ...base, option: { ...soft, option: 'net-closer' } })).toBeUndefined();
    expect(selectD23AthleteMastery({ ...base, contact: 'glass-return', option: { ...soft, option: 'recovery-reset' } })).toBeUndefined();
  });
  it('never calls a flat or wider volley Soft Angle', () => {
    const alternate = { ...soft, aim: { ...soft.aim, x: 3 } };
    expect(selectD23AthleteMastery({ ...base, option: alternate, returnSlack: () => { throw Error(); } })).toBeUndefined();
  });
  it('will not substitute a reset when no verified pair recovery margin exists, or the opponent gets an easier ball', () => {
    const glass = { ...incoming, z: 8.5, y: 0.95, vz: -10, offGlass: true };
    const reset = { option: 'recovery-reset', aim: { x: 2.2, z: -8.3, arc: 1.52 } } as const;
    expect(nominalMasteryFlight(glass, reset.aim, Infinity)).toBeDefined();
    const attempt: MasteryContext = { ...base, contact: 'glass-return', incoming: glass, option: reset,
      returnSlack: f => f.flightSeconds };
    expect(selectD23AthleteMastery(attempt)).toBeUndefined();
    expect(selectD23AthleteMastery({ ...attempt, resetMargin: f => f.flightSeconds })).toBeUndefined();
  });
});
