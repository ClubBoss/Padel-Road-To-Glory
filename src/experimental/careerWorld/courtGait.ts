import type { ActorLegs, PresentationActorState } from '../integratedMatch/contract';

/**
 * Steps and turns for players who travel in the ready stance. A foot stays on its spot until the body has moved away from it,
 * then takes one step to where the body is going. A small adjustment is a shift of weight over still feet, not a patter.
 * Derived only from the positions shown.
 */
/** Furthest a planted foot gets from its place in the stance, metres. Beyond it the foot trails behind a sprint. */
export const REACH = .27;
/** How far the body moves off a foot before it steps. */
const LOOSE = .23, LEAD = .24, SETTLE = .08;
/** One foot in the air and the least it stays down, milliseconds. A fast player floats between long steps instead of pattering. */
const airTime = (speed: number) => 280 + 30 * Math.min(3, speed), STANCE_MS = 130;
const TELEPORT = .8;
/** A turn needs clear sideways travel, and lasts: players do not twitch between two sides. */
const TURN_SPEED = 2, FRONT_SPEED = 1.1, FRONT_MS = 450, HOLD_MS = 800, CLOSE_MS = 90, OPEN_MS = 150;

interface Foot { x: number; z: number; fromX: number; fromZ: number; toX: number; toZ: number; air: number; down: number }
export type Facing = -1 | 0 | 1;
interface Walk { x: number; z: number; at: number; vx: number; vz: number; still: number; left: Foot; right: Foot; facing: Facing; next: Facing; turned: number; slow: number }
const planted = (x: number, z: number): Foot => ({ x, z, fromX: x, fromZ: z, toX: x, toZ: z, air: -1, down: 1e9 });

export interface Gait { readonly legs: ActorLegs; readonly facing: Facing; readonly turning: number }

export class CourtGait {
  private readonly walks = new Map<string, Walk>();

  reset(): void { this.walks.clear(); }

  /** Advance to the position shown at `now` (ms). `front`: this player has a painted front stance to come back to. */
  step(id: string, x: number, z: number, now: number, front = false): Gait {
    let w = this.walks.get(id);
    if (!w || now < w.at || Math.hypot(x - w.x, z - w.z) > TELEPORT) {
      w = { x, z, at: now, vx: 0, vz: 0, still: 0, left: planted(x, z), right: planted(x, z), facing: 0, next: 0, turned: 1e9, slow: 0 };
      this.walks.set(id, w);
    }
    const ms = Math.min(100, now - w.at);
    if (ms > 0) {
      const blend = Math.min(1, ms / 90);
      w.vx += ((x - w.x) / ms * 1000 - w.vx) * blend; w.vz += ((z - w.z) / ms * 1000 - w.vz) * blend;
      w.x = x; w.z = z; w.at = now;
      this.walk(w, ms); this.turn(w, ms, front);
    }
    const place = (f: Foot) => ({ x: f.x - x, z: f.z - z, lift: f.air < 0 ? 0 : Math.sin(f.air * Math.PI) * Math.min(.11, .05 + .015 * Math.hypot(w.vx, w.vz)) });
    return { legs: { left: place(w.left), right: place(w.right) }, facing: w.facing, turning: w.turned < 0 ? 1 + w.turned / CLOSE_MS : Math.max(0, 1 - w.turned / OPEN_MS) };
  }

  private walk(w: Walk, ms: number): void {
    const speed = Math.hypot(w.vx, w.vz), feet = [w.left, w.right] as const;
    w.still = speed < .25 ? w.still + ms : 0;
    const lead = speed > 0 ? Math.min(LEAD, speed * .14) / speed : 0;
    for (const f of feet) if (f.air >= 0) {
      f.air += ms / airTime(speed);
      // The landing spot follows the body, so that a change of mind is one longer step.
      f.toX = w.x + w.vx * lead; f.toZ = w.z + w.vz * lead;
      const t = Math.min(1, f.air), glide = t * t * (3 - 2 * t);
      f.x = f.fromX + (f.toX - f.fromX) * glide; f.z = f.fromZ + (f.toZ - f.fromZ) * glide;
      if (t >= 1) { f.air = -1; f.down = 0; }
    } else f.down += ms;
    const off = (f: Foot) => Math.hypot(f.x - w.x, f.z - w.z);
    const [near, far] = off(w.left) > off(w.right) ? [w.right, w.left] : [w.left, w.right];
    const free = near.air < 0 || near.air > (speed > 1.5 ? .42 : .8);
    if (far.air < 0 && far.down >= STANCE_MS && free && off(far) > (w.still > 220 ? SETTLE : LOOSE)) { far.air = 0; far.fromX = far.x; far.fromZ = far.z; }
    for (const f of feet) {
      const d = off(f);
      if (d > REACH) { f.x = w.x + (f.x - w.x) * REACH / d; f.z = w.z + (f.z - w.z) * REACH / d; }
    }
  }

  private turn(w: Walk, ms: number, front: boolean): void {
    w.turned += ms;
    if (w.turned >= 0) w.facing = w.next;
    w.slow = Math.abs(w.vx) < FRONT_SPEED ? w.slow + ms : 0;
    const wanted: Facing = Math.abs(w.vx) > TURN_SPEED && Math.abs(w.vx) > Math.abs(w.vz) * .7 ? (w.vx < 0 ? -1 : 1) : front && w.slow > FRONT_MS ? 0 : w.facing;
    if (wanted !== w.facing && w.turned >= HOLD_MS) { w.next = wanted; w.turned = -CLOSE_MS; }
  }

  /**
   * Career World's running look. The painted run poses all face right and hold the same leg in front, so they slide, and to the
   * left they run backwards. The ready stance with real steps and a turned body works in every direction.
   */
  dress(actors: readonly PresentationActorState[], now: number): readonly PresentationActorState[] {
    return actors.map(a => {
      if (a.position.mode !== 'world-3d') return a;
      const { legs, facing, turning } = this.step(a.id, a.position.x, a.position.z, now, a.isHero);
      if (a.action !== 'ready' && a.action !== 'run_left' && a.action !== 'run_right') return a;
      const kinematics = a.kinematics ?? { leanRad: 0, crouchPx: 0, isPlanted: true };
      return { ...a, action: 'ready' as const, kinematics: { ...kinematics, shuffleStep: undefined, shufflePx: 0, legs, facing, turning } };
    });
  }
}
