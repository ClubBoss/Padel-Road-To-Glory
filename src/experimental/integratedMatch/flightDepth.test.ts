import { expect, it } from 'vitest';
import { splitFlightAtNet } from './flightDepth';

it('splits a visible segment at the net in both flight directions', () => {
  const far = { x: 1, y: 1, z: -1 };
  const near = { x: 5, y: 3, z: 3 };
  expect(splitFlightAtNet(far, near)).toEqual({ x: 2, y: 1.5 });
  expect(splitFlightAtNet(near, far)).toEqual({ x: 2, y: 1.5 });
  expect(splitFlightAtNet(far, { ...near, z: 0 })).toBeUndefined();
  expect(splitFlightAtNet(far, { ...near, z: -3 })).toBeUndefined();
});
