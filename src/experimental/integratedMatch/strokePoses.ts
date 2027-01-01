import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import { mirrorVisibleFabric } from './discomanFabric';
import type { ActionSequence, ProcessedSprite } from './spriteAtlas';

/** A painted moment of contact, as drawn or mirrored. */
export interface StrokePose { readonly sprite: ProcessedSprite; readonly mirrored: boolean; /** Painted for this kind of stroke, so its painted finish fits. */ readonly own: boolean; /** Pixels of reach another pose must win by. */ readonly cost: number }

const mirrors = new WeakMap<ProcessedSprite, ProcessedSprite>();
// Presentation metadata only: the already mirrored canvas faces the opposite
// way. Keep shape/anchors/physics untouched. A second mirror restores facing.
const mirroredCanvases=new WeakSet<HTMLCanvasElement>();
export const isMirroredBody=(sprite:ProcessedSprite)=>mirroredCanvases.has(sprite.canvas);
/** The whole figure with its racket hand, seen the other way round: at this size a stroke on the other side of the body. */
export function mirrored(sprite: ProcessedSprite): ProcessedSprite {
  const known = mirrors.get(sprite);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = sprite.canvas.width; canvas.height = sprite.canvas.height;
  const c = canvas.getContext('2d');
  if (!c) return sprite;
  c.translate(canvas.width, 0); c.scale(-1, 1); c.drawImage(sprite.canvas, 0, 0);
  if(!isMirroredBody(sprite))mirroredCanvases.add(canvas);
  if(ART_TEST_BUILD)mirrorVisibleFabric(sprite.canvas,canvas);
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
    poses = [...sprites].flatMap((sprite, i) => [{ sprite, mirrored: false, own: !i, cost: i ? rest : 0 }, { sprite: mirrored(sprite), mirrored: true, own: !i, cost: (i ? rest : 0) + 3 }]);
    lists.set(own, poses);
  }
  return poses;
}

/** How far a wrist bends from a straight arm, radians. */
const WRIST = .75;
/**
 * The racket angles a painted hand can hold, relative to its painted angle. The arm runs from the shoulder to the hand; a racket
 * further from its line than a wrist bends looks broken.
 */
export function wristRange(sprite: ProcessedSprite): { readonly min: number; readonly max: number } {
  const x = sprite.handX - sprite.anchorX, y = sprite.handY - .25 * sprite.height;
  const off = Math.atan2(Math.sin(Math.atan2(x, -y) - sprite.racketAngle), Math.cos(Math.atan2(x, -y) - sprite.racketAngle));
  return { min: Math.min(0, off - WRIST), max: Math.max(0, off + WRIST) };
}

/** Knees bent for a low ball, or up on the toes for a high one, as a share of the painted height. */
const BENDS = [0, .05, .1, .14, .18, -.04, -.07];
export interface Meeting extends StrokePose { readonly bend: number; /** Metres on the court to where the body has to stand. */ readonly stepX: number; readonly stepZ: number }

/**
 * Of all painted ways to hit, the one that reaches the ball with a natural wrist and the shortest step. `ball` is relative to the
 * feet, `metre` is the length of a metre across and along the court, all in screen pixels.
 */
export function chooseMeeting(poses: readonly StrokePose[], view: {
  readonly ball: { readonly x: number; readonly y: number }; readonly metre: { readonly x: number; readonly z: number }; readonly maxStep: number;
  readonly size: (sprite: ProcessedSprite) => number; readonly sweet: { readonly x: number; readonly y: number }; readonly turnedTo?: -1 | 1;
}): Meeting | undefined {
  let best: Meeting | undefined, least = Infinity;
  for (const pose of poses) {
    const { sprite } = pose, size = view.size(sprite), wrist = wristRange(sprite), swap = view.turnedTo && view.turnedTo !== racketSide(sprite) ? 16 : 0;
    const handX = (sprite.handX - sprite.anchorX) * size, handY = (sprite.handY - sprite.anchorY) * size;
    for (const bend of BENDS) for (let i = 0; i < 9; i += 1) {
      const turn = wrist.min + (wrist.max - wrist.min) * i / 8, c = Math.cos(sprite.racketAngle + turn), s = Math.sin(sprite.racketAngle + turn);
      const dx = view.ball.x - handX - view.sweet.x * c + view.sweet.y * s, dy = view.ball.y - handY - bend * sprite.height * size - view.sweet.x * s - view.sweet.y * c;
      const wantX = dx / view.metre.x, wantZ = dy / view.metre.z, far = Math.hypot(wantX, wantZ), k = far > view.maxStep ? view.maxStep / far : 1;
      const cost = Math.hypot(dx, dy) * (1 - k) * 3 + far * k * 12 + Math.abs(turn) * 5 + Math.abs(bend) * 30 + pose.cost + swap;
      if (cost < least) { least = cost; best = { ...pose, bend, stepX: wantX * k, stepZ: wantZ * k }; }
    }
  }
  return best;
}

/** The side-on stance before and after a stroke. */
export const turnedForStroke = (guard: ProcessedSprite, to: -1 | 1): ProcessedSprite => to < 0 ? mirrored(guard) : guard;
