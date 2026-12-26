import type { ProcessedSprite } from './spriteAtlas';

/**
 * The original rest drawings for these seven bodies show a loose arm, suitable between points.
 * On the active phone court hinge that same painted forearm at its elbow. The palm and handle travel
 * together; no tint, substitute hand, mirrored player or new equipment image. Coordinates are
 * landmarks on a common 160×300 proof of the body, not screen coordinates or simulated reach.
 * Only known ready/split-step frames opt in: an unknown kit keeps its own painting.
 */
interface Arm {
  readonly elbow: readonly [number, number]; readonly palm: readonly [number, number];
  readonly turn: number; readonly face: number; readonly rear?: true;
}
const mia: Arm = { elbow: [27, 128], palm: [16, 176], turn: -1.43, face: .90 };
const leo: Arm = { elbow: [26, 128], palm: [18, 176], turn: -1.43, face: .92 };
const mateo: Arm = { elbow: [124, 125], palm: [140, 166], turn: -2.25, face: .48, rear: true };
const ARMS: Readonly<Record<string, Readonly<Record<string, Arm>>>> = {
  mia: { '215x415': mia, '184x354': mia }, nora: { '219x424': mia },
  leo: { '229x415': leo, '196x354': leo }, sam: { '227x414': leo },
  mateo: { '205x345': mateo, '230x390': mateo }, sofia: { '102x173': mateo },
  alex: { '259x387': { ...mateo, elbow: [118,128], palm: [130,168] } }, // one lowered split step, not the normal rear guard
};

const cache = new WeakMap<ProcessedSprite, ProcessedSprite>();
const prepared = new WeakSet<ProcessedSprite>();
export const isPreparedGrip = (sprite: ProcessedSprite): boolean => prepared.has(sprite);

/** Render-only; never pass this variation into stroke selection, contact registration or replays. */
export function readyGrip(sprite: ProcessedSprite, body: string): ProcessedSprite {
  const arm = ARMS[body]?.[`${sprite.width}x${sprite.height}`];
  if (!arm || typeof document === 'undefined') return sprite;
  const saved = cache.get(sprite);
  if (saved) return saved;

  const original = sprite.canvas, copy = document.createElement('canvas');
  const w = copy.width = original.width, h = copy.height = original.height;
  const c = copy.getContext('2d');
  if (!c || !w || !h) return sprite;
  const sx = w / 160, sy = h / 300;
  const [ex,ey] = arm.elbow, [hx,hy] = arm.palm;
  // The inner edge follows the strip of air between the lowered arm and the shorts.
  const forearm = (overlap: number) => {
    c.beginPath();
    const path = arm.rear
      ? [[ex-9,ey-overlap],[160,ey-overlap],[160,187],[hx-8,187],[hx-13,159],[ex-6,143]]
      : [[0,ey-overlap],[ex+8,ey-overlap],[31,147],[29,165],[30,198],[0,198]];
    path.forEach(([x,y],i) => i ? c.lineTo(x!*sx,y!*sy) : c.moveTo(x!*sx,y!*sy));
    c.closePath();
  };
  const torso = () => {
    c.drawImage(original,0,0);
    c.save(); forearm(-1); c.clip(); c.clearRect(0,0,w,h); c.restore();
  };
  const bentArm = () => {
    c.save(); c.translate(ex*sx,ey*sy); c.rotate(arm.turn); c.translate(-ex*sx,-ey*sy);
    forearm(4); c.clip(); c.drawImage(original,0,0); c.restore();
  };
  c.imageSmoothingEnabled = false;
  torso();
  if (arm.rear) c.globalCompositeOperation = 'destination-over'; // hands in front of the rear-view player
  bentArm();

  const dx = (hx-ex)*sx, dy = (hy-ey)*sy, cos = Math.cos(arm.turn), sin = Math.sin(arm.turn);
  const ready = { ...sprite, canvas: copy,
    handX: (ex*sx + dx*cos - dy*sin)*sprite.width/w,
    handY: (ey*sy + dx*sin + dy*cos)*sprite.height/h,
    racketAngle: arm.face, racketBehind: Boolean(arm.rear),
  };
  prepared.add(ready); cache.set(sprite,ready);
  return ready;
}
