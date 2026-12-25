import type { ActorLegs, PresentationActorState } from '../integratedMatch/contract';

/**
 * Steps for players who travel in the ready stance. Each foot stands still on the court while the body passes over it, then
 * swings to the next spot, so nobody slides. Derived only from positions on screen: distance drives the step, not time.
 */
/** Furthest a foot gets from its place in the stance, metres. The painted legs cannot reach much further. */
export const REACH = .24;
const START = .5, STOP = .22, BLEND_MS = 130, TELEPORT = .8;

/** Ground covered by one step of both feet, metres. Longer when fast, so that a sprint does not become a flutter. */
export const strideOf = (speed: number): number => .95 + .14 * speed;

/** Where one foot is along the travel (metres from its place in the stance) and how high. The first part of the cycle is stance. */
export function footAt(phase: number, stride: number, speed: number): { along: number; lift: number } {
  const p = phase - Math.floor(phase), reach = Math.min(REACH, stride / 4), stance = 2 * reach / stride;
  if (p < stance) return { along: reach - p * stride, lift: 0 };
  const t = (p - stance) / (1 - stance), glide = t * t * (3 - 2 * t);
  return { along: -reach + 2 * reach * glide, lift: Math.sin(t * Math.PI) * Math.min(.17, .07 + .022 * speed) };
}

interface Walk { x: number; z: number; at: number; phase: number; speed: number; dx: number; dz: number; moving: boolean; weight: number }

export class CourtGait {
  private readonly walks = new Map<string, Walk>();

  reset(): void { this.walks.clear(); }

  /** Advance to the position shown at `now` (ms) and return the legs, or nothing for a player who stands. */
  step(id: string, x: number, z: number, now: number): ActorLegs | undefined {
    const w = this.walks.get(id);
    if (!w || now < w.at || Math.hypot(x - w.x, z - w.z) > TELEPORT) {
      this.walks.set(id, { x, z, at: now, phase: 0, speed: 0, dx: 1, dz: 0, moving: false, weight: 0 });
      return undefined;
    }
    const ms = now - w.at;
    if (ms > 0) {
      const mx = x - w.x, mz = z - w.z, moved = Math.hypot(mx, mz), blend = Math.min(1, ms / 60);
      w.speed += (Math.min(8, moved / ms * 1000) - w.speed) * blend;
      if (moved > .001) { w.dx += (mx / moved - w.dx) * blend; w.dz += (mz / moved - w.dz) * blend; }
      w.moving = w.speed > (w.moving ? STOP : START);
      w.weight = Math.max(0, Math.min(1, w.weight + (w.moving ? ms : -ms) / BLEND_MS));
      if (!w.weight) w.phase = 0;
      w.phase += moved / strideOf(w.speed);
      w.x = x; w.z = z; w.at = now;
    }
    if (!w.weight) return undefined;
    const stride = strideOf(w.speed), foot = (phase: number) => {
      const f = footAt(phase, stride, w.speed);
      return { x: f.along * w.dx * w.weight, z: f.along * w.dz * w.weight, lift: f.lift * w.weight };
    };
    // The foot on the side of the travel opens the step.
    const lead = w.phase + .5, trail = w.phase;
    return { left: foot(w.dx < 0 ? lead : trail), right: foot(w.dx < 0 ? trail : lead) };
  }

  /**
   * Career World's running look. The painted run poses all face right and hold the same leg in front, so they slide, and to the
   * left they run backwards. The ready stance with real steps faces the play in every direction.
   */
  dress(actors: readonly PresentationActorState[], now: number): readonly PresentationActorState[] {
    return actors.map(a => {
      if (a.position.mode !== 'world-3d') return a;
      const legs = this.step(a.id, a.position.x, a.position.z, now);
      const running = a.action === 'run_left' || a.action === 'run_right';
      if (!running && a.action !== 'ready') return a;
      const kinematics = a.kinematics ?? { leanRad: 0, crouchPx: 0, isPlanted: true };
      return { ...a, action: 'ready' as const, kinematics: { ...kinematics, shuffleStep: undefined, shufflePx: legs ? 14 * Math.max(legs.left.lift, legs.right.lift) : 0, ...(legs ? { legs } : {}) } };
    });
  }
}
