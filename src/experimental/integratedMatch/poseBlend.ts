import type { ProcessedSprite } from './spriteAtlas';

/** What is left of the previous painted pose: the body leaves a short blur while the racket hand travels to its new place. */
export interface BlendedPose { readonly sprite: ProcessedSprite; readonly weight: number; readonly ghost: number; readonly handX: number; readonly handY: number; readonly rotation: number }

/** Seconds from one painted pose to the next. */
export const BLEND_SEC = .085;
const BLUR_SEC = .05;

interface Memory { sprite: ProcessedSprite; from?: ProcessedSprite; since: number; at: number; handX: number; handY: number; rotation: number; startX: number; startY: number; startRotation: number }

/** One memory per athlete. Hand places are in body units, so that they hold at any distance from the camera. */
export class PoseBlend {
  private readonly memory = new Map<string, Memory>();

  /** `freedom` 0..1: how far the racket may still be from its true place (none at contact). */
  begin(id: string, sprite: ProcessedSprite, now: number, freedom: number): BlendedPose | undefined {
    const m = this.memory.get(id);
    if (!m || now < m.at || now - m.at > .25) {
      this.memory.set(id, { sprite, since: now, at: now, handX: 0, handY: 0, rotation: 0, startX: 0, startY: 0, startRotation: 0 });
      return undefined;
    }
    if (m.sprite !== sprite) Object.assign(m, { from: m.sprite, sprite, since: m.at, startX: m.handX, startY: m.handY, startRotation: m.rotation });
    m.at = now;
    const t = (now - m.since) / BLEND_SEC;
    if (!m.from || t >= 1) { m.from = undefined; return undefined; }
    const weight = (1 - t * t * (3 - 2 * t)) * Math.max(0, Math.min(1, freedom));
    return weight > .01 ? { sprite: m.from, weight, ghost: Math.max(0, .55 * (1 - (now - m.since) / BLUR_SEC)) * Math.min(1, freedom), handX: m.startX, handY: m.startY, rotation: m.startRotation } : undefined;
  }

  /** The hand and the racket as drawn now. */
  end(id: string, handX: number, handY: number, rotation: number): void {
    const m = this.memory.get(id);
    if (m) Object.assign(m, { handX, handY, rotation });
  }
}

const guards = new WeakMap<ProcessedSprite, ProcessedSprite>();
/** The side-on stance before a stroke. The hero's painted guard hides the racket behind the head: here it stands in the fist. */
export function turnedForStroke(side: ProcessedSprite, ready: ProcessedSprite, hero: boolean): ProcessedSprite {
  if (!hero) return side;
  let guard = guards.get(side);
  if (!guard) guards.set(side, guard = { ...side, handX: .9 * side.width, handY: .36 * side.height, racketAngle: .5, racketBehind: false, drawGripOverlay: ready.drawGripOverlay });
  return guard;
}
