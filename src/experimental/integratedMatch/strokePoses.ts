import type { ActionSequence, ProcessedSprite } from './spriteAtlas';

/** A painted moment of contact, as drawn or mirrored. */
export interface StrokePose { readonly sprite: ProcessedSprite; readonly mirrored: boolean; /** Pixels of reach another pose must win by. */ readonly cost: number }

const mirrors = new WeakMap<ProcessedSprite, ProcessedSprite>();
/** The whole figure with its racket hand, seen the other way round: at this size a stroke on the other side of the body. */
export function mirrored(sprite: ProcessedSprite): ProcessedSprite {
  const known = mirrors.get(sprite);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = sprite.canvas.width; canvas.height = sprite.canvas.height;
  const c = canvas.getContext('2d');
  if (!c) return sprite;
  c.translate(canvas.width, 0); c.scale(-1, 1); c.drawImage(sprite.canvas, 0, 0);
  const other = { ...sprite, canvas, anchorX: sprite.width - sprite.anchorX, handX: sprite.width - sprite.handX, racketAngle: -sprite.racketAngle };
  mirrors.set(sprite, other);
  return other;
}

/** The side of the body the racket hand is painted on. */
export const racketSide = (sprite: ProcessedSprite): -1 | 1 => sprite.handX < sprite.anchorX ? -1 : 1;

const GROUND = ['forehand', 'backhand', 'volley_fh', 'volley_bh', 'lob', 'glass_recover_fh', 'glass_recover_bh'] as const;
const contactOf = (s: ActionSequence) => s.frames[Math.min(s.frames.length - 1, Math.floor(s.contactProgress * s.frames.length))]!;
const lists = new WeakMap<ActionSequence, StrokePose[]>();

/** All painted ways to meet a ball in this kind of stroke, the recorded kind first in case of a tie. */
export function meetingPoses(bank: Readonly<Record<string, ActionSequence>>, action: string, overhead: boolean): readonly StrokePose[] {
  const own = bank[action];
  if (!own) return [];
  let poses = lists.get(own);
  if (!poses) {
    const sprites = new Set([contactOf(own)]);
    for (const kind of GROUND) if (bank[kind]) sprites.add(contactOf(bank[kind]));
    // The hero's low racket is painted one frame before the contact of a lob.
    if (!overhead && bank.lob && bank.lob.frames.length > 4) sprites.add(bank.lob.frames[1]!);
    // An overhead is met at head height only when the raised arm would miss the ball.
    const rest = overhead ? 12 : 2;
    poses = [...sprites].flatMap((sprite, i) => [{ sprite, mirrored: false, cost: i ? rest : 0 }, { sprite: mirrored(sprite), mirrored: true, cost: (i ? rest : 0) + 3 }]);
    lists.set(own, poses);
  }
  return poses;
}

const guards = new WeakMap<ProcessedSprite, ProcessedSprite>();
/** The side-on stance before and after a stroke. The hero's painted guard hides the racket behind the head: here it stands in the fist. */
export function turnedForStroke(side: ProcessedSprite, ready: ProcessedSprite, hero: boolean, to: -1 | 1): ProcessedSprite {
  let guard = hero ? guards.get(side) : side;
  if (!guard) guards.set(side, guard = { ...side, handX: .9 * side.width, handY: .36 * side.height, racketAngle: .5, racketBehind: false, drawGripOverlay: ready.drawGripOverlay });
  return to < 0 ? mirrored(guard) : guard;
}
