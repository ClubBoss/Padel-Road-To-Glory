import { BOUNCE, type Ground } from './ground';
import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { netTopHeightAtX } from '../integratedMatch/trajectoryModel';

export type Team = 'near' | 'far';
export type Surface = 'floor' | 'net' | 'glass' | 'mesh' | 'out';
export type Wall = 'rear_near' | 'rear_far' | 'side_left' | 'side_right';
export type Finish = 'second_bounce' | 'own_floor' | 'direct_wall' | 'own_mesh' | 'net' | 'out' | 'service_fault';
export interface Position { x: number; y: number; z: number }
export interface Ball extends Position {
  vx: number;
  vy: number;
  vz: number;
  hitter: Team;
  bounced: boolean;
  offGlass: boolean;
  /** The club court this ball bounces on (ground.ts). Absent on the usual one. */ ground?: Ground;
}
export interface Contact extends Position {
  surface: Surface;
  wall?: Wall;
  team: Team;
}
export interface PointResult { winner: Team; reason: Finish; serviceFence?: true }

export const otherTeam = (team: Team): Team => team === 'near' ? 'far' : 'near';
export const sideOf = (z: number): Team => z >= 0 ? 'near' : 'far';

const GRAVITY = 9.81;
const RADIUS = COURT_WORLD.BALL_RADIUS;
const TURF_RESTITUTION = 0.72;
const TURF_DRAG = 0.92;
const GLASS_RESTITUTION = 0.74;
const WALL_DRAG = 0.9;
const MESH_RESTITUTION = 0.44;
const REAR_MESH_TOP = 4;
const SIDE_MESH_TOP = 3;
const TOI_EPSILON = 1e-9;

interface Impact { time: number; axis: 'floor' | 'net' | 'x' | 'z'; plane: number }

// Adapted from the R7 donor ballPhysics wall geometry and rebound coefficients.
// Use the accepted C+ physical radius and sweep to the first surface before resolving rules.
function wallSurface(axis: 'x' | 'z', { y, z }: Position): 'glass' | 'mesh' | 'out' {
  if (axis === 'z') {
    if (y > REAR_MESH_TOP) return 'out';
    return y <= COURT_WORLD.BACK_GLASS_H ? 'glass' : 'mesh';
  }
  // FIP crystal enclosure: a 4 m side-glass panel from each end,
  // with a top mesh extension at the outermost 2 m.
  const depth = Math.abs(z);
  if (y > (depth >= 8 ? REAR_MESH_TOP : SIDE_MESH_TOP)) return 'out';
  return depth >= 6 && y <= COURT_WORLD.BACK_GLASS_H ? 'glass' : 'mesh';
}

function nextImpact(ball: Ball, duration: number): Impact | undefined {
  let first: Impact | undefined;
  function consider(axis: Impact['axis'], plane: number, time: number) {
    if (time < -TOI_EPSILON || time > duration) return;
    if (!first || time < first.time) first = { time: Math.max(0, time), axis, plane };
  }

  // The earlier contact wins at corners. Walls take precedence for an exact corner tie.
  if (ball.vz) {
    const plane = Math.sign(ball.vz) * (COURT_WORLD.HALF_L - RADIUS);
    consider('z', plane, (plane - ball.z) / ball.vz);
    if (ball.z * ball.vz < 0) {
      const time = -ball.z / ball.vz;
      const height = ball.y + ball.vy * time - GRAVITY * time * time / 2;
      const netX = ball.x + ball.vx * time;
      if (height - RADIUS <= netTopHeightAtX(netX)) consider('net', 0, time);
    }
  }
  if (ball.vx) {
    const plane = Math.sign(ball.vx) * (COURT_WORLD.HALF_W - RADIUS);
    consider('x', plane, (plane - ball.x) / ball.vx);
  }
  consider('floor', RADIUS,
    (ball.vy + Math.sqrt(ball.vy * ball.vy + 2 * GRAVITY * Math.max(0, ball.y - RADIUS))) / GRAVITY);
  return first;
}

export function advanceBall(ball: Ball, dt: number, emit?: (contact: Contact) => void, serveReturnTeam?: Team): PointResult | undefined {
  let remaining = dt;
  while (remaining > TOI_EPSILON) {
    const impact = nextImpact(ball, remaining);
    const t = impact?.time ?? remaining;
    ball.x += ball.vx * t;
    ball.y += ball.vy * t - GRAVITY * t * t / 2;
    ball.z += ball.vz * t;
    ball.vy -= GRAVITY * t;
    remaining -= t;
    if (!impact) return;

    const team = sideOf(ball.z);
    const ownSide = team === ball.hitter;
    if (impact.axis === 'floor') {
      ball.y = RADIUS;
      emit?.({ x: ball.x, y: 0, z: ball.z, surface: 'floor', team });
      if (ball.bounced) return { winner: ball.hitter, reason: 'second_bounce' };
      if (ownSide) return { winner: otherTeam(ball.hitter), reason: 'own_floor' };
      ball.bounced = true;
      const turf = ball.ground === undefined ? undefined : BOUNCE[ball.ground], drag = turf ? TURF_DRAG * turf.grip : TURF_DRAG;
      ball.vy *= -(turf ? TURF_RESTITUTION * turf.lift : TURF_RESTITUTION);
      ball.vx *= drag;
      ball.vz *= drag;
      continue;
    }
    if (impact.axis === 'net') {
      ball.z = 0;
      emit?.({ x: ball.x, y: ball.y, z: 0, surface: 'net', team });
      const top = netTopHeightAtX(ball.x);
      if (ball.y < top) {
        return { winner: ball.bounced ? ball.hitter : otherTeam(ball.hitter), reason: 'net' };
      }
      // A contact with the top tape that continues across is live.
      ball.vz *= 0.58;
      ball.vx *= 0.8;
      ball.vy = Math.max(0.3, ball.vy * 0.5);
      continue;
    }
    const { axis, plane } = impact;
    ball[axis] = plane;
    const wall = axis === 'z'
      ? (plane > 0 ? 'rear_near' : 'rear_far')
      : (plane > 0 ? 'side_right' : 'side_left');
    const surface = wallSurface(axis, ball);
    emit?.({ x: ball.x, y: ball.y, z: ball.z, surface, team, wall });
    // Rule 7(e): a legally landed, unreturned serve faults at the metal fence.
    // Resolve here at the first actual impact, before a possible second floor in this same step.
    if (surface === 'mesh' && ball.bounced && team === serveReturnTeam && !ownSide) {
      return { winner: team, reason: 'service_fault', serviceFence:true };
    }
    if (surface === 'out') {
      return { winner: ball.bounced ? ball.hitter : otherTeam(ball.hitter), reason: 'out' };
    }
    if (!ball.bounced && !ownSide) return { winner: team, reason: 'direct_wall' };
    if (!ball.bounced && surface === 'mesh') return { winner: otherTeam(team), reason: 'own_mesh' };
    const restitution = surface === 'glass' ? GLASS_RESTITUTION * (ball.ground === undefined ? 1 : BOUNCE[ball.ground].glass) : MESH_RESTITUTION;
    if (axis === 'x') {
      ball.vx *= -restitution;
      ball.vz *= WALL_DRAG;
    } else {
      ball.vz *= -restitution;
      ball.vx *= WALL_DRAG;
    }
    ball.offGlass ||= surface === 'glass' && ball.bounced;
  }
}

export function driveTo(ball: Ball, x: number, z: number, loft: number, hitter: Team, margin = 0.22): void {
  const netFraction = Math.abs(ball.z / (z - ball.z));
  const netX = ball.x + (x - ball.x) * netFraction;
  const clearance = netTopHeightAtX(netX) + RADIUS + margin;
  const rise = clearance - (ball.y * (1 - netFraction) + RADIUS * netFraction);
  const clearTime = Math.sqrt(Math.max(0, 2 * rise / (GRAVITY * netFraction * (1 - netFraction))));
  const duration = Math.max(loft, Math.min(1.65, clearTime));
  ball.vx = (x - ball.x) / duration;
  ball.vz = (z - ball.z) / duration;
  ball.vy = (RADIUS - ball.y) / duration + GRAVITY * duration / 2;
  ball.hitter = hitter;
  ball.bounced = false;
  ball.offGlass = false;
}

/**
 * Resolve a flight-time lower bound at the requested landing point.
 * v^2 = (dx^2+dz^2+dy^2)/t^2 + g*dy + g^2*t^2/4.
 * Preserve an already feasible flight. On the fast branch, use the exact
 * lower root rather than overshooting a cap by an arbitrary 40ms step.
 * If no compatible flight exists, return false without inventing a new aim.
 */
export function driveToCapped(ball: Ball, x: number, z: number, loft: number, hitter: Team, cap: number, margin = 0.22): boolean {
  driveTo(ball, x, z, loft, hitter, margin);
  if (!Number.isFinite(cap) || Math.hypot(ball.vx, ball.vy, ball.vz) <= cap + 1e-9) return true;
  const dy = RADIUS - ball.y;
  const d2 = (x - ball.x) ** 2 + (z - ball.z) ** 2 + dy ** 2;
  const b = cap ** 2 - GRAVITY * dy;
  const discriminant = b ** 2 - GRAVITY ** 2 * d2;
  if (b <= 0 || discriminant < 0) return false;
  const lower = Math.sqrt(2 * d2 / (b + Math.sqrt(discriminant)));
  // Only extending a too-fast flight preserves the intended trajectory family.
  // A too-high requested arc or unreachable target is explicitly infeasible.
  driveTo(ball, x, z, Math.max(loft, lower), hitter, margin);
  return Math.hypot(ball.vx, ball.vy, ball.vz) <= cap + 1e-8;
}

/** Presentation only: a ball that has hit the net sinks into it and drops on the side it came from. The point is recorded with the ball exactly in the net line. */
export function stopAtNet(ball: Ball): Ball {
  const from = ball.vz > 0 ? -1 : 1;
  ball.z = from * (RADIUS + .02);
  ball.vz = from * Math.min(.55, Math.abs(ball.vz) * .05);
  ball.vx *= .12; ball.vy = Math.max(-1, Math.min(.4, ball.vy * .2));
  return ball;
}

/**
 * Presentation-only dead-ball physics after a point has ended: gravity, floor and wall bounces with losses, rolling
 * friction, then rest. No rules, no events. The net is a soft barrier.
 */
export function advanceDead(ball: Ball, dt: number): void {
  if (ball.y <= RADIUS + 1e-6 && Math.hypot(ball.vx, ball.vz) < 0.12 && Math.abs(ball.vy) < 0.05) { ball.vx = ball.vz = ball.vy = 0; ball.y = RADIUS; return; }
  const prevZ = ball.z;
  ball.vy -= GRAVITY * dt;
  ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
  const maxX = COURT_WORLD.HALF_W - RADIUS; const maxZ = COURT_WORLD.HALF_L - RADIUS;
  if (Math.abs(ball.x) > maxX) { ball.x = Math.sign(ball.x) * maxX; ball.vx *= -0.55; ball.vz *= 0.9; }
  if (Math.abs(ball.z) > maxZ) { ball.z = Math.sign(ball.z) * maxZ; ball.vz *= -0.55; ball.vx *= 0.9; }
  if (prevZ * ball.z < 0 && ball.y < netTopHeightAtX(ball.x)) { ball.z = prevZ; ball.vz *= -0.25; ball.vx *= 0.6; }
  if (ball.y <= RADIUS) {
    ball.y = RADIUS;
    ball.vy = ball.vy < -0.7 ? -ball.vy * 0.52 : 0;
    ball.vx *= 0.88; ball.vz *= 0.88;
  }
  if (ball.y <= RADIUS + 1e-6 && ball.vy === 0) { ball.vx *= 0.985; ball.vz *= 0.985; }
}
