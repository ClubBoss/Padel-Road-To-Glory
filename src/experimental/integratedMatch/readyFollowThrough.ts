import { normalizeAngle } from './strokeReach';

/** Settle the drawn racket into the authored ready grip angle after a real
 * strike. This is a rotation about the current cropped sprite's hand; the
 * body frame, contact reach, and kernel timing remain on their own tracks. */
export function readyFollowThrough(input: {
  rotation: number;
  readyRotation: number;
  progress: number;
  contactProgress: number;
  ticksToImpact: number;
  madeContact: boolean;
  reachWeight: number;
}): number {
  const { rotation, readyRotation, progress, contactProgress, ticksToImpact, madeContact, reachWeight } = input;
  if (!madeContact || ticksToImpact >= 0 || reachWeight > 0 ||
      ![rotation, readyRotation, progress, contactProgress, ticksToImpact, reachWeight].every(Number.isFinite) ||
      contactProgress < 0 || contactProgress >= 1) return rotation;
  const recovery = (progress - contactProgress) / (1 - contactProgress);
  // Let the existing authored finish read before returning to ready.
  const x = Math.max(0, Math.min(1, (recovery - 0.33) / 0.67));
  const ease = x * x * (3 - 2 * x);
  return rotation + normalizeAngle(readyRotation - rotation) * ease;
}
