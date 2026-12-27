import type { Coming } from './courtWindup';
import { RAISE_FROM } from '../integratedMatch/grips';
import type { ActorLegs, FootOffset, PresentationActorState } from '../integratedMatch/contract';

/**
 * Steps for players who travel in the ready stance. A foot stays on its spot until the body has moved away from it,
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

interface Foot { x: number; z: number; fromX: number; fromZ: number; toX: number; toZ: number; air: number; down: number }
interface Walk { x: number; z: number; at: number; vx: number; vz: number; still: number; left: Foot; right: Foot }
const planted = (x: number, z: number): Foot => ({ x, z, fromX: x, fromZ: z, toX: x, toZ: z, air: -1, down: 1e9 });

/**
 * The painted pose at `ticks` before (or, negative, after) contact: turned, contact, back through the turn. Three calm poses
 * instead of five that change every 30 ms. Serves and overheads keep their own painted finish.
 */
export function strokePose(action: PresentationActorState['action'], team: PresentationActorState['team'], ticks: number): 'turned' | 'contact' | 'rest' | undefined {
  if (action === 'serve') return undefined;
  if (ticks > 0) return ticks > 2 && team === 'near' ? 'turned' : 'contact';
  if (action === 'smash' || action === 'bandeja') return ticks > -3 ? 'contact' : undefined;
  return ticks > -8 ? 'contact' : team === 'near' ? 'turned' : 'rest';
}

export class CourtGait {
  private readonly walks = new Map<string, Walk>();

  reset(): void { this.walks.clear(); }

  /** Advance to the position shown at `now` (ms). */
  step(id: string, x: number, z: number, now: number): ActorLegs {
    let w = this.walks.get(id);
    if (!w || now < w.at || Math.hypot(x - w.x, z - w.z) > TELEPORT) {
      w = { x, z, at: now, vx: 0, vz: 0, still: 0, left: planted(x, z), right: planted(x, z) };
      this.walks.set(id, w);
    }
    const ms = Math.min(100, now - w.at);
    if (ms > 0) {
      const blend = Math.min(1, ms / 90);
      w.vx += ((x - w.x) / ms * 1000 - w.vx) * blend; w.vz += ((z - w.z) / ms * 1000 - w.vz) * blend;
      w.x = x; w.z = z; w.at = now;
      this.walk(w, ms);
    }
    const place = (f: Foot) => ({ x: f.x - x, z: f.z - z, lift: f.air < 0 ? 0 : Math.sin(f.air * Math.PI) * Math.min(.11, .05 + .015 * Math.hypot(w.vx, w.vz)) });
    return { left: place(w.left), right: place(w.right) };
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

  /**
   * Career World's running look. The painted run poses all face right and hold the same leg in front, so they slide, and to the
   * left they run backwards. The ready stance with real steps works in every direction. The body turns
   * only in a stroke, where the turn is painted.
   */
  dress(actors: readonly PresentationActorState[], now: number, turned: (id: string) => -1 | 1 | undefined = () => undefined,
    coming: (id: string) => Coming | undefined = () => undefined, drawn: (id: string) => { x: number; z: number } | undefined = () => undefined,
    lift: (id: string) => { readonly raise: number; readonly side: -1 | 1 } | undefined = () => undefined): readonly PresentationActorState[] {
    return actors.map(a => {
      if (a.position.mode !== 'world-3d') return a;
      const off = drawn(a.id), legs = this.step(a.id, a.position.x + (off?.x ?? 0), a.position.z + (off?.z ?? 0), now), ahead = coming(a.id), up = lift(a.id), arm = up && up.raise > RAISE_FROM ? up : undefined;
      const kinematics = a.kinematics ?? { leanRad: 0, crouchPx: 0, isPlanted: true };
      if (a.strike) {
        // The feet come under the painted stroke by contact and step out of it again at the end of the follow-through.
        const t = a.strike.ticksToImpact, pose = strokePose(a.action, a.team, t);
        const k = t > 0 ? Math.min(1, t / 5) : pose ? Math.max(0, Math.min(1, (-t - 8) / 6)) : 0;
        const ease = (f: FootOffset) => ({ x: f.x * k, z: f.z * k, lift: f.lift * k });
        return { ...a, kinematics: { ...kinematics, legs: { left: ease(legs.left), right: ease(legs.right) }, ...(pose ? { pose } : {}), ...(arm ? { raise: arm.raise, side: arm.side } : {}) } };
      }
      const side = a.team === 'near' ? turned(a.id) ?? arm?.side : undefined;
      if (a.action !== 'ready' && a.action !== 'run_left' && a.action !== 'run_right') return a;
      // Subtle split-step athletic compression as the ball approaches the hitter, grounding preparation without altering lean.
      const coil = ahead && ahead.ticksToImpact > 0 && ahead.ticksToImpact <= 16 ? .035 * Math.sin(Math.min(1, (16 - ahead.ticksToImpact) / 16) * Math.PI) : 0;
      const readyCompression = coil > 0 ? Math.max(kinematics.readyCompression ?? 0, coil) : kinematics.readyCompression;
      return { ...a, action: 'ready' as const, kinematics: { ...kinematics, ...(readyCompression !== undefined ? { readyCompression } : {}), shuffleStep: undefined, shufflePx: 0, legs, ...(side ? { pose: 'turned' as const, side } : {}), ...(arm ? { raise: arm.raise } : {}), ...(ahead ? { coming: ahead } : {}) } };
    });
  }
}
