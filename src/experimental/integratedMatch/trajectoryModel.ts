import type { RallyPair, RallyShot, RallyStroke } from '../../core/match/rallyTrace';
import { COURT_WORLD } from './courtProjection';

/**
 * Shared ordered presentation contact model for Padel: Road to Glory.
 *
 * Single source of truth driving:
 * - Ball 3D trajectory (`sampleAt(u)`)
 * - Motion trails
 * - Turf bounce ripples & rear-glass impact highlights
 * - Synchronized surface audio cues (bounce / glass)
 * - Deterministic FIP Rules 3, 6-9, 12-14 legality validation
 *
 * Authenticity First, Spectacle Second:
 * - Uses official FIP Rule 3 physical ball radius (`0.0328 m` = half of `6.56 cm` nominal diameter),
 *   strictly separate from visual pixel readability radius and `NET_CLEARANCE_SAFETY_MARGIN`.
 * - Never produces an own-court floor bounce followed by a continuing rally.
 * - Guarantees net clearance (physical ball radius + safety margin) over the modeled net curve
 *   (`0.88 m` center -> `0.92 m` posts) for every continuing stroke and terminal winner.
 * - Never invents a specific fault surface (net/glass/fence/own-floor) when the native trace
 *   records only an unspecified error (`finish === 'error'`).
 * - Settles terminal winning shots cleanly onto the opponent's turf (first legal bounce -> grounded
 *   second-bounce settle) so the ball never vanishes mid-air.
 */

export type FlightPatternKind =
  | 'air_to_volley_or_overhead'
  | 'bounce_to_groundstroke'
  | 'floor_to_rear_glass_recovery'
  | 'terminal_winner_landing'
  | 'terminal_error_neutral';

export type ContactKnotKind =
  | 'strike'
  | 'net_cross'
  | 'floor_bounce'
  | 'second_bounce_settle'
  | 'rear_glass'
  | 'receiver_strike'
  | 'terminal_settle'
  | 'neutral_error_end';

export type SurfaceOriginKind = 'native-event' | 'presentation-derived' | 'neutral-unspecified-error';

export interface PresentationContactKnot {
  readonly u: number; // normalized flight progress [0..1]
  readonly kind: ContactKnotKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly courtHalf: 'hitter' | 'opponent' | 'net';
  readonly surface: 'air' | 'floor' | 'rear_glass' | 'net';
  readonly legal: boolean;
  readonly audioCue?: 'bounce' | 'glass';
}

export interface Point3D {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface SampledBallPoint extends Point3D {
  readonly squash: number;
  readonly opacity: number;
}

export interface PresentationFlightPlan {
  readonly pattern: FlightPatternKind;
  readonly hitterPair: RallyPair;
  readonly targetPair: RallyPair;
  readonly shot: RallyShot;
  readonly fromContact: Point3D;
  readonly toContact: Point3D;
  readonly isTerminal: boolean;
  readonly isErrorFinish: boolean;
  readonly meetsRearGlass: boolean;
  readonly terminalCauseOrigin: SurfaceOriginKind;
  readonly splitU: number;
  readonly knots: ReadonlyArray<PresentationContactKnot>;
  readonly sampleAt: (uRaw: number) => SampledBallPoint;
}

export interface BuildFlightPlanInput {
  readonly stroke: RallyStroke;
  readonly nextStroke?: RallyStroke;
  readonly fromContact: Point3D;
  readonly toContact: Point3D;
  readonly targetPair: RallyPair;
  readonly isErrorFinish: boolean;
  readonly splitU: number;
}

export interface FipSurfaceEvent {
  readonly surface: 'floor' | 'glass' | 'fence' | 'net';
  readonly side: 'hitter' | 'opponent' | 'net';
  readonly inServiceBox?: boolean;
}

export interface FipSequenceVerdict {
  readonly legalForContinuation: boolean;
  readonly reason: string;
}

export interface FlightValidationResult {
  readonly valid: boolean;
  readonly violations: ReadonlyArray<string>;
  readonly netCrossY: number | null;
  readonly netRequiredPhysicalY: number | null;
  readonly firstFloorHalf: 'hitter' | 'opponent' | 'net' | null;
  readonly endY: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * FIP regulation net height curve across court width x in [-5, +5] m:
 * 0.88 m at center, rising smoothly to 0.92 m at the side posts.
 */
export function netTopHeightAtX(x: number): number {
  const frac = clamp(Math.abs(x) / COURT_WORLD.HALF_W, 0, 1);
  return (
    COURT_WORLD.NET_HEIGHT_CENTER +
    (COURT_WORLD.NET_HEIGHT_POST - COURT_WORLD.NET_HEIGHT_CENTER) * (frac * frac)
  );
}

/**
 * Physical minimum center-of-ball height at z = 0 to clear the net top including
 * official FIP physical ball radius (`0.0328 m`), optionally plus separate clearance margin.
 */
export function minimumNetClearanceY(x: number, extraMarginM = 0): number {
  return netTopHeightAtX(x) + COURT_WORLD.BALL_RADIUS + extraMarginM;
}

/**
 * Returns true if the RECEIVING stroke contacts the ball in the air before a floor bounce
 * (valid on rally strokes; NEVER allowed on return of serve per FIP Rule 6/7).
 */
export function isAirReceptionShot(shot: RallyShot): boolean {
  return shot === 'volley' || shot === 'smash' || shot === 'bandeja' || shot === 'vibora';
}

/**
 * Solves for parabolic arc lift `L` in `y(t) = lerp(y0, y1, t) + 4 * L * t * (1 - t)`
 * so that at the net crossing `tNet` the ball center clears `minY` with zero clipping.
 */
function solveArcLiftForNetClearance(
  y0: number,
  y1: number,
  tNet: number,
  minNetY: number,
  preferredLift: number,
): number {
  const safeT = clamp(tNet, 0.08, 0.92);
  const quadFactor = 4 * safeT * (1 - safeT);
  const linearAtNet = lerp(y0, y1, safeT);
  const neededLift = (minNetY - linearAtNet) / Math.max(0.15, quadFactor);
  return Math.max(preferredLift, neededLift);
}

function evalParabolicLeg(
  a: Point3D,
  b: Point3D,
  arcLift: number,
  tRaw: number,
): Point3D {
  const t = clamp(tRaw, 0, 1);
  const y = lerp(a.y, b.y, t) + 4 * arcLift * t * (1 - t);
  return {
    x: lerp(a.x, b.x, t),
    y: Math.max(COURT_WORLD.BALL_RADIUS, y),
    z: lerp(a.z, b.z, t),
  };
}

function preferredLiftForShot(shot: RallyShot, isAirToAir: boolean): number {
  if (shot === 'lob') return 3.25;
  if (shot === 'bandeja') return isAirToAir ? 1.55 : 1.75;
  if (shot === 'vibora') return isAirToAir ? 0.95 : 1.25;
  if (shot === 'glass_return') return isAirToAir ? 1.15 : 1.65;
  if (shot === 'serve') return 0.72;
  if (shot === 'smash') return isAirToAir ? 0.48 : 0.75;
  if (shot === 'volley') return isAirToAir ? 0.36 : 0.62;
  if (shot === 'chiquita') return isAirToAir ? 0.55 : 0.95;
  return isAirToAir ? 0.52 : 1.15;
}

function netMarginForShot(shot: RallyShot): number {
  const safety = COURT_WORLD.NET_CLEARANCE_SAFETY_MARGIN;
  if (shot === 'lob') return safety + 2.25;
  if (shot === 'bandeja') return safety + 0.75;
  if (shot === 'glass_return') return safety + 0.38;
  if (shot === 'serve') return safety + 0.16;
  if (shot === 'volley' || shot === 'smash') return safety + 0.14;
  return safety + 0.22;
}

/**
 * Builds a single shared, FIP-compliant `PresentationFlightPlan` for one native stroke.
 */
export function buildPresentationFlightPlan(input: BuildFlightPlanInput): PresentationFlightPlan {
  const { stroke, nextStroke, fromContact, toContact, targetPair, isErrorFinish, splitU } = input;
  const isTerminal = !nextStroke;
  const hitterSign = stroke.pair === 'player_pair' ? 1 : -1; // near = +z, far = -z
  const oppSign = -hitterSign;
  const isServe = stroke.shot === 'serve';

  const meetsRearGlass = Boolean(
    nextStroke && nextStroke.shot === 'glass_return' && nextStroke.pair === targetPair,
  );

  // ==================== CASE 5: TERMINAL UNSPECIFIED ERROR (TRUTHFUL NEUTRAL RESOLUTION) ====================
  // Native trace records only `finish: 'error'` without a specific fault surface.
  // Do NOT invent a net collision, back-glass collision, fence collision, own-floor bounce,
  // or misleading in-bounds opponent landing: launch a brief open-air arc staying strictly
  // clear of every surface and fade smoothly into neutral point resolution.
  if (isTerminal && isErrorFinish) {
    const startAbsZ = Math.abs(fromContact.z);
    // Keep strictly on hitter's half (>= 1.15 m short of net plane z = 0) and well clear of rear/side walls
    const endAbsZ = clamp(startAbsZ * 0.62, 1.25, Math.max(1.25, startAbsZ - 0.85));
    const endZ = hitterSign * endAbsZ;
    const endX = clamp(
      lerp(fromContact.x, toContact.x, 0.28),
      -COURT_WORLD.HALF_W + 0.75,
      COURT_WORLD.HALF_W - 0.75,
    );
    const endY = stroke.shot === 'lob' ? Math.max(fromContact.y + 0.95, 2.05) : Math.max(0.78, fromContact.y * 0.86);
    const arcLift = stroke.shot === 'lob' ? 0.55 : 0.22;
    const neutralEnd: Point3D = { x: endX, y: endY, z: endZ };

    const knots: PresentationContactKnot[] = [
      {
        u: 0,
        kind: 'strike',
        ...fromContact,
        courtHalf: 'hitter',
        surface: 'air',
        legal: true,
      },
      {
        u: 1.0,
        kind: 'neutral_error_end',
        ...neutralEnd,
        courtHalf: 'hitter',
        surface: 'air',
        legal: false,
      },
    ];

    return {
      pattern: 'terminal_error_neutral',
      hitterPair: stroke.pair,
      targetPair,
      shot: stroke.shot,
      fromContact,
      toContact: neutralEnd,
      isTerminal: true,
      isErrorFinish: true,
      meetsRearGlass: false,
      terminalCauseOrigin: 'neutral-unspecified-error',
      splitU: 1.0,
      knots,
      sampleAt: (uRaw: number): SampledBallPoint => {
        const u = clamp(uRaw, 0, 1);
        // Smooth ease-out open-air travel with neutral opacity fade over [0.58 .. 1.0]
        const travelT = 1 - (1 - u) * (1 - u) * 0.45;
        const p = evalParabolicLeg(fromContact, neutralEnd, arcLift, clamp(travelT * u, 0, 1));
        const opacity = u <= 0.58 ? 1 : clamp(1 - (u - 0.58) / 0.42, 0, 1);
        return {
          x: p.x,
          y: Math.max(0.55, p.y),
          z: p.z,
          squash: 1,
          opacity,
        };
      },
    };
  }

  // ==================== CASE 3: CONTINUING FLOOR -> REAR GLASS -> RECOVERY ====================
  if (meetsRearGlass && nextStroke) {
    const rearGlassZ = oppSign * (COURT_WORLD.HALF_L - 0.12);
    const rearGlassX = clamp(
      lerp(fromContact.x, toContact.x, 0.84),
      -COURT_WORLD.HALF_W + 0.48,
      COURT_WORLD.HALF_W - 0.48,
    );
    const rearGlassY = stroke.shot === 'lob' ? 1.52 : 1.18;
    const rearGlassPoint: Point3D = { x: rearGlassX, y: rearGlassY, z: rearGlassZ };

    // Legal opponent-court floor bounce strictly BEFORE rear glass (FIP Rule 9/12)
    const floorZ = oppSign * clamp(COURT_WORLD.HALF_L - 2.6, 6.0, 7.6);
    const longFrac = (floorZ - fromContact.z) / Math.max(0.1, rearGlassZ - fromContact.z);
    const floorX = clamp(
      lerp(fromContact.x, rearGlassX, clamp(longFrac, 0.55, 0.88)),
      -COURT_WORLD.HALF_W + 0.52,
      COURT_WORLD.HALF_W - 0.52,
    );
    const floorPoint: Point3D = { x: floorX, y: COURT_WORLD.BALL_RADIUS, z: floorZ };

    const bounceU = 0.50;
    const rearGlassU = 0.74;
    const tNet = Math.abs(fromContact.z) / Math.max(0.1, Math.abs(fromContact.z) + Math.abs(floorZ));
    const xNet = lerp(fromContact.x, floorX, tNet);
    const leg1Lift = solveArcLiftForNetClearance(
      fromContact.y,
      COURT_WORLD.BALL_RADIUS,
      tNet,
      minimumNetClearanceY(xNet, netMarginForShot(stroke.shot)),
      preferredLiftForShot(stroke.shot, false),
    );
    const netPoint = evalParabolicLeg(fromContact, floorPoint, leg1Lift, tNet);

    const knots: PresentationContactKnot[] = [
      {
        u: 0,
        kind: 'strike',
        ...fromContact,
        courtHalf: 'hitter',
        surface: 'air',
        legal: true,
      },
      {
        u: tNet * bounceU,
        kind: 'net_cross',
        ...netPoint,
        courtHalf: 'net',
        surface: 'air',
        legal: true,
      },
      {
        u: bounceU,
        kind: 'floor_bounce',
        ...floorPoint,
        courtHalf: 'opponent',
        surface: 'floor',
        legal: true,
        audioCue: 'bounce',
      },
      {
        u: rearGlassU,
        kind: 'rear_glass',
        ...rearGlassPoint,
        courtHalf: 'opponent',
        surface: 'rear_glass',
        legal: true,
        audioCue: 'glass',
      },
      {
        u: 1.0,
        kind: 'receiver_strike',
        ...toContact,
        courtHalf: 'opponent',
        surface: 'air',
        legal: true,
      },
    ];

    return {
      pattern: 'floor_to_rear_glass_recovery',
      hitterPair: stroke.pair,
      targetPair,
      shot: stroke.shot,
      fromContact,
      toContact,
      isTerminal: false,
      isErrorFinish: false,
      meetsRearGlass: true,
      terminalCauseOrigin: 'presentation-derived',
      splitU,
      knots,
      sampleAt: (uRaw: number): SampledBallPoint => {
        const u = clamp(uRaw, 0, 1);
        if (u <= bounceU) {
          const t = u / bounceU;
          const p = evalParabolicLeg(fromContact, floorPoint, leg1Lift, t);
          return { ...p, squash: t > 0.92 ? 0.78 : 1, opacity: 1 };
        }
        if (u <= rearGlassU) {
          const t = (u - bounceU) / (rearGlassU - bounceU);
          const p = evalParabolicLeg(floorPoint, rearGlassPoint, 0.38, t);
          return { ...p, squash: t < 0.1 || t > 0.92 ? 0.82 : 1, opacity: 1 };
        }
        const t = (u - rearGlassU) / (1 - rearGlassU);
        const p = evalParabolicLeg(rearGlassPoint, toContact, 0.18, t);
        return { ...p, squash: 1, opacity: 1 };
      },
    };
  }

  // ==================== CASE 1: CONTINUING AIR-TO-VOLLEY / OVERHEAD (NO FLOOR BOUNCE!) ====================
  if (nextStroke && !isServe && isAirReceptionShot(nextStroke.shot)) {
    const tNet =
      Math.abs(fromContact.z) / Math.max(0.1, Math.abs(fromContact.z) + Math.abs(toContact.z));
    const xNet = lerp(fromContact.x, toContact.x, tNet);
    const arcLift = solveArcLiftForNetClearance(
      fromContact.y,
      toContact.y,
      tNet,
      minimumNetClearanceY(xNet, netMarginForShot(stroke.shot)),
      preferredLiftForShot(stroke.shot, true),
    );
    const netPoint = evalParabolicLeg(fromContact, toContact, arcLift, tNet);

    const knots: PresentationContactKnot[] = [
      {
        u: 0,
        kind: 'strike',
        ...fromContact,
        courtHalf: 'hitter',
        surface: 'air',
        legal: true,
      },
      {
        u: tNet,
        kind: 'net_cross',
        ...netPoint,
        courtHalf: 'net',
        surface: 'air',
        legal: true,
      },
      {
        u: 1.0,
        kind: 'receiver_strike',
        ...toContact,
        courtHalf: 'opponent',
        surface: 'air',
        legal: true,
      },
    ];

    return {
      pattern: 'air_to_volley_or_overhead',
      hitterPair: stroke.pair,
      targetPair,
      shot: stroke.shot,
      fromContact,
      toContact,
      isTerminal: false,
      isErrorFinish: false,
      meetsRearGlass: false,
      terminalCauseOrigin: 'presentation-derived',
      splitU,
      knots,
      sampleAt: (uRaw: number): SampledBallPoint => {
        const p = evalParabolicLeg(fromContact, toContact, arcLift, uRaw);
        return { ...p, squash: 1, opacity: 1 };
      },
    };
  }

  // ==================== CASE 4: TERMINAL WINNER (LEGAL LANDING -> GROUNDED DEAD-BALL SETTLE) ====================
  // Avoids mid-air disappearance: clears net -> legal first floor bounce in opponent court ->
  // bounded post-bounce arc -> grounded second bounce (FIP Rule 13 dead ball) -> brief turf roll to rest!
  if (isTerminal) {
    let bounce1X: number;
    let bounce1Z: number;
    if (isServe) {
      // Serve ace: lands strictly inside the diagonal receiving service box (FIP Rule 6)
      const serverLeft = stroke.from.startsWith('left');
      const diagXSign = serverLeft ? 1 : -1;
      bounce1X = clamp(
        diagXSign * Math.max(1.35, Math.abs(toContact.x)),
        -COURT_WORLD.HALF_W + 0.65,
        COURT_WORLD.HALF_W - 0.65,
      );
      bounce1Z = oppSign * 5.25;
    } else {
      bounce1X = clamp(toContact.x, -COURT_WORLD.HALF_W + 0.65, COURT_WORLD.HALF_W - 0.65);
      bounce1Z = oppSign * clamp(Math.abs(toContact.z), 2.35, 7.65);
    }

    const floor1Point: Point3D = { x: bounce1X, y: COURT_WORLD.BALL_RADIUS, z: bounce1Z };
    const bounce1U = 0.52;
    const bounce2U = 0.86;
    const tNet =
      Math.abs(fromContact.z) / Math.max(0.1, Math.abs(fromContact.z) + Math.abs(bounce1Z));
    const xNet = lerp(fromContact.x, bounce1X, tNet);
    const leg1Lift = solveArcLiftForNetClearance(
      fromContact.y,
      COURT_WORLD.BALL_RADIUS,
      tNet,
      minimumNetClearanceY(xNet, netMarginForShot(stroke.shot)),
      preferredLiftForShot(stroke.shot, false),
    );
    const netPoint = evalParabolicLeg(fromContact, floor1Point, leg1Lift, tNet);

    // Bounded in-court second bounce strictly inside opponent floor bounds (no invented wall/fence contact)
    const dirX = bounce1X - fromContact.x;
    const bounce2Z = oppSign * clamp(Math.abs(bounce1Z) + (stroke.shot === 'smash' ? 1.55 : 1.25), 3.4, COURT_WORLD.HALF_L - 0.72);
    const bounce2X = clamp(bounce1X + dirX * 0.09, -COURT_WORLD.HALF_W + 0.52, COURT_WORLD.HALF_W - 0.52);
    const floor2Point: Point3D = { x: bounce2X, y: COURT_WORLD.BALL_RADIUS, z: bounce2Z };
    const leg2Lift = stroke.shot === 'smash' ? 0.92 : stroke.shot === 'lob' ? 0.72 : 0.44;

    // Gentle grounded turf roll after second bounce -> stays visibly resting on turf into holding!
    const restZ = oppSign * clamp(Math.abs(bounce2Z) + 0.34, 3.6, COURT_WORLD.HALF_L - 0.42);
    const restX = clamp(bounce2X + dirX * 0.03, -COURT_WORLD.HALF_W + 0.45, COURT_WORLD.HALF_W - 0.45);
    const restPoint: Point3D = { x: restX, y: COURT_WORLD.BALL_RADIUS, z: restZ };

    const knots: PresentationContactKnot[] = [
      {
        u: 0,
        kind: 'strike',
        ...fromContact,
        courtHalf: 'hitter',
        surface: 'air',
        legal: true,
      },
      {
        u: tNet * bounce1U,
        kind: 'net_cross',
        ...netPoint,
        courtHalf: 'net',
        surface: 'air',
        legal: true,
      },
      {
        u: bounce1U,
        kind: 'floor_bounce',
        ...floor1Point,
        courtHalf: 'opponent',
        surface: 'floor',
        legal: true,
        audioCue: 'bounce',
      },
      {
        u: bounce2U,
        kind: 'second_bounce_settle',
        ...floor2Point,
        courtHalf: 'opponent',
        surface: 'floor',
        legal: true,
        audioCue: 'bounce',
      },
      {
        u: 1.0,
        kind: 'terminal_settle',
        ...restPoint,
        courtHalf: 'opponent',
        surface: 'floor',
        legal: true,
      },
    ];

    return {
      pattern: 'terminal_winner_landing',
      hitterPair: stroke.pair,
      targetPair,
      shot: stroke.shot,
      fromContact,
      toContact: restPoint,
      isTerminal: true,
      isErrorFinish: false,
      meetsRearGlass: false,
      terminalCauseOrigin: 'presentation-derived',
      splitU: 1.0,
      knots,
      sampleAt: (uRaw: number): SampledBallPoint => {
        const u = clamp(uRaw, 0, 1);
        if (u <= bounce1U) {
          const t = u / bounce1U;
          const p = evalParabolicLeg(fromContact, floor1Point, leg1Lift, t);
          return { ...p, squash: t > 0.92 ? 0.76 : 1, opacity: 1 };
        }
        if (u <= bounce2U) {
          const t = (u - bounce1U) / (bounce2U - bounce1U);
          const p = evalParabolicLeg(floor1Point, floor2Point, leg2Lift, t);
          return { ...p, squash: t < 0.12 || t > 0.92 ? 0.82 : 1, opacity: 1 };
        }
        // Decelerating grounded roll on opponent turf (y === BALL_RADIUS)
        const t = (u - bounce2U) / (1 - bounce2U);
        const rollT = 1 - (1 - t) * (1 - t);
        return {
          x: lerp(floor2Point.x, restPoint.x, rollT),
          y: COURT_WORLD.BALL_RADIUS,
          z: lerp(floor2Point.z, restPoint.z, rollT),
          squash: t < 0.2 ? 0.88 : 1,
          opacity: 1,
        };
      },
    };
  }

  // ==================== CASE 2: CONTINUING LEGAL OPPONENT-FLOOR BOUNCE -> GROUNDSTROKE ====================
  let bounceZ: number;
  let bounceX: number;
  const toAbsZ = Math.abs(toContact.z);

  if (isServe) {
    const serverLeft = stroke.from.startsWith('left');
    const diagSign = serverLeft ? 1 : -1;
    bounceZ = oppSign * clamp(toAbsZ * 0.72, 4.2, COURT_WORLD.SERVICE_LINE_Z - 0.5);
    const alpha = (bounceZ - fromContact.z) / Math.max(0.1, toContact.z - fromContact.z);
    const rawX = lerp(fromContact.x, toContact.x, clamp(alpha, 0.65, 0.92));
    bounceX =
      diagSign > 0
        ? clamp(Math.max(0.55, rawX), 0.55, COURT_WORLD.HALF_W - 0.55)
        : clamp(Math.min(-0.55, rawX), -COURT_WORLD.HALF_W + 0.55, -0.55);
  } else {
    const bounceAbsZ =
      toAbsZ > 4.2
        ? clamp(toAbsZ - 2.15, 2.2, 6.45)
        : clamp(toAbsZ * 0.62, 1.05, Math.max(1.05, toAbsZ - 0.65));
    bounceZ = oppSign * bounceAbsZ;
    const alpha = (bounceZ - fromContact.z) / Math.max(0.1, toContact.z - fromContact.z);
    bounceX = clamp(
      lerp(fromContact.x, toContact.x, clamp(alpha, 0.55, 0.92)),
      -COURT_WORLD.HALF_W + 0.48,
      COURT_WORLD.HALF_W - 0.48,
    );
  }

  const floorPoint: Point3D = { x: bounceX, y: COURT_WORLD.BALL_RADIUS, z: bounceZ };
  const leg1Dist = Math.hypot(bounceX - fromContact.x, bounceZ - fromContact.z);
  const leg2Dist = Math.hypot(toContact.x - bounceX, toContact.z - bounceZ);
  const bounceU = clamp(leg1Dist / Math.max(0.1, leg1Dist + leg2Dist * 1.45), 0.58, 0.78);

  const tNet =
    Math.abs(fromContact.z) / Math.max(0.1, Math.abs(fromContact.z) + Math.abs(bounceZ));
  const xNet = lerp(fromContact.x, bounceX, tNet);
  const leg1Lift = solveArcLiftForNetClearance(
    fromContact.y,
    COURT_WORLD.BALL_RADIUS,
    tNet,
    minimumNetClearanceY(xNet, netMarginForShot(stroke.shot)),
    preferredLiftForShot(stroke.shot, false),
  );
  const netPoint = evalParabolicLeg(fromContact, floorPoint, leg1Lift, tNet);

  const knots: PresentationContactKnot[] = [
    {
      u: 0,
      kind: 'strike',
      ...fromContact,
      courtHalf: 'hitter',
      surface: 'air',
      legal: true,
    },
    {
      u: tNet * bounceU,
      kind: 'net_cross',
      ...netPoint,
      courtHalf: 'net',
      surface: 'air',
      legal: true,
    },
    {
      u: bounceU,
      kind: 'floor_bounce',
      ...floorPoint,
      courtHalf: 'opponent',
      surface: 'floor',
      legal: true,
      audioCue: 'bounce',
    },
    {
      u: 1.0,
      kind: 'receiver_strike',
      ...toContact,
      courtHalf: 'opponent',
      surface: 'air',
      legal: true,
    },
  ];

  return {
    pattern: 'bounce_to_groundstroke',
    hitterPair: stroke.pair,
    targetPair,
    shot: stroke.shot,
    fromContact,
    toContact,
    isTerminal: false,
    isErrorFinish: false,
    meetsRearGlass: false,
    terminalCauseOrigin: 'presentation-derived',
    splitU,
    knots,
    sampleAt: (uRaw: number): SampledBallPoint => {
      const u = clamp(uRaw, 0, 1);
      if (u <= bounceU) {
        const t = u / bounceU;
        const p = evalParabolicLeg(fromContact, floorPoint, leg1Lift, t);
        return { ...p, squash: t > 0.93 ? 0.76 : 1, opacity: 1 };
      }
      const t = (u - bounceU) / (1 - bounceU);
      const riseCurve = Math.sin(t * Math.PI * 0.65) / Math.sin(Math.PI * 0.65);
      const y = lerp(COURT_WORLD.BALL_RADIUS, toContact.y, riseCurve);
      return {
        x: lerp(bounceX, toContact.x, t),
        y: Math.max(COURT_WORLD.BALL_RADIUS, y),
        z: lerp(bounceZ, toContact.z, t),
        squash: t < 0.12 ? 0.8 : 1,
        opacity: 1,
      };
    },
  };
}

/**
 * Pure FIP Rules 6-9 / 12-14 surface-contact sequence legality evaluator.
 */
export function evaluateFipSurfaceSequence(
  events: ReadonlyArray<FipSurfaceEvent>,
  options: { readonly isServe: boolean; readonly receiverVolleyed?: boolean },
): FipSequenceVerdict {
  let oppFloorCount = 0;

  if (options.isServe && options.receiverVolleyed) {
    return { legalForContinuation: false, reason: 'FIP Rule 7: return of serve cannot be volleyed before first floor bounce' };
  }

  for (const ev of events) {
    if (ev.surface === 'net') {
      return { legalForContinuation: false, reason: 'Ball struck net without clearing' };
    }
    if (ev.side === 'hitter') {
      if (ev.surface === 'floor') {
        return { legalForContinuation: false, reason: 'FIP Rule 13: ball bounced on hitter own floor after strike' };
      }
      if (ev.surface === 'fence') {
        return { legalForContinuation: false, reason: 'FIP Rule 13: ball struck hitter own wire mesh/fence' };
      }
      if (ev.surface === 'glass') {
        if (options.isServe) {
          return { legalForContinuation: false, reason: 'FIP Rule 6: serve cannot strike own glass before crossing net' };
        }
        continue;
      }
    }
    if (ev.side === 'opponent') {
      if (ev.surface === 'floor') {
        if (options.isServe && oppFloorCount === 0 && ev.inServiceBox === false) {
          return { legalForContinuation: false, reason: 'FIP Rule 6: serve first bounce landed outside diagonal service box' };
        }
        oppFloorCount++;
        if (oppFloorCount >= 2) {
          return { legalForContinuation: false, reason: 'FIP Rule 13: second bounce on opponent floor ends point' };
        }
        continue;
      }
      if (ev.surface === 'glass') {
        if (oppFloorCount === 0) {
          return { legalForContinuation: false, reason: 'FIP Rule 13: ball struck opponent glass directly before floor bounce' };
        }
        continue;
      }
      if (ev.surface === 'fence') {
        if (oppFloorCount === 0) {
          return { legalForContinuation: false, reason: 'FIP Rule 13: ball struck opponent fence directly before floor bounce' };
        }
        if (options.isServe) {
          return { legalForContinuation: false, reason: 'FIP Rule 6: serve bouncing into opponent wire mesh/fence is a fault' };
        }
        continue;
      }
    }
  }

  if (options.isServe && oppFloorCount === 0) {
    return { legalForContinuation: false, reason: 'FIP Rule 6: serve must bounce once inside opponent diagonal service box' };
  }

  return { legalForContinuation: true, reason: 'Legal FIP contact sequence' };
}

/**
 * Samples and validates a constructed `PresentationFlightPlan` against FIP physical net clearance
 * (`netTop + 0.0328 m` ball radius), landing legality, neutral unspecified-error honesty, and
 * grounded winner resolution (no mid-air disappearance).
 */
export function validateFlightPlan(plan: PresentationFlightPlan, samples = 96): FlightValidationResult {
  const violations: string[] = [];
  const hitterSign = plan.hitterPair === 'player_pair' ? 1 : -1;
  const oppSign = -hitterSign;
  let netCrossY: number | null = null;
  let netRequiredPhysicalY: number | null = null;
  let firstFloorHalf: 'hitter' | 'opponent' | 'net' | null = null;

  let prev = plan.sampleAt(0);
  for (let i = 1; i <= samples; i++) {
    const u = i / samples;
    const curr = plan.sampleAt(u);

    if (netCrossY === null && ((prev.z >= 0 && curr.z < 0) || (prev.z <= 0 && curr.z > 0))) {
      const frac = Math.abs(prev.z) / Math.max(1e-6, Math.abs(prev.z - curr.z));
      const nx = lerp(prev.x, curr.x, frac);
      const ny = lerp(prev.y, curr.y, frac);
      netCrossY = ny;
      netRequiredPhysicalY = netTopHeightAtX(nx) + COURT_WORLD.BALL_RADIUS;
      if (!plan.isErrorFinish && ny < netRequiredPhysicalY - 0.002) {
        violations.push(`net_clearance_failed: y=${ny.toFixed(3)}m < req=${netRequiredPhysicalY.toFixed(3)}m`);
      }
    }

    if (firstFloorHalf === null && curr.y <= COURT_WORLD.BALL_RADIUS + 0.025) {
      firstFloorHalf =
        curr.z * hitterSign > 0.01 ? 'hitter' : curr.z * oppSign > 0.01 ? 'opponent' : 'net';
    }
    prev = curr;
  }

  const endSample = plan.sampleAt(1.0);
  const floorKnots = plan.knots.filter((k) => k.kind === 'floor_bounce');
  const glassKnots = plan.knots.filter((k) => k.kind === 'rear_glass');

  for (const fk of floorKnots) {
    if (fk.courtHalf === 'hitter') {
      violations.push(`own_floor_bounce_knot: z=${fk.z.toFixed(3)}m`);
    }
  }
  if (!plan.isErrorFinish && firstFloorHalf === 'hitter') {
    violations.push('own_floor_bounce_sampled');
  }
  if (!plan.isTerminal && plan.shot === 'serve' && floorKnots.length === 0) {
    violations.push('serve_missing_floor_bounce');
  }
  if (plan.meetsRearGlass) {
    const fk = floorKnots[0];
    const gk = glassKnots[0];
    if (!fk || !gk || fk.u >= gk.u) {
      violations.push('rear_glass_missing_prior_floor');
    }
  }
  if (plan.isTerminal && !plan.isErrorFinish) {
    if (floorKnots.length === 0) {
      violations.push('terminal_winner_missing_legal_landing');
    }
    if (endSample.y > COURT_WORLD.BALL_RADIUS + 0.015) {
      violations.push(`terminal_winner_disappears_mid_air: endY=${endSample.y.toFixed(3)}m`);
    }
    if (endSample.z * oppSign <= 0) {
      violations.push(`terminal_winner_wrong_half_settle: endZ=${endSample.z.toFixed(3)}m`);
    }
  }
  if (plan.isTerminal && plan.isErrorFinish) {
    if (plan.pattern !== 'terminal_error_neutral') {
      violations.push(`terminal_error_not_neutral: pattern=${plan.pattern}`);
    }
    if (plan.knots.some((k) => k.surface !== 'air')) {
      violations.push('terminal_error_invented_surface_contact');
    }
    if (firstFloorHalf !== null) {
      violations.push(`terminal_error_touched_floor: half=${firstFloorHalf}`);
    }
    if (netCrossY !== null) {
      violations.push('terminal_error_crossed_net_without_fault_record');
    }
    if (Math.abs(endSample.z) >= COURT_WORLD.HALF_L - 0.5) {
      violations.push('terminal_error_touched_rear_glass');
    }
  }

  return {
    valid: violations.length === 0,
    violations,
    netCrossY,
    netRequiredPhysicalY,
    firstFloorHalf,
    endY: endSample.y,
  };
}
