import { expect, it } from 'vitest';
import { rehearsalAngleDispersion as dispersion } from './rehearsalAngleDispersion';

it('separates a genuine cross-court angle from a parallel stroke next to the glass', () => {
  expect(dispersion({x:4.05,z:4},{x:4.1,z:-6},1)).toBe(1);
  expect(dispersion({x:-4,z:3},{x:0,z:-5},1)).toBeCloseTo(1.20); // sharp even with a center target
  expect(dispersion({x:-4,z:3},{x:0,z:-5},10)).toBeCloseTo(1.08);
  expect(dispersion({x:0,z:6},{x:3.6,z:-4},1)).toBeCloseTo(1 + .2 * .4 / .9);
});

it('keeps the same angle when translated or mirrored, even when wall margin changes', () => {
  const first = dispersion({x:-1,z:4},{x:2.6,z:-6},5);
  expect(dispersion({x:-2,z:5},{x:1.6,z:-5},5)).toBe(first);
  expect(dispersion({x:1,z:4},{x:-2.6,z:-6},5)).toBe(first);
  expect(dispersion({x:1,z:-4},{x:-2.6,z:6},5)).toBe(first);
  expect(dispersion({x:-1,z:4},{x:2.6,z:4},5)).toBe(1);
  expect(dispersion({x:-1,z:4},{x:2.6,z:3},5)).toBe(1);
  expect(dispersion({x:-1,z:4},{x:2.6,z:NaN},5)).toBe(1);
  expect(dispersion({x:-1,z:4},{x:2.6,z:-6},Infinity)).toBe(1);
});
