import type { RallyPair, RallyShot, RallyStroke } from '../../core/match/rallyTrace';
import { COURT_WORLD } from './courtProjection';

/**
 * Shared ordered presentation contact model for Padel: Road to Glory.
 *
 * Single source of truth driving:
 * - Ball 3D trajectory (`sampleAt(u)`)
 * - Motion trails
 * - Turf bounce ripples & rear-glass impact highlights
 * - Synchronized surface audio cues (bounce / glass / net)
 * - Deterministic FIP Rules 6-9 / 12-14 legality validation
 *
 * Authenticity First, Spectacle Second:
 * - Never produces an own-court floor bounce followed by a continuing rally.
 * - Guarantees net clearance (including ball radius `0.065m`) over the modeled net curve
 *   (`0.88m` center -> `0.92m` posts) for every continuing stroke and terminal winner.
 * - Keeps native outcomes, scores, and shot sequences strictly read-only.
 * - Discloses underspecified terminal error surfaces honestly (`illustrative-error-unspecified`).
 */

export type FlightPatternKind =
  | 'air_to_volley_or_overhead'
  | 'bounce_to_groundstroke'
  | 'floor_to_rear_glass_recovery'
  | 'terminal_winner_landing'
  | 'terminal_error_net'
  | 'terminal_error_direct_glass';

export type ContactKnotKind =
  | 'strike'
  | 'net_cross'
  | 'floor_bounce'
  | 'rear_glass'
  | 'net_fault'
  | 'out_glass_fault'
  | 'receiver_strike'
  | 'terminal_settle';

export type SurfaceOriginKind = 'native-event' | 'presentation-derived' | 'illustrative-error-unspecified';

export interface PresentationContactKnot {
  readonly u: number; // normalized flight progress [0..1]
  readonly kind: ContactKnotKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly courtHalf: 'hitter' | 'opponent' | 'net';
  readonly surface: 'air' | 'floor' | 'rear_glass' | 'net';
  readonly legal: boolean;
  readonly audioCue?: 'bounce' | 'glass' | 'net';
}

export interface Point3D {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface SampledBallPoint extends Point3D {
  readonly squash: number;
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
  readonly netRequiredY: number | null;
  readonly firstFloorHalf: 'hitter' | 'opponent' | 'net' | null;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * FIP regulation net height curve across court width x in [-5, +5]m:
 * 0.88m at center, rising smoothly to 0.92m at the side posts.
 */
export function netTopHeightAtX(x: number): number {
  const frac = clamp(Math.abs(x) / COURT_WORLD.HALF_W, 0, 1);
  return (
    COURT_WORLD.NET_HEIGHT_CENTER +
    (COURT_WORLD.NET_HEIGHT_POST - COURT_WORLD.NET_HEIGHT_CENTER) * (frac * frac)
  );
}

/**
 * Minimum center-of-ball height at z=0 to clear the net cleanly including ball radius (0.065m).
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
  if (shot === 'lob') return 2.25;
  if (shot === 'bandeja') return 0.75;
  if (shot === 'glass_return') return 0.38;
  if (shot === 'serve') return 0.16;
  if (shot === 'volley' || shot === 'smash') return 0.14;
  return 0.22;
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

  // ==================== CASE 5: TERMINAL ERROR (TRUTHFUL NEUTRAL ENDING) ====================
  if (isTerminal && isErrorFinish) {
    // Native record provides finish='error' without a recorded fault surface.
    // Never show an illegal in-bounds landing followed by disappearance:
    // - Lobs sail on the fly directly onto opponent's back glass (no prior floor bounce -> FIP Rule 13 out).
    // - Other shots strike the net mesh below the top tape and drop dead at the net base.
    if (stroke.shot === 'lob') {
      const glassZ = oppSign * (COURT_WORLD.HALF_L - 0.12);
      const glassX = clamp(toContact.x, -COURT_WORLD.HALF_W + 0.55, COURT_WORLD.HALF_W - 0.55);
      const glassHit: Point3D = { x: glassX, y: 1.55, z: glassZ };
      const glassU = 0.78;
      const tNet = Math.abs(fromContact.z) / Math.max(0.1, Math.abs(fromContact.z) + Math.abs(glassZ));
      const xNet = lerp(fromContact.x, glassX, tNet);
      const lift = solveArcLiftForNetClearance(
        fromContact.y,
        glassHit.y,
        tNet,
        minimumNetClearanceY(xNet, 1.85),
        2.95,
      );
      const netPoint = evalParabolicLeg(fromContact, glassHit, lift, tNet);
      const dropEnd: Point3D = {
        x: glassX,
        y: COURT_WORLD.BALL_RADIUS,
        z: glassZ - oppSign * 0.65,
      };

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
          u: tNet * glassU,
          kind: 'net_cross',
          ...netPoint,
          courtHalf: 'net',
          surface: 'air',
          legal: true,
        },
        {
          u: glassU,
          kind: 'out_glass_fault',
          ...glassHit,
          courtHalf: 'opponent',
          surface: 'rear_glass',
          legal: false,
          audioCue: 'glass',
        },
        {
          u: 1.0,
          kind: 'terminal_settle',
          ...dropEnd,
          courtHalf: 'opponent',
          surface: 'floor',
          legal: false,
        },
      ];

      return {
        pattern: 'terminal_error_direct_glass',
        hitterPair: stroke.pair,
        targetPair,
        shot: stroke.shot,
        fromContact,
        toContact: dropEnd,
        isTerminal: true,
        isErrorFinish: true,
        meetsRearGlass: false,
        terminalCauseOrigin: 'illustrative-error-unspecified',
        splitU: 1.0,
        knots,
        sampleAt: (uRaw: number): SampledBallPoint => {
          const u = clamp(uRaw, 0, 1);
          if (u <= glassU) {
            const t = u / glassU;
            const p = evalParabolicLeg(fromContact, glassHit, lift, t);
            return { ...p, squash: t > 0.93 ? 0.8 : 1 };
          }
          const t = (u - glassU) / (1 - glassU);
          return {
            x: lerp(glassHit.x, dropEnd.x, t),
            y: Math.max(COURT_WORLD.BALL_RADIUS, lerp(glassHit.y, COURT_WORLD.BALL_RADIUS, t * t)),
            z: lerp(glassHit.z, dropEnd.z, t),
            squash: t < 0.14 ? 0.82 : 1,
          };
        },
      };
    }

    // Net-mesh error: hits net tape/mesh cleanly below net top and drops straight to net base (never crosses!)
    const netHitU = 0.62;
    const netX = clamp(lerp(fromContact.x, toContact.x, 0.5), -COURT_WORLD.HALF_W + 0.55, COURT_WORLD.HALF_W - 0.55);
    const netHitY = Math.min(netTopHeightAtX(netX) - 0.24, Math.max(0.45, fromContact.y * 0.55));
    const netHit: Point3D = { x: netX, y: netHitY, z: hitterSign * 0.08 };
    const settlePoint: Point3D = { x: netX, y: COURT_WORLD.BALL_RADIUS, z: hitterSign * 0.42 };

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
        u: netHitU,
        kind: 'net_fault',
        ...netHit,
        courtHalf: 'net',
        surface: 'net',
        legal: false,
        audioCue: 'net',
      },
      {
        u: 1.0,
        kind: 'terminal_settle',
        ...settlePoint,
        courtHalf: 'hitter',
        surface: 'floor',
        legal: false,
      },
    ];

    return {
      pattern: 'terminal_error_net',
      hitterPair: stroke.pair,
      targetPair,
      shot: stroke.shot,
      fromContact,
      toContact: settlePoint,
      isTerminal: true,
      isErrorFinish: true,
      meetsRearGlass: false,
      terminalCauseOrigin: 'illustrative-error-unspecified',
      splitU: 1.0,
      knots,
      sampleAt: (uRaw: number): SampledBallPoint => {
        const u = clamp(uRaw, 0, 1);
        if (u <= netHitU) {
          const t = u / netHitU;
          const p = evalParabolicLeg(fromContact, netHit, 0.14, t);
          return { ...p, squash: t > 0.92 ? 0.78 : 1 };
        }
        const t = (u - netHitU) / (1 - netHitU);
        return {
          x: lerp(netHit.x, settlePoint.x, t),
          y: Math.max(COURT_WORLD.BALL_RADIUS, lerp(netHit.y, COURT_WORLD.BALL_RADIUS, t * t)),
          z: lerp(netHit.z, settlePoint.z, t),
          squash: t < 0.15 ? 0.8 : 1,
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
          return { ...p, squash: t > 0.92 ? 0.78 : 1 };
        }
        if (u <= rearGlassU) {
          const t = (u - bounceU) / (rearGlassU - bounceU);
          const p = evalParabolicLeg(floorPoint, rearGlassPoint, 0.38, t);
          return { ...p, squash: t < 0.1 || t > 0.92 ? 0.82 : 1 };
        }
        const t = (u - rearGlassU) / (1 - rearGlassU);
        const p = evalParabolicLeg(rearGlassPoint, toContact, 0.18, t);
        return { ...p, squash: 1 };
      },
    };
  }

  // ==================== CASE 1: CONTINUING AIR-TO-VOLLEY / OVERHEAD (NO FLOOR BOUNCE!) ====================
  // Legal ONLY on non-serve shots when the receiving stroke is a volley or overhead (FIP Rules 6-7, 12).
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
        return { ...p, squash: 1 };
      },
    };
  }

  // ==================== CASE 4: TERMINAL WINNER (GUARANTEED NET CLEARANCE + LEGAL OPPONENT LANDING) ====================
  if (isTerminal) {
    let bounceX: number;
    let bounceZ: number;
    if (isServe) {
      // Serve ace: lands strictly inside the diagonal receiving service box (FIP Rule 6)
      const serverLeft = stroke.from.startsWith('left');
      const diagXSign = serverLeft ? 1 : -1;
      bounceX = clamp(
        diagXSign * Math.max(1.35, Math.abs(toContact.x)),
        -COURT_WORLD.HALF_W + 0.55,
        COURT_WORLD.HALF_W - 0.55,
      );
      bounceZ = oppSign * 5.35;
    } else {
      bounceX = clamp(toContact.x, -COURT_WORLD.HALF_W + 0.55, COURT_WORLD.HALF_W - 0.55);
      const rawZAbs = Math.abs(toContact.z);
      bounceZ = oppSign * clamp(rawZAbs, 2.35, 8.35);
    }

    const floorPoint: Point3D = { x: bounceX, y: COURT_WORLD.BALL_RADIUS, z: bounceZ };
    const bounceU = 0.62;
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

    // Post-bounce carry strictly inside court enclosure (shows clear legal bounce + unreturned carry)
    const carryZ = oppSign * clamp(Math.abs(bounceZ) + (stroke.shot === 'smash' ? 1.85 : 1.35), 3.6, COURT_WORLD.HALF_L - 0.28);
    const carryX = clamp(bounceX + (bounceX - fromContact.x) * 0.12, -COURT_WORLD.HALF_W + 0.35, COURT_WORLD.HALF_W - 0.35);
    const carryPeakY = stroke.shot === 'smash' ? 1.55 : stroke.shot === 'lob' ? 1.15 : 0.72;
    const settlePoint: Point3D = {
      x: carryX,
      y: stroke.shot === 'smash' ? 1.35 : 0.38,
      z: carryZ,
    };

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
        kind: 'terminal_settle',
        ...settlePoint,
        courtHalf: 'opponent',
        surface: 'air',
        legal: true,
      },
    ];

    return {
      pattern: 'terminal_winner_landing',
      hitterPair: stroke.pair,
      targetPair,
      shot: stroke.shot,
      fromContact,
      toContact: settlePoint,
      isTerminal: true,
      isErrorFinish: false,
      meetsRearGlass: false,
      terminalCauseOrigin: 'presentation-derived',
      splitU: 1.0,
      knots,
      sampleAt: (uRaw: number): SampledBallPoint => {
        const u = clamp(uRaw, 0, 1);
        if (u <= bounceU) {
          const t = u / bounceU;
          const p = evalParabolicLeg(fromContact, floorPoint, leg1Lift, t);
          return { ...p, squash: t > 0.92 ? 0.76 : 1 };
        }
        const t = (u - bounceU) / (1 - bounceU);
        const p = evalParabolicLeg(floorPoint, settlePoint, carryPeakY * 0.45, t);
        return { ...p, squash: t < 0.14 ? 0.8 : 1 };
      },
    };
  }

  // ==================== CASE 2: CONTINUING LEGAL OPPONENT-FLOOR BOUNCE -> GROUNDSTROKE ====================
  // Covers:
  // - Serve -> Return (FIP Rule 6: diagonal receiving service box, strictly |z| <= 6.95m, opposite X half!)
  // - Rally groundstroke / lob / volley / smash -> Backcourt return / lob / chiquita
  let bounceZ: number;
  let bounceX: number;
  const toAbsZ = Math.abs(toContact.z);

  if (isServe) {
    // Strictly inside diagonal receiving box: |z| in [3.8, 6.45] (< 6.95m service line), opposite lateral side from server
    const serverLeft = stroke.from.startsWith('left');
    const diagSign = serverLeft ? 1 : -1;
    bounceZ = oppSign * clamp(toAbsZ * 0.72, 4.2, COURT_WORLD.SERVICE_LINE_Z - 0.5);
    const alpha = (bounceZ - fromContact.z) / Math.max(0.1, toContact.z - fromContact.z);
    const rawX = lerp(fromContact.x, toContact.x, clamp(alpha, 0.65, 0.92));
    // Guarantee strictly on diagonal receiving half (away from center line and side fence)
    bounceX =
      diagSign > 0
        ? clamp(Math.max(0.55, rawX), 0.55, COURT_WORLD.HALF_W - 0.55)
        : clamp(Math.min(-0.55, rawX), -COURT_WORLD.HALF_W + 0.55, -0.55);
  } else {
    // Strictly on opponent's half (oppSign) and in front of receiver's contact point!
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
  // Natural post-bounce slowdown: give post-bounce rise at least 22% of normalized flight time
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
        return { ...p, squash: t > 0.93 ? 0.76 : 1 };
      }
      const t = (u - bounceU) / (1 - bounceU);
      const riseCurve = Math.sin(t * Math.PI * 0.65) / Math.sin(Math.PI * 0.65);
      const y = lerp(COURT_WORLD.BALL_RADIUS, toContact.y, riseCurve);
      return {
        x: lerp(bounceX, toContact.x, t),
        y: Math.max(COURT_WORLD.BALL_RADIUS, y),
        z: lerp(bounceZ, toContact.z, t),
        squash: t < 0.12 ? 0.8 : 1,
      };
    },
  };
}

/**
 * Pure FIP Rules 6-9 / 12-14 surface-contact sequence legality evaluator.
 * Used for explicit legal/illegal regression fixtures (including serve-to-fence exception,
 * own-glass-first rally validity, return-of-serve bounce requirement, and own-floor fault).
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
        // Own glass before crossing net is legal in rally play (FIP Rule 12) provided valid opponent landing follows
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
 * Samples and validates a constructed `PresentationFlightPlan` against physical net clearance
 * (including ball radius) and FIP landing legality.
 */
export function validateFlightPlan(plan: PresentationFlightPlan, samples = 96): FlightValidationResult {
  const violations: string[] = [];
  const hitterSign = plan.hitterPair === 'player_pair' ? 1 : -1;
  const oppSign = -hitterSign;
  let netCrossY: number | null = null;
  let netRequiredY: number | null = null;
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
      netRequiredY = netTopHeightAtX(nx) + COURT_WORLD.BALL_RADIUS;
      if (!plan.isErrorFinish && ny < netRequiredY - 0.002) {
        violations.push(`net_clearance_failed: y=${ny.toFixed(3)}m < req=${netRequiredY.toFixed(3)}m`);
      }
    }

    if (firstFloorHalf === null && curr.y <= COURT_WORLD.BALL_RADIUS + 0.025) {
      firstFloorHalf =
        curr.z * hitterSign > 0.01 ? 'hitter' : curr.z * oppSign > 0.01 ? 'opponent' : 'net';
    }
    prev = curr;
  }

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
  if (plan.isTerminal && !plan.isErrorFinish && floorKnots.length === 0) {
    violations.push('terminal_winner_missing_legal_landing');
  }
  if (plan.isTerminal && plan.isErrorFinish && floorKnots.some((k) => k.courtHalf === 'opponent')) {
    violations.push('terminal_error_shows_legal_opponent_bounce');
  }

  return {
    valid: violations.length === 0,
    violations,
    netCrossY,
    netRequiredY,
    firstFloorHalf,
  };
}
