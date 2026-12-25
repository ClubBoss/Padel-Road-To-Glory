import type { ProcessedSprite } from './spriteAtlas';

/** One bitmap for each side of a painted stance, kept for the match. */
export type TurnedSprites = WeakMap<ProcessedSprite, { left?: ProcessedSprite; right?: ProcessedSprite }>;

/**
 * A player turned to one side of the screen. Painted stances look to the right; to the left the body is mirrored while the
 * racket stays in the right hand, which is on the same side of the screen as before.
 *
 * `side`: a separate painted side stance, for the hero whose ready stance is seen straight from behind.
 */
export function turnedSprite(cache: TurnedSprites, ready: ProcessedSprite, side: ProcessedSprite | undefined, facing: -1 | 1): ProcessedSprite {
  const from = side ?? ready;
  if (facing > 0 && !side) return ready;
  let both = cache.get(from);
  if (!both) cache.set(from, both = {});
  const stored = facing > 0 ? both.right : both.left;
  if (stored) return stored;
  const grip = { racketAngle: ready.racketAngle, racketBehind: ready.racketBehind, drawGripOverlay: ready.drawGripOverlay };
  // The hero's guard: the racket stands beside the shoulder, tilted away from the face. To the right it is in the painted fist.
  if (facing > 0) return both.right = { ...from, ...grip, handX: .9 * from.width, handY: .36 * from.height, racketAngle: .5 };
  const canvas = document.createElement('canvas');
  canvas.width = from.canvas.width; canvas.height = from.canvas.height;
  const c = canvas.getContext('2d');
  if (!c) return ready;
  c.translate(canvas.width, 0); c.scale(-1, 1); c.drawImage(from.canvas, 0, 0);
  // Mirroring brings the other hand, hanging by the hip, to the racket's side.
  const hip = { handX: (from.handX > from.width / 2 ? .95 : .05) * from.width, handY: .585 * from.height };
  return both.left = { ...from, canvas, anchorX: from.width - from.anchorX, ...grip, ...(side ? { handX: .92 * from.width, handY: .47 * from.height } : hip) };
}

/** Width of the body during a turn: it narrows and opens again, as a body seen from the side does. */
export const turnWidth = (turning: number): number => 1 - .2 * Math.sin(Math.min(1, Math.max(0, turning)) * Math.PI / 2) ** 2;
