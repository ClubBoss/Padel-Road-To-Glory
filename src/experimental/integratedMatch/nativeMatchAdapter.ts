import type { MatchScoreState } from '../../core/match/contracts';
import type { NetStep } from '../../core/match/netRally';
import { initialPracticeScore, type PracticeMatch } from '../../core/match/practiceMatch';
import {
  oppositePair,
  type RallyPair,
  type RallyShot,
  type RallyStroke,
  type RallyZone,
} from '../../core/match/rallyTrace';
import {
  DEFAULT_HERO_EQUIPMENT,
  DEFAULT_PARTNER_EQUIPMENT,
  DEFAULT_RIVAL_EQUIPMENT,
  resolveNativeActorIdentity,
  type AthleteActionKind,
  type AthleteIdentityId,
  type EquipmentLoadout,
  type FloorBounceMarker,
  type IntegratedMatchFrame,
  type PoseCoverageStatus,
  type PresentationActorState,
  type ServeSubPhase,
} from './contract';
import { COURT_WORLD, NATIVE_COURT_SPEC, type CourtFramingMode } from './courtProjection';

/**
 * Immutable SHA-256 digests of the verbatim owner-supplied PR77 reference JSON fixtures.
 */
export const EXPECTED_PR77_FIXTURE_SHA256 = {
  point2: 'af3b4958e8e4e2f02c613c7980c53334fab50dcb8ad57a06fe6c0d7b0e9e7e89',
  observedSamples: 'd6736f51778f27ec55a3326f9b4f2373cf1d8ef888d386481c1e790d2b8a335c',
  contactProbes: '599a3039260df4d5171e963ee852fb63effbcbb93c0fa93252104d4234510b96',
} as const;

export interface Pr77Stroke {
  readonly pair: RallyPair;
  readonly shot: string;
  readonly from: RallyZone;
  readonly to: RallyZone;
}

export interface Pr77Point2Fixture {
  readonly eventIndex: number;
  readonly pointNumber: number;
  readonly rallyLength: number;
  readonly rally: {
    readonly strokes: ReadonlyArray<Pr77Stroke>;
    readonly finish: string;
  };
  readonly winningPair: RallyPair;
  readonly shotType: string;
  readonly scoreAfter: MatchScoreState;
}

export interface Pr77ObservedSample {
  readonly point: number;
  readonly step: number;
  readonly phase: number;
  readonly shot: string;
  readonly hitter: string;
  readonly ball: readonly [number, number];
  readonly actorFeet: Readonly<Record<string, readonly [number, number]>>;
}

export interface Pr77ObservedSamplesFixture {
  readonly source: string;
  readonly units: string;
  readonly samples: ReadonlyArray<Pr77ObservedSample>;
}

export interface Pr77ContactProbe {
  readonly label: string;
  readonly point: number;
  readonly step: number;
  readonly phase: number;
  readonly shot: string;
  readonly ball: readonly [number, number];
  readonly hitter: string;
  readonly source: string;
  readonly registered: boolean | null;
  readonly stroke: Pr77Stroke;
}

/**
 * Calibrated right-handed contact stance offset in regulation 20x10m court meters:
 * offset from athlete's planted feet (x, z) to the authored racket sweet spot at contact.
 * Calibrated for Framing C (athleteHeightRatio=0.134) and scaled cleanly for Framing B.
 */
export interface CalibratedContactOffset {
  readonly dx: number;
  readonly dz: number;
  readonly strikeY: number;
}

export function getCalibratedContactOffset(
  team: 'near' | 'far',
  identity: AthleteIdentityId,
  action: AthleteActionKind,
  framing: CourtFramingMode = 'C',
): CalibratedContactOffset {
  // Scale reach proportionally to sprite-to-court-width ratio across framings B, C, and Cplus
  const scaleMul = framing === 'B' ? 1.16 : framing === 'Cplus' ? 1.07 : 1.0;

  if (team === 'near') {
    switch (action) {
      case 'serve':
        // Approximate waist-height strike constant (~0.96m) for underhand presentation;
        // native engine does not record individualized server waist height or FIP physical telemetry.
        return { dx: (identity === 'mateo' ? 0.84 : 0.94) * scaleMul, dz: -0.06, strikeY: 0.96 };
      case 'forehand':
        return { dx: (identity === 'mateo' ? 0.80 : 0.96) * scaleMul, dz: -0.08, strikeY: 1.24 };
      case 'lob':
        return { dx: (identity === 'mateo' ? 0.68 : 0.94) * scaleMul, dz: -0.08, strikeY: identity === 'mateo' ? 1.06 : 1.38 };
      case 'glass_recover_fh':
        return { dx: 0.88 * scaleMul, dz: -0.08, strikeY: 1.22 };
      case 'volley_fh':
        return { dx: 0.94 * scaleMul, dz: -0.08, strikeY: 1.24 };
      case 'backhand':
      case 'volley_bh':
      case 'glass_recover_bh':
        return { dx: (identity === 'mateo' ? -0.82 : -0.66) * scaleMul, dz: -0.08, strikeY: 1.32 };
      case 'bandeja':
        return {
          dx: (identity === 'mateo' ? 0.44 : 0.62) * scaleMul,
          dz: -0.06,
          strikeY: identity === 'mateo' ? 2.28 : 1.76,
        };
      case 'smash':
        return {
          dx: (identity === 'mateo' ? 0.42 : 0.72) * scaleMul,
          dz: -0.06,
          strikeY: identity === 'mateo' ? 2.42 : 2.18,
        };
      default:
        return { dx: 0.86 * scaleMul, dz: -0.08, strikeY: 1.20 };
    }
  }

  // Far team (front-facing sprites): Leo's authored FH reaches viewer's left (-dx); Mia/Nora/Sam cross-reach right (+dx)
  const leoLeftSide =
    identity === 'leo' &&
    (action === 'forehand' ||
      action === 'volley_fh' ||
      action === 'serve' ||
      action === 'lob' ||
      action === 'glass_recover_fh');

  if (leoLeftSide) {
    return {
      dx: -0.88 * scaleMul,
      dz: 0.08,
      strikeY: action === 'serve' ? 0.96 : 1.34,
    };
  }

  switch (action) {
    case 'serve':
      return { dx: 0.72 * scaleMul, dz: 0.08, strikeY: 0.96 };
    case 'smash':
    case 'bandeja':
      return { dx: 0.66 * scaleMul, dz: 0.06, strikeY: 1.96 };
    case 'backhand':
    case 'volley_bh':
      return { dx: 0.82 * scaleMul, dz: 0.08, strikeY: 1.28 };
    default:
      return { dx: 0.72 * scaleMul, dz: 0.08, strikeY: 1.22 };
  }
}

/**
 * Duration (ms at 1x) for each native stroke in the integrated presentation.
 * Serve includes natural ready -> drop -> bounce -> waist-level strike -> flight (~1160ms at 1x)
 * so the ball NEVER hangs suspended in mid-air before dropping!
 */
export function integratedStrokeDurationMs(
  stroke?: RallyStroke,
  nextStroke?: RallyStroke,
  speed = 1,
): number {
  const baseByShot: Partial<Record<RallyShot, number>> = {
    serve: 1160,
    smash: 720,
    volley: 740,
    vibora: 800,
    chiquita: 840,
    bandeja: 880,
    glass_return: 940,
    lob: 1020,
    return: 840,
  };
  let base = (stroke && baseByShot[stroke.shot]) ?? 840;
  if (stroke && nextStroke) {
    const targetPair = oppositePair(stroke.pair);
    if (
      nextStroke.shot === 'glass_return' &&
      nextStroke.pair === targetPair &&
      nextStroke.from === stroke.to
    ) {
      base += 180;
    }
  }
  return Math.max(190, Math.round(base / Math.max(0.5, speed)));
}

/**
 * Normalized phase [0..1] at which racket-ball contact occurs for a given stroke.
 * - Serve: 0.46 (0.00..0.16 hold in left hand -> 0.16..0.34 drop to turf -> 0.34..0.46 bounce rise -> 0.46 strike!)
 * - Rally strokes: 0.24 (0.00..0.24 plant & backswing coil -> 0.24 exact strike -> 0.24..1.00 flight & follow-through)
 */
export function getStrokeContactPhase(shot: string): number {
  return shot === 'serve' ? 0.46 : 0.24;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function zoneToSide(zone: RallyZone): 'left' | 'right' {
  return zone.startsWith('left') ? 'left' : 'right';
}

function actorIdOf(pair: RallyPair, side: 'left' | 'right'): string {
  return `${pair}:${side}`;
}

/**
 * Regulation 20x10m base tactical court zones (meters).
 * Back zones sit behind the 6.95m service line; net zones sit in authentic attacking volley territory (~2.7-3.2m from net).
 */
function zoneToWorldMeters(pair: RallyPair, zone: RallyZone, shot?: RallyShot): { x: number; z: number } {
  const near = pair === 'player_pair';
  const left = zone.startsWith('left');
  const net = zone.endsWith('net');

  if (shot === 'serve') {
    // FIP Rule 6: server stands behind the 6.95m service line in their diagonal box
    return {
      x: left ? -2.05 : 2.05,
      z: near ? 7.55 : -7.55,
    };
  }

  const xMag = net ? 2.15 : 2.45;
  const zMag = net ? 3.05 : 7.65;
  return {
    x: left ? -xMag : xMag,
    z: near ? zMag : -zMag,
  };
}

/**
 * Classifies a native RallyStroke into a specific right-handed AthleteActionKind,
 * distinguishing forehand vs backhand cleanly from court side, handedness, and direction.
 */
export function classifyNativeStrokeAction(stroke: RallyStroke): AthleteActionKind {
  const near = stroke.pair === 'player_pair';
  const onLeft = stroke.from.startsWith('left');
  const cross = onLeft !== stroke.to.startsWith('left');
  // For right-handed near players: left-side down-the-line or balls on left wing favor backhand;
  // right-side shots favor forehand. Symmetric natural mapping for far players.
  const isBackhand = near ? onLeft && !cross : !onLeft && !cross;

  switch (stroke.shot) {
    case 'serve':
      return 'serve';
    case 'smash':
      return 'smash';
    case 'bandeja':
    case 'vibora':
      return 'bandeja';
    case 'lob':
      return 'lob';
    case 'volley':
      return isBackhand ? 'volley_bh' : 'volley_fh';
    case 'glass_return':
      return isBackhand ? 'glass_recover_bh' : 'glass_recover_fh';
    case 'chiquita':
    case 'return':
    default:
      return isBackhand ? 'backhand' : 'forehand';
  }
}

/**
 * Determines contact point (meters) in 20x10m court space for a stroke, ensuring
 * the ball is cleanly in bounds and aligned with the hitting athlete's natural strike zone.
 */
function strokeBallContactPoint(
  stroke: RallyStroke,
  action: AthleteActionKind,
  identity: AthleteIdentityId,
  framing: CourtFramingMode,
): { x: number; y: number; z: number } {
  const team = stroke.pair === 'player_pair' ? 'near' : 'far';
  const base = zoneToWorldMeters(stroke.pair, stroke.from, stroke.shot);
  const offset = getCalibratedContactOffset(team, identity, action, framing);
  // Keep contact inside court glass margins with comfortable swing room
  const contactX = clamp(base.x + offset.dx * 0.45, -COURT_WORLD.HALF_W + 0.72, COURT_WORLD.HALF_W - 0.72);
  const contactZ = clamp(base.z, -COURT_WORLD.HALF_L + 1.15, COURT_WORLD.HALF_L - 1.15);
  return { x: contactX, y: offset.strikeY, z: contactZ };
}

/**
 * Computes the planted feet position for an actor executing `action` at `contact`
 * so the authored racket sweet spot aligns directly with the ball at the strike instant.
 */
function plantedFeetForContact(
  contact: { x: number; z: number },
  team: 'near' | 'far',
  identity: AthleteIdentityId,
  action: AthleteActionKind,
  framing: CourtFramingMode,
): { x: number; z: number } {
  const offset = getCalibratedContactOffset(team, identity, action, framing);
  return {
    x: clamp(contact.x - offset.dx, -COURT_WORLD.HALF_W + 0.45, COURT_WORLD.HALF_W - 0.45),
    z: clamp(contact.z - offset.dz, -COURT_WORLD.HALF_L + 0.55, COURT_WORLD.HALF_L - 0.55),
  };
}

/**
 * Computes the target resting/tactical feet position for each of the 4 actors at a given stroke index.
 */
function computeStrokeAnchorPositions(
  strokes: ReadonlyArray<RallyStroke>,
  idx: number,
  identities: Readonly<Record<string, AthleteIdentityId>>,
  framing: CourtFramingMode,
  netPossession?: RallyPair | 'neutral',
): Record<string, { x: number; z: number }> {
  const stroke = strokes[idx];
  const prev = idx > 0 ? strokes[idx - 1] : undefined;
  const next = strokes[idx + 1];

  const pos: Record<string, { x: number; z: number }> = {
    'player_pair:left': zoneToWorldMeters('player_pair', 'left_back'),
    'player_pair:right': zoneToWorldMeters('player_pair', 'right_back'),
    'opponent_pair:left': zoneToWorldMeters('opponent_pair', 'left_back'),
    'opponent_pair:right': zoneToWorldMeters('opponent_pair', 'right_back'),
  };

  if (!stroke) return pos;

  // 1. Active hitter planted at exact calibrated contact stance
  const hitterSide = zoneToSide(stroke.from);
  const hitterId = actorIdOf(stroke.pair, hitterSide);
  const hitterTeam = stroke.pair === 'player_pair' ? 'near' : 'far';
  const hitterAction = classifyNativeStrokeAction(stroke);
  const hitterIdentity = identities[hitterId] ?? 'unknown';
  const contact = strokeBallContactPoint(stroke, hitterAction, hitterIdentity, framing);
  pos[hitterId] = plantedFeetForContact(contact, hitterTeam, hitterIdentity, hitterAction, framing);

  // 2. Hitter's partner shades authentically in doubles tandem
  const partnerSide: 'left' | 'right' = hitterSide === 'left' ? 'right' : 'left';
  const partnerId = actorIdOf(stroke.pair, partnerSide);
  const partnerDepth: 'net' | 'back' =
    stroke.shot === 'serve'
      ? 'net'
      : netPossession && netPossession !== 'neutral'
        ? netPossession === stroke.pair
          ? 'net'
          : 'back'
        : stroke.from.endsWith('net')
          ? 'net'
          : 'back';
  const partnerBase = zoneToWorldMeters(stroke.pair, `${partnerSide}_${partnerDepth}` as RallyZone);
  // Shade slightly toward center-T to close the middle gap like real doubles partners
  pos[partnerId] = {
    x: partnerBase.x + (partnerSide === 'left' ? 0.55 : -0.55),
    z: partnerBase.z,
  };

  // 3. Receiving pair positions based on the incoming ball's destination & previous stance
  const recvPair = oppositePair(stroke.pair);
  const recvSide = zoneToSide(stroke.to);
  const recvId = actorIdOf(recvPair, recvSide);
  const recvPartnerSide: 'left' | 'right' = recvSide === 'left' ? 'right' : 'left';
  const recvPartnerId = actorIdOf(recvPair, recvPartnerSide);

  const recvDepth: 'net' | 'back' =
    stroke.to.endsWith('net') ? 'net' : 'back';
  pos[recvId] = zoneToWorldMeters(recvPair, `${recvSide}_${recvDepth}` as RallyZone);

  const recvPartnerDepth: 'net' | 'back' =
    netPossession && netPossession !== 'neutral'
      ? netPossession === recvPair
        ? 'net'
        : 'back'
      : prev?.pair === recvPair
        ? prev.from.endsWith('net')
          ? 'net'
          : 'back'
        : recvDepth;
  const recvPartnerBase = zoneToWorldMeters(
    recvPair,
    `${recvPartnerSide}_${recvPartnerDepth}` as RallyZone,
  );
  pos[recvPartnerId] = {
    x: recvPartnerBase.x + (recvPartnerSide === 'left' ? 0.45 : -0.45),
    z: recvPartnerBase.z,
  };

  // If next stroke exists, align the actual following hitter's tactical anchor (by next.from)
  // rather than assuming stroke.to always equals next.from.
  if (next) {
    const nextHitterId = actorIdOf(next.pair, zoneToSide(next.from));
    if (nextHitterId !== hitterId) {
      const nextAction = classifyNativeStrokeAction(next);
      const nextIdentity = identities[nextHitterId] ?? 'unknown';
      const nextContact = strokeBallContactPoint(next, nextAction, nextIdentity, framing);
      const nextTeam = next.pair === 'player_pair' ? 'near' : 'far';
      pos[nextHitterId] = plantedFeetForContact(nextContact, nextTeam, nextIdentity, nextAction, framing);
    }
  }

  return pos;
}

interface StrokeFlightSpec {
  readonly fromContact: { x: number; y: number; z: number };
  readonly toContact: { x: number; y: number; z: number };
  readonly targetPair: RallyPair;
  readonly isAirShot: boolean;
  readonly meetsRearGlass: boolean;
  readonly bounceU: number;
  readonly rearGlassU: number;
  readonly rearGlassX: number;
  readonly rearGlassY: number;
  readonly rearGlassZ: number;
  readonly splitU: number;
  readonly sampleAt: (uRaw: number) => { x: number; y: number; z: number; squash: number };
}

/**
 * Pure flight builder shared by both stroke `k` (post-contact: u in [0, splitU])
 * and stroke `k+1` (pre-contact arrival: u in [splitU, 1.0]).
 *
 * Partitioning `splitU` by exact time ratio `postDur_k / (postDur_k + preDur_{k+1})`
 * guarantees ZERO positional discontinuity (`0.000m` jump) AND continuous velocity across
 * consecutive stroke boundaries without any backward rewind or artificial acceleration.
 */
function buildStrokeFlightSpec(
  strokes: ReadonlyArray<RallyStroke>,
  idx: number,
  identities: Readonly<Record<string, AthleteIdentityId>>,
  framing: CourtFramingMode,
  isErrorFinish: boolean,
): StrokeFlightSpec {
  const stroke = strokes[idx]!;
  const nextStroke = strokes[idx + 1];
  const nextNextStroke = strokes[idx + 2];

  const hitterId = actorIdOf(stroke.pair, zoneToSide(stroke.from));
  const hitterIdentity = identities[hitterId] ?? 'unknown';
  const hitterAction = classifyNativeStrokeAction(stroke);
  const fromContact = strokeBallContactPoint(stroke, hitterAction, hitterIdentity, framing);

  const targetPair = oppositePair(stroke.pair);
  const nextHitterId = nextStroke
    ? actorIdOf(nextStroke.pair, zoneToSide(nextStroke.from))
    : actorIdOf(targetPair, zoneToSide(stroke.to));
  const nextHitterIdentity = identities[nextHitterId] ?? 'unknown';
  const nextAction = nextStroke ? classifyNativeStrokeAction(nextStroke) : 'forehand';

  const toContact = nextStroke
    ? strokeBallContactPoint(nextStroke, nextAction, nextHitterIdentity, framing)
    : (() => {
        const destBase = zoneToWorldMeters(targetPair, stroke.to);
        if (isErrorFinish) {
          return stroke.shot === 'lob'
            ? { x: destBase.x, y: 1.5, z: targetPair === 'opponent_pair' ? -9.85 : 9.85 }
            : { x: lerp(fromContact.x, destBase.x, 0.5), y: 0.72, z: 0 };
        }
        return { x: destBase.x, y: 0.35, z: destBase.z };
      })();

  const isServe = stroke.shot === 'serve';
  const meetsRearGlass = Boolean(
    nextStroke &&
      nextStroke.shot === 'glass_return' &&
      nextStroke.pair === targetPair &&
      nextStroke.from === stroke.to,
  );
  const isAirShot = stroke.shot === 'volley' || stroke.shot === 'smash';
  const bounceU = isServe ? 0.60 : meetsRearGlass ? 0.44 : 0.64;
  const rearGlassU = 0.70;
  const rearGlassZ =
    targetPair === 'opponent_pair' ? -COURT_WORLD.HALF_L + 0.1 : COURT_WORLD.HALF_L - 0.1;
  const rearGlassX = clamp(
    lerp(fromContact.x, toContact.x, 0.85),
    -COURT_WORLD.HALF_W + 0.45,
    COURT_WORLD.HALF_W - 0.45,
  );
  const rearGlassY = stroke.shot === 'lob' ? 1.52 : 1.18;

  // Constant-speed boundary handoff ratio between stroke `idx` and stroke `idx + 1`
  let splitU = 1.0;
  if (nextStroke) {
    const durCurr = integratedStrokeDurationMs(stroke, nextStroke, 1);
    const durNext = integratedStrokeDurationMs(nextStroke, nextNextStroke, 1);
    const cpCurr = getStrokeContactPhase(stroke.shot);
    const cpNext = getStrokeContactPhase(nextStroke.shot);
    const postTime = durCurr * (1 - cpCurr);
    const preTime = durNext * cpNext;
    splitU = clamp(postTime / Math.max(1, postTime + preTime), 0.55, 0.90);
  }

  const sampleAt = (uRaw: number): { x: number; y: number; z: number; squash: number } => {
    const u = clamp(uRaw, 0, 1);

    if (meetsRearGlass) {
      const floorX = lerp(fromContact.x, rearGlassX, 0.76);
      const floorZ = lerp(fromContact.z, rearGlassZ, 0.76);
      if (u <= bounceU) {
        const t = u / bounceU;
        const arcPeak = stroke.shot === 'lob' ? 3.45 : stroke.shot === 'bandeja' ? 2.15 : 1.65;
        const y = lerp(fromContact.y, COURT_WORLD.BALL_RADIUS, t) + Math.sin(t * Math.PI) * arcPeak;
        const squash = t > 0.92 ? 0.78 : 1;
        return {
          x: lerp(fromContact.x, floorX, t),
          y: Math.max(COURT_WORLD.BALL_RADIUS, y),
          z: lerp(fromContact.z, floorZ, t),
          squash,
        };
      }
      if (u <= rearGlassU) {
        const t = (u - bounceU) / (rearGlassU - bounceU);
        const y = lerp(COURT_WORLD.BALL_RADIUS, rearGlassY, t) + Math.sin(t * Math.PI) * 0.45;
        const squash = t < 0.1 || t > 0.92 ? 0.82 : 1;
        return {
          x: lerp(floorX, rearGlassX, t),
          y: Math.max(COURT_WORLD.BALL_RADIUS, y),
          z: lerp(floorZ, rearGlassZ, t),
          squash,
        };
      }
      const t = (u - rearGlassU) / (1 - rearGlassU);
      const y = lerp(rearGlassY, toContact.y, t) + Math.sin(t * Math.PI) * 0.22;
      return {
        x: lerp(rearGlassX, toContact.x, t),
        y: Math.max(COURT_WORLD.BALL_RADIUS, y),
        z: lerp(rearGlassZ, toContact.z, t),
        squash: 1,
      };
    }

    if (isAirShot) {
      const arcPeak = stroke.shot === 'smash' ? 0.55 : 0.42;
      const netClearLift = Math.sin(u * Math.PI) * arcPeak;
      const y = lerp(fromContact.y, toContact.y, u) + netClearLift;
      return {
        x: lerp(fromContact.x, toContact.x, u),
        y: Math.max(COURT_WORLD.BALL_RADIUS, y),
        z: lerp(fromContact.z, toContact.z, u),
        squash: 1,
      };
    }

    const bounceX = lerp(fromContact.x, toContact.x, bounceU);
    const bounceZ = lerp(fromContact.z, toContact.z, bounceU);
    if (u <= bounceU) {
      const t = u / bounceU;
      const arcPeak =
        stroke.shot === 'lob'
          ? 3.35
          : stroke.shot === 'bandeja'
            ? 1.95
            : stroke.shot === 'serve'
              ? 1.15
              : stroke.shot === 'glass_return'
                ? 1.85
                : 1.35;
      const y = lerp(fromContact.y, COURT_WORLD.BALL_RADIUS, t) + Math.sin(t * Math.PI) * arcPeak;
      const squash = t > 0.93 ? 0.76 : 1;
      return {
        x: lerp(fromContact.x, bounceX, t),
        y: Math.max(COURT_WORLD.BALL_RADIUS, y),
        z: lerp(fromContact.z, bounceZ, t),
        squash,
      };
    }

    const t = (u - bounceU) / (1 - bounceU);
    const riseCurve = Math.sin(t * Math.PI * 0.65) / Math.sin(Math.PI * 0.65);
    const y = lerp(COURT_WORLD.BALL_RADIUS, toContact.y, riseCurve);
    const squash = t < 0.12 ? 0.8 : 1;
    return {
      x: lerp(bounceX, toContact.x, t),
      y: Math.max(COURT_WORLD.BALL_RADIUS, y),
      z: lerp(bounceZ, toContact.z, t),
      squash,
    };
  };

  return {
    fromContact,
    toContact,
    targetPair,
    isAirShot,
    meetsRearGlass,
    bounceU,
    rearGlassU,
    rearGlassX,
    rearGlassY,
    rearGlassZ,
    splitU,
    sampleAt,
  };
}

/**
 * Computes exact shared world positions for all 4 actors at every stroke boundary `0..strokes.length`
 * so `actorPos(stroke k, phase=1.0) === actorPos(stroke k+1, phase=0.0)` with ZERO teleport or snap.
 */
function computeContinuousActorBoundaries(
  strokes: ReadonlyArray<RallyStroke>,
  identities: Readonly<Record<string, AthleteIdentityId>>,
  framing: CourtFramingMode,
  netPossession?: RallyPair | 'neutral',
): {
  anchors: Array<Record<string, { x: number; z: number }>>;
  boundaries: Array<Record<string, { x: number; z: number }>>;
} {
  const actorIds = [
    'player_pair:left',
    'player_pair:right',
    'opponent_pair:left',
    'opponent_pair:right',
  ] as const;

  if (!strokes.length) {
    const base = computeStrokeAnchorPositions(strokes, 0, identities, framing, netPossession);
    return { anchors: [base], boundaries: [base, base] };
  }

  const anchors = strokes.map((_, i) =>
    computeStrokeAnchorPositions(strokes, i, identities, framing, netPossession),
  );

  const boundaries: Array<Record<string, { x: number; z: number }>> = [];
  // Boundary 0: start of point (serve ready stance)
  boundaries.push({ ...anchors[0]! });

  for (let b = 1; b < strokes.length; b++) {
    const prevStroke = strokes[b - 1]!;
    const nextStroke = strokes[b]!;
    const prevHitterId = actorIdOf(prevStroke.pair, zoneToSide(prevStroke.from));
    const nextHitterId = actorIdOf(nextStroke.pair, zoneToSide(nextStroke.from));
    const prevAnchor = anchors[b - 1]!;
    const nextAnchor = anchors[b]!;
    const prevBoundary = boundaries[b - 1]!;

    const bPos: Record<string, { x: number; z: number }> = {};
    for (const id of actorIds) {
      const aPrev = prevAnchor[id]!;
      const aNext = nextAnchor[id]!;
      const bPrev = prevBoundary[id]!;
      if (id === nextHitterId) {
        // Next hitter has nearly arrived into their planted contact stance (~90% across boundary)
        // so they finish a short grounded deceleration step during early preparation [0..plantPhase]
        const dist = Math.hypot(aNext.x - bPrev.x, aNext.z - bPrev.z);
        const arrivalFrac = dist < 0.25 ? 1.0 : 0.90;
        bPos[id] = {
          x: lerp(bPrev.x, aNext.x, arrivalFrac),
          z: lerp(bPrev.z, aNext.z, arrivalFrac),
        };
      } else if (id === prevHitterId) {
        // Previous hitter stays planted through follow-through (0.68), then takes first recovery step
        bPos[id] = {
          x: lerp(aPrev.x, aNext.x, 0.35),
          z: lerp(aPrev.z, aNext.z, 0.35),
        };
      } else {
        // Non-hitting partners shift smoothly toward next doubles formation
        bPos[id] = {
          x: lerp(aPrev.x, aNext.x, 0.65),
          z: lerp(aPrev.z, aNext.z, 0.65),
        };
      }
    }
    boundaries.push(bPos);
  }

  // Final boundary N: end of last stroke -> directly enters holding celebration with zero jump
  const lastIdx = strokes.length - 1;
  const lastStroke = strokes[lastIdx]!;
  const lastHitterId = actorIdOf(lastStroke.pair, zoneToSide(lastStroke.from));
  const lastAnchor = anchors[lastIdx]!;
  const endPos: Record<string, { x: number; z: number }> = {};
  for (const id of actorIds) {
    endPos[id] = id === lastHitterId ? { ...lastAnchor[id]! } : { ...lastAnchor[id]! };
  }
  boundaries.push(endPos);

  return { anchors, boundaries };
}

export interface LiveNativeFrameInput {
  readonly match: PracticeMatch;
  readonly pointIndex: number; // current point index (0-based into match.events)
  readonly strokeIndex: number; // current stroke index within point's rally
  readonly phase: number; // 0..1 normalized progress through current stroke (or holding period)
  readonly holding: boolean; // true during brief post-point resolution beat
  readonly reducedMotion: boolean;
  readonly framing: CourtFramingMode;
  readonly heroEquipment?: EquipmentLoadout;
  readonly netPossession?: RallyPair | 'neutral';
  readonly netTransition?: NetStep;
  readonly locale?: 'en' | 'ru';
}

/**
 * Estimates court-side stroke counts up to `completedPoints` (read-only).
 * IMPORTANT PROVENANCE DISCLOSURE: Native `PracticeMatch` records pair + court zone (`left_*`/`right_*`),
 * NOT independently recorded individual actor IDs, and `perkActivation` is pair-level.
 * Do NOT present these counts as independently recorded individual athlete statistics in the UI.
 */
export function summarizeHeroContribution(
  match: PracticeMatch,
  completedPoints: number,
): {
  heroStrokes: number;
  partnerStrokes: number;
  heroFinishingShots: number;
  perkTriggers: number;
  attributionBasis: 'court-side-inferred';
  perkAttributionBasis: 'pair-level';
} {
  let heroStrokes = 0;
  let partnerStrokes = 0;
  let heroFinishingShots = 0;
  let perkTriggers = 0;

  const limit = Math.min(completedPoints, match.events.length);
  for (let i = 0; i < limit; i++) {
    const ev = match.events[i]!;
    if (ev.perkActivation) perkTriggers++;
    const strokes = ev.rally?.strokes ?? [];
    for (let s = 0; s < strokes.length; s++) {
      const st = strokes[s]!;
      if (st.pair !== 'player_pair') continue;
      const isHeroSide = st.from.startsWith(match.playerSide);
      if (isHeroSide) {
        heroStrokes++;
        if (s === strokes.length - 1 && ev.winningPair === 'player_pair' && ev.shotType !== 'unforced_error') {
          heroFinishingShots++;
        }
      } else {
        partnerStrokes++;
      }
    }
  }

  return {
    heroStrokes,
    partnerStrokes,
    heroFinishingShots,
    perkTriggers,
    attributionBasis: 'court-side-inferred',
    perkAttributionBasis: 'pair-level',
  };
}

/**
 * Pure, deterministic, read-only frame builder that projects an immutable native `PracticeMatch`
 * into a 20x10m `IntegratedMatchFrame` for `PadelMatchRenderer`.
 *
 * Key guarantees:
 * - Natural FIP underhand serve: ready hold in left hand -> gravity drop -> crisp turf bounce -> waist-level strike -> flight.
 * - Continuous athletic footwork across strokes (no abrupt snapping/teleportation).
 * - Exact strike-event contact alignment & telemetry (never counts idle/reset/holding frames).
 * - Truthful score chronology: displays `scoreBefore` during rally and `scoreAfter` ONLY during point resolution (`holding`).
 */
export function buildLiveNativeMatchFrame(input: LiveNativeFrameInput): IntegratedMatchFrame {
  const {
    match,
    pointIndex,
    strokeIndex,
    phase: rawPhase,
    holding,
    reducedMotion,
    framing,
    heroEquipment = DEFAULT_HERO_EQUIPMENT,
    netPossession,
    locale = 'en',
  } = input;

  const phase = clamp(rawPhase, 0, 1);
  const completedEvent = holding ? match.events[pointIndex - 1] : undefined;
  const activeEvent = holding ? completedEvent : match.events[pointIndex];
  const scoreBefore =
    (holding ? match.events[pointIndex - 1]?.scoreAfter : match.events[pointIndex - 1]?.scoreAfter) ??
    initialPracticeScore();
  // During active rally, visible score is ALWAYS the score BEFORE this point resolves!
  const visibleScore = holding
    ? (completedEvent?.scoreAfter ?? scoreBefore)
    : (match.events[pointIndex - 1]?.scoreAfter ?? initialPracticeScore());

  const leftName = match.playerSide === 'left' ? match.playerName : match.partnerName;
  const rightName = match.playerSide === 'right' ? match.playerName : match.partnerName;
  const rivalParts = match.opponentName.split(' & ');
  const farLeftName = rivalParts[0]?.trim() || (locale === 'ru' ? 'Соперник 1' : 'Rival A');
  const farRightName = rivalParts[1]?.trim() || (locale === 'ru' ? 'Соперник 2' : 'Rival B');

  const actorDefs: ReadonlyArray<{
    id: string;
    pair: RallyPair;
    side: 'left' | 'right';
    team: 'near' | 'far';
    isHero: boolean;
    rawName: string;
    displayName: string;
    identity: AthleteIdentityId;
    identitySupported: boolean;
    equipment: EquipmentLoadout;
  }> = [
    {
      id: 'player_pair:left',
      pair: 'player_pair',
      side: 'left',
      team: 'near',
      isHero: match.playerSide === 'left',
      rawName: leftName,
      displayName: match.playerSide === 'left' ? leftName : leftName.split(' ')[0] ?? leftName,
      ...(() => {
        const res = resolveNativeActorIdentity(leftName, match.playerSide === 'left', 'near');
        return { identity: res.identity, identitySupported: res.supported };
      })(),
      equipment: match.playerSide === 'left' ? heroEquipment : DEFAULT_PARTNER_EQUIPMENT,
    },
    {
      id: 'player_pair:right',
      pair: 'player_pair',
      side: 'right',
      team: 'near',
      isHero: match.playerSide === 'right',
      rawName: rightName,
      displayName: match.playerSide === 'right' ? rightName : rightName.split(' ')[0] ?? rightName,
      ...(() => {
        const res = resolveNativeActorIdentity(rightName, match.playerSide === 'right', 'near');
        return { identity: res.identity, identitySupported: res.supported };
      })(),
      equipment: match.playerSide === 'right' ? heroEquipment : DEFAULT_PARTNER_EQUIPMENT,
    },
    {
      id: 'opponent_pair:left',
      pair: 'opponent_pair',
      side: 'left',
      team: 'far',
      isHero: false,
      rawName: farLeftName,
      displayName: farLeftName,
      ...(() => {
        const res = resolveNativeActorIdentity(farLeftName, false, 'far');
        return { identity: res.identity, identitySupported: res.supported };
      })(),
      equipment: DEFAULT_RIVAL_EQUIPMENT,
    },
    {
      id: 'opponent_pair:right',
      pair: 'opponent_pair',
      side: 'right',
      team: 'far',
      isHero: false,
      rawName: farRightName,
      displayName: farRightName,
      ...(() => {
        const res = resolveNativeActorIdentity(farRightName, false, 'far');
        return { identity: res.identity, identitySupported: res.supported };
      })(),
      equipment: DEFAULT_RIVAL_EQUIPMENT,
    },
  ];

  const identityMap: Record<string, AthleteIdentityId> = {};
  for (const d of actorDefs) identityMap[d.id] = d.identity;

  const strokes = activeEvent?.rally?.strokes ?? [];
  const { anchors: allAnchors, boundaries: allBoundaries } = computeContinuousActorBoundaries(
    strokes,
    identityMap,
    framing,
    netPossession,
  );

  // Holding / post-point resolution beat (brief grounded celebration/reset; NO strike event!)
  // Starts seamlessly from the exact end-of-last-stroke boundary positions (zero jump!)
  if (holding || !strokes.length) {
    const lastIdx = Math.max(0, strokes.length - 1);
    const finalPositions = allBoundaries[strokes.length] ?? allBoundaries[0]!;
    const winner = completedEvent?.winningPair;

    const actors: PresentationActorState[] = actorDefs.map((d) => {
      const p = finalPositions[d.id] ?? zoneToWorldMeters(d.pair, `${d.side}_back` as RallyZone);
      const action: AthleteActionKind = winner
        ? d.pair === winner
          ? 'celebrate'
          : 'defeat'
        : 'ready';
      return {
        id: d.id,
        identity: d.identity,
        identitySupported: d.identitySupported,
        isHero: d.isHero,
        displayName: d.displayName,
        team: d.team,
        handedness: 'right',
        position: { mode: 'world-3d', x: p.x, z: p.z, jumpY: 0 },
        kinematics: { leanRad: 0, crouchPx: 0, isPlanted: true },
        action,
        actionProgress: clamp(phase, 0, 1),
        stridePhase: 0,
        equipment: d.equipment,
      };
    });

    return {
      source: 'native-live-match',
      coordinateMode: 'world-3d',
      framing,
      phase,
      pointIndex: Math.max(0, pointIndex - (holding ? 1 : 0)),
      strokeIndex: lastIdx,
      shot: completedEvent?.shotType ?? 'ready',
      activeActorId: null,
      isHoldingPoint: true,
      actors,
      ball: {
        position: { mode: 'world-3d', x: 0, y: 0.065, z: 0 },
        visible: false,
        squash: 1,
        trailColor: '#fef08a',
        trail: [],
        serveSubPhase: 'none',
      },
      visibleScore,
      outcome: completedEvent
        ? {
            winningPair: completedEvent.winningPair,
            finish: completedEvent.rally?.finish ?? (completedEvent.shotType === 'unforced_error' ? 'error' : 'winner'),
            scoreLabel: `${completedEvent.scoreAfter.gamesPlayer}–${completedEvent.scoreAfter.gamesOpponent} (${completedEvent.scoreAfter.pointDisplayPlayer}–${completedEvent.scoreAfter.pointDisplayOpponent})`,
          }
        : undefined,
      diagnostics: {
        interpolatedBetweenSamples: false,
        missingFields: [],
        glassScope: 'native-rear-only',
        label: completedEvent
          ? `Point ${completedEvent.pointNumber} resolved (${completedEvent.winningPair === 'player_pair' ? 'Alex & partner' : match.opponentName})`
          : 'Ready for serve',
      },
    };
  }

  const safeIdx = clamp(strokeIndex, 0, strokes.length - 1);
  const stroke = strokes[safeIdx]!;
  const nextStroke = strokes[safeIdx + 1];
  const prevStroke = safeIdx > 0 ? strokes[safeIdx - 1] : undefined;

  const hitterSide = zoneToSide(stroke.from);
  const hitterId = actorIdOf(stroke.pair, hitterSide);
  const hitterTeam = stroke.pair === 'player_pair' ? 'near' : 'far';
  const hitterIdentity = identityMap[hitterId] ?? 'unknown';
  const hitterAction = classifyNativeStrokeAction(stroke);

  const targetPair = oppositePair(stroke.pair);
  // Align receiver identity with the ACTUAL next stroke hitter (next.from) whenever a follow-up stroke exists!
  const receiverId = nextStroke
    ? actorIdOf(nextStroke.pair, zoneToSide(nextStroke.from))
    : actorIdOf(targetPair, zoneToSide(stroke.to));

  const contactPhase = getStrokeContactPhase(stroke.shot);
  const isServe = stroke.shot === 'serve';
  const isLastStroke = safeIdx === strokes.length - 1;
  const isErrorFinish = isLastStroke && activeEvent?.rally?.finish === 'error';

  // Shared C0+C1 flight specs for current stroke and previous stroke (zero rewind at boundary!)
  const currFlight = buildStrokeFlightSpec(strokes, safeIdx, identityMap, framing, isErrorFinish);
  const prevFlight =
    prevStroke && safeIdx > 0
      ? buildStrokeFlightSpec(strokes, safeIdx - 1, identityMap, framing, false)
      : null;

  const { fromContact, meetsRearGlass } = currFlight;

  const startBoundary = allBoundaries[safeIdx]!;
  const currAnchors = allAnchors[safeIdx]!;
  const endBoundary = allBoundaries[safeIdx + 1]!;

  // --- BALL TRAJECTORY & NATURAL SERVE PRESENTATION (ZERO BOUNDARY REWIND!) ---
  const floorBounces: FloorBounceMarker[] = [];
  let ballX = fromContact.x;
  let ballY = fromContact.y;
  let ballZ = fromContact.z;
  let ballSquash = 1;
  let serveSubPhase: ServeSubPhase = 'none';
  let glassMarker: IntegratedMatchFrame['glass'];
  let impactBurst: IntegratedMatchFrame['impactBurst'];
  const trail: Array<{ mode: 'world-3d'; x: number; y: number; z: number }> = [];
  let ballTrailColor = stroke.shot === 'glass_return' || meetsRearGlass ? '#59bdd1' : '#fef08a';

  const appendFlightSurfaceEvents = (
    flight: StrokeFlightSpec,
    u: number,
    withTrail: boolean,
  ): void => {
    if (!flight.isAirShot && u >= flight.bounceU && u <= flight.bounceU + 0.24) {
      const bx = flight.meetsRearGlass
        ? lerp(flight.fromContact.x, flight.rearGlassX, 0.76)
        : lerp(flight.fromContact.x, flight.toContact.x, flight.bounceU);
      const bz = flight.meetsRearGlass
        ? lerp(flight.fromContact.z, flight.rearGlassZ, 0.76)
        : lerp(flight.fromContact.z, flight.toContact.z, flight.bounceU);
      floorBounces.push({
        x: bx,
        z: bz,
        progress: clamp((u - flight.bounceU) / 0.24, 0, 1),
        color: flight.meetsRearGlass ? '#59bdd1' : '#e2f2fe',
      });
    }

    if (flight.meetsRearGlass && Math.abs(u - flight.rearGlassU) < 0.11) {
      glassMarker = {
        active: true,
        plane: flight.targetPair === 'opponent_pair' ? 'rear_far' : 'rear_near',
        position: { mode: 'world-3d', x: flight.rearGlassX, y: flight.rearGlassY, z: flight.rearGlassZ },
        intensity: clamp(1 - Math.abs(u - flight.rearGlassU) / 0.11, 0, 1),
      };
    }

    if (withTrail && !reducedMotion) {
      for (let i = 0; i < 6; i++) {
        const tu = u - i * 0.036;
        if (tu < 0) break;
        const tp = flight.sampleAt(tu);
        trail.push({ mode: 'world-3d', x: tp.x, y: tp.y, z: tp.z });
      }
    }
  };

  if (isServe && phase < contactPhase) {
    // Natural underhand serve presentation: hold in left hand -> gravity drop -> turf bounce -> rise to strike.
    // Strike height uses approximate constant (~0.96m); native engine does not record individualized server waist height.
    const serverFeet = currAnchors[hitterId]!;
    const leftHandX = serverFeet.x + (hitterTeam === 'near' ? -0.22 : 0.22);
    const leftHandZ = serverFeet.z + (hitterTeam === 'near' ? -0.18 : 0.18);
    const releaseY = 1.06;

    if (phase < 0.16) {
      serveSubPhase = 'ready_hold';
      const prepT = smoothstep(phase / 0.16);
      ballX = lerp(leftHandX, fromContact.x, prepT * 0.85);
      ballZ = lerp(leftHandZ, fromContact.z, prepT * 0.85);
      ballY = lerp(releaseY, releaseY + 0.04, prepT);
    } else if (phase < 0.34) {
      serveSubPhase = 'drop';
      const dropT = (phase - 0.16) / 0.18;
      ballX = lerp(lerp(leftHandX, fromContact.x, 0.85), fromContact.x, dropT);
      ballZ = lerp(lerp(leftHandZ, fromContact.z, 0.85), fromContact.z, dropT);
      ballY = lerp(releaseY + 0.04, COURT_WORLD.BALL_RADIUS, dropT * dropT);
      if (dropT > 0.9) ballSquash = 0.78;
    } else {
      serveSubPhase = 'bounce_rise';
      const riseT = (phase - 0.34) / (contactPhase - 0.34);
      const decel = 1 - (1 - riseT) * (1 - riseT);
      ballX = fromContact.x;
      ballZ = fromContact.z;
      ballY = lerp(COURT_WORLD.BALL_RADIUS, fromContact.y, decel);
      if (riseT < 0.22) ballSquash = 0.82;
      floorBounces.push({
        x: fromContact.x,
        z: fromContact.z,
        progress: clamp(riseT * 1.4, 0, 1),
        color: '#e6f43c',
      });
    }
  } else if (phase < contactPhase) {
    // Seamless continuation of previous stroke's trajectory over u in [prevFlight.splitU .. 1.0].
    // Guarantees ball(k, phase=1.0) === ball(k+1, phase=0.0) and identical flight velocity across boundary!
    if (prevFlight) {
      const approachT = clamp(phase / Math.max(0.01, contactPhase), 0, 1);
      const u = lerp(prevFlight.splitU, 1.0, approachT);
      const sample = prevFlight.sampleAt(u);
      ballX = sample.x;
      ballY = sample.y;
      ballZ = sample.z;
      ballSquash = sample.squash;
      if (prevFlight.meetsRearGlass || prevStroke?.shot === 'glass_return') {
        ballTrailColor = '#59bdd1';
      }
      appendFlightSurfaceEvents(prevFlight, u, true);
    } else {
      ballX = fromContact.x;
      ballY = fromContact.y;
      ballZ = fromContact.z;
    }
  } else {
    if (isServe) serveSubPhase = 'strike_flight';
    const postT = clamp((phase - contactPhase) / Math.max(0.01, 1 - contactPhase), 0, 1);
    const flightU = lerp(0, currFlight.splitU, postT);
    const sample = currFlight.sampleAt(flightU);
    ballX = sample.x;
    ballY = sample.y;
    ballZ = sample.z;
    ballSquash = sample.squash;

    if (!reducedMotion && flightU <= 0.22) {
      impactBurst = {
        x: fromContact.x,
        y: fromContact.y,
        z: fromContact.z,
        progress: flightU / 0.22,
        color: stroke.shot === 'smash' || stroke.shot === 'vibora' ? '#f59e0b' : '#fef08a',
      };
    }

    appendFlightSurfaceEvents(currFlight, flightU, true);
  }

  // --- CONTINUOUS ATHLETIC ACTOR KINEMATICS & FOOTWORK (ZERO BOUNDARY TELEPORT!) ---
  const actors: PresentationActorState[] = actorDefs.map((d) => {
    const startP = startBoundary[d.id]!;
    const anchorP = currAnchors[d.id]!;
    const endP = endBoundary[d.id]!;

    const isHitter = d.id === hitterId;
    const isReceiver = d.id === receiverId;
    const isWatchingGlass =
      meetsRearGlass && isReceiver && phase >= contactPhase + (1 - contactPhase) * 0.35;

    let fx = anchorP.x;
    let fz = anchorP.z;
    let jumpY = 0;
    let action: AthleteActionKind = 'ready';
    let actionProgress = 0;
    let stridePhase = 0;
    let leanRad = 0;
    let crouchPx = 0;
    let isPlanted = true;

    if (isHitter) {
      // Phase [0 .. plantPhase]: short grounded deceleration into exact planted stance `anchorP`
      // Phase [plantPhase .. 0.68]: 100% locked planted feet during coil, contact, and follow-through
      // Phase [0.68 .. 1.0]: smooth athletic recovery into shared `endP` (= next stroke's `startP`)
      const plantPhase = isServe ? 0 : contactPhase * 0.62;
      const recoverStart = 0.68;

      if (phase < plantPhase && plantPhase > 0) {
        const decelT = smoothstep(phase / plantPhase);
        fx = lerp(startP.x, anchorP.x, decelT);
        fz = lerp(startP.z, anchorP.z, decelT);
        isPlanted = Math.hypot(anchorP.x - startP.x, anchorP.z - startP.z) < 0.12 || decelT >= 0.92;
      } else if (phase <= recoverStart) {
        fx = anchorP.x;
        fz = anchorP.z;
        isPlanted = true;
      } else {
        const recT = smoothstep((phase - recoverStart) / (1 - recoverStart));
        fx = lerp(anchorP.x, endP.x, recT);
        fz = lerp(anchorP.z, endP.z, recT);
        isPlanted = Math.hypot(endP.x - anchorP.x, endP.z - anchorP.z) < 0.15;
      }

      const seqContactP =
        hitterIdentity === 'alex'
          ? 0.46
          : hitterAction === 'volley_fh' || hitterAction === 'volley_bh'
            ? 0.44
            : 0.46;
      if (isServe) {
        if (phase < 0.16) {
          action = 'ready';
          actionProgress = 0;
          crouchPx = 0.8 * smoothstep(phase / 0.16);
        } else {
          action = 'serve';
          const serveSpan = (phase - 0.16) / (1 - 0.16);
          const contactInSpan = (contactPhase - 0.16) / (1 - 0.16);
          actionProgress =
            serveSpan <= contactInSpan
              ? (serveSpan / contactInSpan) * seqContactP
              : seqContactP + ((serveSpan - contactInSpan) / (1 - contactInSpan)) * (1 - seqContactP);
          crouchPx = serveSpan < contactInSpan ? Math.sin((serveSpan / contactInSpan) * Math.PI) * 2.2 : 0;
          leanRad = (actionProgress - seqContactP) * 0.08;
        }
      } else {
        action = hitterAction;
        if (phase <= contactPhase) {
          actionProgress = (phase / Math.max(0.01, contactPhase)) * seqContactP;
          crouchPx = Math.sin((phase / Math.max(0.01, contactPhase)) * Math.PI) * 2.0;
          leanRad = -0.05 * (1 - phase / Math.max(0.01, contactPhase));
        } else {
          const postU = (phase - contactPhase) / Math.max(0.01, 1 - contactPhase);
          actionProgress = clamp(seqContactP + postU * (1 - seqContactP), 0, 1);
          leanRad = Math.sin(postU * Math.PI) * 0.06;
        }
        if (hitterAction === 'smash' && !reducedMotion && phase > 0.1 && phase < 0.56) {
          const leapU = (phase - 0.1) / 0.46;
          jumpY = Math.sin(leapU * Math.PI) * 0.24;
        }
      }
    } else {
      // Non-hitting athletes move monotonically from `startP` (at phase=0) to `endP` (at phase=1)
      const moveStart = isServe ? contactPhase : 0.06;
      const moveEnd = 0.98;
      const moveU = clamp((phase - moveStart) / Math.max(0.1, moveEnd - moveStart), 0, 1);
      const eased = smoothstep(moveU);
      fx = lerp(startP.x, endP.x, eased);
      fz = lerp(startP.z, endP.z, eased);

      const dxMove = endP.x - startP.x;
      const dzMove = endP.z - startP.z;
      const distMove = Math.hypot(dxMove, dzMove);
      const isActivelyRunning = !reducedMotion && distMove > 0.35 && moveU > 0.04 && moveU < 0.94;

      if (isWatchingGlass) {
        action = 'glass_watch';
        actionProgress = clamp((phase - contactPhase) / Math.max(0.1, 1 - contactPhase), 0, 1);
        isPlanted = true;
      } else if (isActivelyRunning) {
        action = dxMove >= -0.08 ? 'run_right' : 'run_left';
        stridePhase = moveU * Math.max(3.5, distMove * 2.8);
        actionProgress = moveU;
        leanRad = clamp(dxMove * 0.02, -0.055, 0.055);
        isPlanted = false;
      } else if (isReceiver && phase >= contactPhase * 0.65 && phase <= contactPhase + 0.14) {
        action = 'split_step';
        const splitU = clamp((phase - contactPhase * 0.65) / 0.22, 0, 1);
        actionProgress = splitU;
        crouchPx = Math.sin(splitU * Math.PI) * 2.4;
        isPlanted = true;
      } else {
        action = 'ready';
        actionProgress = 0;
        isPlanted = true;
      }
    }

    return {
      id: d.id,
      identity: d.identity,
      identitySupported: d.identitySupported,
      isHero: d.isHero,
      displayName: d.displayName,
      team: d.team,
      handedness: 'right',
      position: { mode: 'world-3d', x: fx, z: fz, jumpY },
      kinematics: { leanRad, crouchPx, isPlanted },
      action,
      actionProgress,
      stridePhase,
      equipment: d.equipment,
    };
  });

  // Presentation strike window: TRUE strictly within narrow window around presentation `contactPhase`
  // (never idle, reset, or holding). Native engine records discrete stroke events, NOT physical impact timestamps.
  const isStrikeEvent = Math.abs(phase - contactPhase) <= 0.035;
  const hitterDef = actorDefs.find((d) => d.id === hitterId);
  const contactStatus: PoseCoverageStatus = !hitterDef?.identitySupported
    ? 'unsupported'
    : hitterIdentity === 'alex' || hitterIdentity === 'mateo' || hitterIdentity === 'mia' || hitterIdentity === 'leo'
      ? 'registered'
      : 'approximate';

  return {
    source: 'native-live-match',
    coordinateMode: 'world-3d',
    framing,
    phase,
    pointIndex,
    strokeIndex: safeIdx,
    shot: stroke.shot,
    activeActorId: hitterId,
    isHoldingPoint: false,
    actors,
    ball: {
      position: { mode: 'world-3d', x: ballX, y: ballY, z: ballZ },
      visible: true,
      squash: ballSquash,
      trailColor: ballTrailColor,
      trail,
      serveSubPhase,
    },
    contact: {
      actorId: hitterId,
      shot: stroke.shot,
      status: contactStatus,
      isStrikeEvent,
      nativeImpactTimestampRecorded: false,
      measurementOrigin: 'presentation-derived',
      exactImpactMeasured: false,
      contactPhase,
      note: `Presentation-derived contact window for native stroke ${safeIdx + 1}/${strokes.length} (${stroke.shot})`,
    },
    glass: glassMarker,
    floorBounces,
    impactBurst,
    visibleScore,
    outcome: undefined, // NEVER reveal point outcome mid-rally!
    diagnostics: {
      interpolatedBetweenSamples: false,
      missingFields: [
        'nativeIndividualActorId',
        'nativePhysicalImpactTimestamp',
        'native3dBallHeight',
        'nativeActorFeetCoordinates',
        ...(hitterDef?.identitySupported ? [] : ['unauthoredIdentityFallback']),
      ],
      glassScope: 'native-rear-only',
      label: `P${activeEvent?.pointNumber ?? pointIndex + 1} · S${safeIdx + 1}/${strokes.length} (${stroke.shot})`,
    },
  };
}

// ==================== IMMUTABLE PR77 FIXTURE REPLAY ADAPTERS (READ-ONLY) ====================

const PR77_ZONE_FEET: Record<RallyPair, Record<RallyZone, readonly [number, number]>> = {
  player_pair: {
    left_back: [88, 264],
    right_back: [212, 264],
    left_net: [112, 224],
    right_net: [198, 204],
  },
  opponent_pair: {
    left_back: [113, 109],
    right_back: [187, 109],
    left_net: [123, 140],
    right_net: [177, 140],
  },
};

const PR77_ACTOR_META: Record<
  string,
  { identity: AthleteIdentityId; displayName: string; team: 'near' | 'far'; isHero: boolean }
> = {
  'player_pair:right': { identity: 'alex', displayName: 'Alex', team: 'near', isHero: true },
  'player_pair:left': { identity: 'mateo', displayName: 'Mateo', team: 'near', isHero: false },
  'opponent_pair:left': { identity: 'mia', displayName: 'Mia', team: 'far', isHero: false },
  'opponent_pair:right': { identity: 'leo', displayName: 'Leo', team: 'far', isHero: false },
};

function pr77NominalBall(pair: RallyPair, zone: RallyZone): readonly [number, number] {
  const [fx, fy] = PR77_ZONE_FEET[pair][zone];
  if (pair === 'player_pair') {
    const dx = zone.startsWith('right') ? -15.75 : 15.75;
    return [fx + dx, fy - 31.5];
  }
  const dx = zone.startsWith('right') ? -12.5 : 12.5;
  return [fx + dx, fy - 24];
}

function mapPr77Shot(shot: string, hitterId: string, ballX: number, actorX: number, phase: number): AthleteActionKind {
  if (phase > 0.88) return 'ready';
  const isNear = hitterId.startsWith('player_pair');
  const isBackhand = isNear ? ballX < actorX - 4 : ballX > actorX + 4;
  switch (shot) {
    case 'serve':
      return 'serve';
    case 'glass_return':
      return isBackhand ? 'glass_recover_bh' : 'glass_recover_fh';
    case 'volley':
      return isBackhand ? 'volley_bh' : 'volley_fh';
    case 'smash':
      return 'smash';
    case 'bandeja':
    case 'vibora':
      return 'bandeja';
    case 'lob':
      return 'lob';
    default:
      return isBackhand ? 'backhand' : 'forehand';
  }
}

/**
 * Strictly read-only replay adapter for PR77 `native_point_2_af3b4958.json`.
 * Fixes premature score/winner reveal: outcome is revealed ONLY at point completion (final stroke phase >= 0.88).
 */
export function buildPr77Point2Frame(
  fixture: Pr77Point2Fixture,
  normalizedTimeline: number,
  heroEquipment: EquipmentLoadout = DEFAULT_HERO_EQUIPMENT,
  framing: CourtFramingMode = 'C',
): IntegratedMatchFrame {
  const strokes = fixture.rally.strokes;
  const totalStrokes = Math.max(1, strokes.length);
  const clampedU = clamp(normalizedTimeline, 0, 1);
  const scaled = clampedU * totalStrokes;
  const strokeIndex = Math.min(totalStrokes - 1, Math.floor(scaled));
  const phase = strokeIndex === totalStrokes - 1 && clampedU >= 1 ? 1 : scaled - strokeIndex;

  const stroke = strokes[strokeIndex]!;
  const nextStroke = strokes[strokeIndex + 1] ?? null;
  const activeActorId = `${stroke.pair}:${zoneToSide(stroke.from)}`;

  const feetByActor: Record<string, readonly [number, number]> = {
    'player_pair:left': PR77_ZONE_FEET.player_pair.left_back,
    'player_pair:right': PR77_ZONE_FEET.player_pair.right_back,
    'opponent_pair:left': PR77_ZONE_FEET.opponent_pair.left_back,
    'opponent_pair:right': PR77_ZONE_FEET.opponent_pair.right_back,
  };

  feetByActor[activeActorId] = PR77_ZONE_FEET[stroke.pair][stroke.from];
  if (nextStroke) {
    const nextActorId = `${nextStroke.pair}:${zoneToSide(nextStroke.from)}`;
    const receiverPair = oppositePair(stroke.pair);
    const [rx, ry] = PR77_ZONE_FEET[receiverPair][stroke.to];
    const [bx, by] = feetByActor[nextActorId]!;
    const moveT = smoothstep((phase - 0.15) / 0.75);
    feetByActor[nextActorId] = [lerp(bx, rx, moveT), lerp(by, ry, moveT)];
  }

  const fromPos = pr77NominalBall(stroke.pair, stroke.from);
  const targetPair = oppositePair(stroke.pair);
  const toPos = pr77NominalBall(targetPair, stroke.to);
  const hasNextGlassReturn = Boolean(nextStroke && nextStroke.shot === 'glass_return');
  const glassY =
    targetPair === 'opponent_pair'
      ? NATIVE_COURT_SPEC.farRearGlassY
      : NATIVE_COURT_SPEC.nearRearGlassY;
  const glassX = lerp(fromPos[0], toPos[0], 0.84);

  let ballX = fromPos[0];
  let ballY = fromPos[1];
  let glassActive = false;
  let glassIntensity = 0;

  if (phase > NATIVE_COURT_SPEC.contactHoldPhase) {
    const flightU = clamp(
      (phase - NATIVE_COURT_SPEC.contactHoldPhase) / (1 - NATIVE_COURT_SPEC.contactHoldPhase),
      0,
      1,
    );
    if (hasNextGlassReturn) {
      if (flightU <= NATIVE_COURT_SPEC.backGlassSplitU) {
        const legT = flightU / NATIVE_COURT_SPEC.backGlassSplitU;
        ballX = lerp(fromPos[0], glassX, legT);
        ballY = lerp(fromPos[1], glassY, legT);
      } else {
        const legT = (flightU - NATIVE_COURT_SPEC.backGlassSplitU) / (1 - NATIVE_COURT_SPEC.backGlassSplitU);
        ballX = lerp(glassX, toPos[0], legT);
        ballY = lerp(glassY, toPos[1], legT);
      }
      const dist = Math.abs(flightU - NATIVE_COURT_SPEC.backGlassSplitU);
      if (dist < 0.09) {
        glassActive = true;
        glassIntensity = 1 - dist / 0.09;
      }
    } else {
      ballX = lerp(fromPos[0], toPos[0], flightU);
      ballY = lerp(fromPos[1], toPos[1], flightU);
    }
  }

  const isPointResolved = strokeIndex === totalStrokes - 1 && phase >= 0.88;
  const isStrikeEvent = Math.abs(phase - NATIVE_COURT_SPEC.contactHoldPhase) <= 0.035;

  const actors: PresentationActorState[] = Object.entries(PR77_ACTOR_META).map(([actorId, base]) => {
    const [fx, fy] = feetByActor[actorId]!;
    let action: AthleteActionKind = 'ready';
    let actionProgress = 0;
    if (isPointResolved) {
      const pair: RallyPair = base.team === 'near' ? 'player_pair' : 'opponent_pair';
      action = pair === fixture.winningPair ? 'celebrate' : 'defeat';
      actionProgress = clamp((phase - 0.88) / 0.12, 0, 1);
    } else if (actorId === activeActorId) {
      action = mapPr77Shot(stroke.shot, actorId, ballX, fx, phase);
      actionProgress = clamp(phase / 0.72, 0, 1);
    } else if (hasNextGlassReturn && nextStroke && actorId === `${nextStroke.pair}:${zoneToSide(nextStroke.from)}` && phase > 0.45) {
      action = 'glass_watch';
      actionProgress = (phase - 0.45) / 0.55;
    }

    return {
      id: actorId,
      identity: base.identity,
      identitySupported: true,
      isHero: base.isHero,
      displayName: base.displayName,
      team: base.team,
      handedness: 'right',
      position: { mode: 'native-300x330', feetX: fx, feetY: fy },
      action,
      actionProgress,
      stridePhase: clampedU * 14,
      equipment: base.isHero ? heroEquipment : base.team === 'near' ? DEFAULT_PARTNER_EQUIPMENT : DEFAULT_RIVAL_EQUIPMENT,
    };
  });

  // Score BEFORE point 2 is unknown from point2 fixture alone — only reveal scoreAfter once point resolves!
  return {
    source: 'native-pr77-point2',
    coordinateMode: 'native-300x330',
    framing,
    phase,
    pointIndex: fixture.eventIndex,
    strokeIndex,
    shot: stroke.shot,
    activeActorId,
    isHoldingPoint: isPointResolved,
    actors,
    ball: {
      position: { mode: 'native-300x330', x: ballX, y: ballY },
      visible: true,
      squash: 1,
      trailColor: stroke.shot === 'glass_return' || hasNextGlassReturn ? '#59bdd1' : '#fef08a',
      trail: [{ mode: 'native-300x330', x: ballX, y: ballY }],
    },
    contact: {
      actorId: activeActorId,
      shot: stroke.shot,
      status: stroke.shot === 'glass_return' || stroke.shot === 'return' || stroke.shot === 'volley' ? 'registered' : 'approximate',
      isStrikeEvent,
      nativeImpactTimestampRecorded: false,
      measurementOrigin: 'pr77-event-replay',
      exactImpactMeasured: false, // PR77 point2 has event-level strokes only, no raw impact timestamps
      contactPhase: NATIVE_COURT_SPEC.contactHoldPhase,
      note: 'PR77 read-only event replay (scoreAfter withheld until point resolution)',
    },
    glass: glassActive
      ? {
          active: true,
          plane: targetPair === 'opponent_pair' ? 'rear_far' : 'rear_near',
          position: { mode: 'native-300x330', x: glassX, y: glassY },
          intensity: glassIntensity,
        }
      : undefined,
    visibleScore: isPointResolved ? fixture.scoreAfter : undefined,
    outcome: isPointResolved
      ? {
          winningPair: fixture.winningPair,
          finish: fixture.rally.finish,
          scoreLabel: `${fixture.scoreAfter.pointDisplayPlayer}–${fixture.scoreAfter.pointDisplayOpponent}`,
        }
      : undefined,
    diagnostics: {
      interpolatedBetweenSamples: true,
      missingFields: [
        'scoreBeforePoint',
        'authoredIndividualActorId',
        'ball.height',
        'ball.shadowX',
        'ball.shadowY',
        'absoluteTimeMs',
      ],
      glassScope: 'native-rear-only',
      label: `PR77 Point #${fixture.pointNumber} · Stroke ${strokeIndex + 1}/${totalStrokes} (${stroke.shot})`,
    },
  };
}

/**
 * Strictly read-only replay adapter for PR77 `native_observed_samples_d6736f51.json`.
 * Preserves verbatim coordinates at exact sample indices; flags between-sample interpolation explicitly.
 */
export function buildPr77ObservedSampleFrame(
  fixture: Pr77ObservedSamplesFixture,
  samplePosition: number,
  heroEquipment: EquipmentLoadout = DEFAULT_HERO_EQUIPMENT,
  framing: CourtFramingMode = 'C',
): IntegratedMatchFrame {
  const samples = fixture.samples;
  const maxIdx = Math.max(0, samples.length - 1);
  const clamped = clamp(samplePosition, 0, maxIdx);
  const idxA = Math.floor(clamped);
  const idxB = Math.min(maxIdx, idxA + 1);
  const frac = clamped - idxA;

  const sampleA = samples[idxA]!;
  const sampleB = samples[idxB]!;
  const sameStroke = sampleA.point === sampleB.point && sampleA.step === sampleB.step;
  const isInterpolated = frac > 0.001 && frac < 0.999 && sameStroke;
  const t = isInterpolated ? frac : 0;

  const ballX = lerp(sampleA.ball[0], sampleB.ball[0], t);
  const ballY = lerp(sampleA.ball[1], sampleB.ball[1], t);
  const phase = lerp(sampleA.phase, sampleB.phase, t);

  const actors: PresentationActorState[] = Object.entries(PR77_ACTOR_META).map(([actorId, base]) => {
    const fA = sampleA.actorFeet[actorId] ?? [150, base.team === 'near' ? 256 : 110];
    const fB = sampleB.actorFeet[actorId] ?? fA;
    const fx = lerp(fA[0], fB[0], t);
    const fy = lerp(fA[1], fB[1], t);
    const isHitter = actorId === sampleA.hitter;
    const action = isHitter
      ? mapPr77Shot(sampleA.shot, actorId, ballX, fx, phase)
      : sampleA.shot === 'lob' && sampleA.step === 4 && actorId === 'opponent_pair:left' && phase > 0.5
        ? 'glass_watch'
        : 'ready';

    return {
      id: actorId,
      identity: base.identity,
      identitySupported: true,
      isHero: base.isHero,
      displayName: base.displayName,
      team: base.team,
      handedness: 'right',
      position: { mode: 'native-300x330', feetX: fx, feetY: fy },
      action,
      actionProgress: isHitter ? clamp(phase / 0.78, 0, 1) : 0,
      stridePhase: clamped * 2.5,
      equipment: base.isHero ? heroEquipment : base.team === 'near' ? DEFAULT_PARTNER_EQUIPMENT : DEFAULT_RIVAL_EQUIPMENT,
    };
  });

  const nearFarGlass = sampleA.step === 4 && ballY <= NATIVE_COURT_SPEC.farRearGlassY + 4;

  return {
    source: 'native-pr77-samples',
    coordinateMode: 'native-300x330',
    framing,
    phase,
    pointIndex: sampleA.point,
    strokeIndex: sampleA.step,
    shot: sampleA.shot,
    activeActorId: sampleA.hitter,
    isHoldingPoint: false,
    actors,
    ball: {
      position: { mode: 'native-300x330', x: ballX, y: ballY },
      visible: true,
      squash: 1,
      trailColor: sampleA.shot === 'glass_return' || nearFarGlass ? '#59bdd1' : '#fef08a',
      trail: [{ mode: 'native-300x330', x: ballX, y: ballY }],
    },
    contact: {
      actorId: sampleA.hitter,
      shot: sampleA.shot,
      status: 'approximate',
      isStrikeEvent: false,
      nativeImpactTimestampRecorded: false,
      measurementOrigin: 'pr77-sample-sparse',
      exactImpactMeasured: false,
      contactPhase: NATIVE_COURT_SPEC.contactHoldPhase,
      note: 'Sparse PR77 observed sample (4 phases/stroke); exact impact timestamp not recorded',
    },
    glass: nearFarGlass
      ? {
          active: true,
          plane: 'rear_far',
          position: { mode: 'native-300x330', x: ballX, y: NATIVE_COURT_SPEC.farRearGlassY },
          intensity: 0.8,
        }
      : undefined,
    diagnostics: {
      interpolatedBetweenSamples: isInterpolated,
      missingFields: [
        'ball.height',
        'ball.shadowX',
        'ball.shadowY',
        'absoluteTimeMs',
        'exactBetweenSampleContact',
      ],
      glassScope: 'native-rear-only',
      label: `Observed Sample ${idxA + 1}/${samples.length} · P${sampleA.point} S${sampleA.step} φ=${phase.toFixed(2)}`,
    },
  };
}

/**
 * Strictly read-only frame builder for PR77 `native_contact_probes_599a3039.json`.
 * Never shifts or snaps recorded ball coordinates; preserves `registered: null` honestly.
 */
export function buildPr77ContactProbeFrame(
  probes: ReadonlyArray<Pr77ContactProbe>,
  observedSamples: Pr77ObservedSamplesFixture,
  probeIndex: number,
  heroEquipment: EquipmentLoadout = DEFAULT_HERO_EQUIPMENT,
  framing: CourtFramingMode = 'C',
): IntegratedMatchFrame {
  const safeIdx = clamp(probeIndex, 0, Math.max(0, probes.length - 1));
  const probe = probes[safeIdx]!;
  const matchedSample = observedSamples.samples.find(
    (s) => s.point === probe.point && s.step === probe.step,
  );

  const actors: PresentationActorState[] = Object.entries(PR77_ACTOR_META).map(([actorId, base]) => {
    let feet: readonly [number, number];
    if (matchedSample?.actorFeet[actorId]) {
      feet = matchedSample.actorFeet[actorId]!;
    } else if (actorId === probe.hitter) {
      feet = PR77_ZONE_FEET[probe.stroke.pair][probe.stroke.from];
    } else {
      const side: RallyZone = actorId.endsWith(':left') ? 'left_back' : 'right_back';
      const pair: RallyPair = base.team === 'near' ? 'player_pair' : 'opponent_pair';
      feet = PR77_ZONE_FEET[pair][side];
    }

    const isHitter = actorId === probe.hitter;
    const action: AthleteActionKind = isHitter
      ? probe.label === 'backhand'
        ? 'backhand'
        : probe.label === 'forehand'
          ? 'forehand'
          : probe.label === 'overhead'
            ? 'smash'
            : probe.label === 'glass-return'
              ? 'glass_recover_fh'
              : probe.label === 'lob'
                ? 'lob'
                : mapPr77Shot(probe.shot, actorId, probe.ball[0], feet[0], probe.phase)
      : probe.label === 'glass-rebound' && actorId === 'opponent_pair:left'
        ? 'glass_watch'
        : 'ready';

    return {
      id: actorId,
      identity: base.identity,
      identitySupported: true,
      isHero: base.isHero,
      displayName: base.displayName,
      team: base.team,
      handedness: 'right',
      position: { mode: 'native-300x330', feetX: feet[0], feetY: feet[1] },
      action,
      actionProgress: isHitter ? 0.46 : 0,
      stridePhase: 0,
      equipment: base.isHero ? heroEquipment : base.team === 'near' ? DEFAULT_PARTNER_EQUIPMENT : DEFAULT_RIVAL_EQUIPMENT,
    };
  });

  const isGlassRebound = probe.label === 'glass-rebound';

  return {
    source: 'native-pr77-probes',
    coordinateMode: 'native-300x330',
    framing,
    phase: probe.phase,
    pointIndex: probe.point,
    strokeIndex: probe.step,
    shot: probe.shot,
    activeActorId: probe.hitter,
    isHoldingPoint: false,
    actors,
    ball: {
      position: { mode: 'native-300x330', x: probe.ball[0], y: probe.ball[1] },
      visible: true,
      squash: 1,
      trailColor: isGlassRebound || probe.label === 'glass-return' ? '#59bdd1' : '#fef08a',
      trail: [{ mode: 'native-300x330', x: probe.ball[0], y: probe.ball[1] }],
    },
    contact: {
      actorId: probe.hitter,
      shot: probe.shot,
      status: probe.registered === true ? 'registered' : 'approximate',
      isStrikeEvent: false, // Observation probe phase (~0.29-0.33), not exact strike instant
      nativeImpactTimestampRecorded: false,
      measurementOrigin: 'pr77-probe-unmodified',
      exactImpactMeasured: false,
      contactPhase: NATIVE_COURT_SPEC.contactHoldPhase,
      note: `PR77 probe "${probe.label}" (φ=${probe.phase}; registered=${String(probe.registered)}; ball unmodified)`,
    },
    glass: isGlassRebound
      ? {
          active: true,
          plane: 'rear_far',
          position: { mode: 'native-300x330', x: probe.ball[0], y: NATIVE_COURT_SPEC.farRearGlassY },
          intensity: 0.9,
        }
      : undefined,
    diagnostics: {
      interpolatedBetweenSamples: false,
      missingFields: [
        'ball.height',
        'ball.shadowX',
        'ball.shadowY',
        'exactImpactTime',
        ...(probe.registered === null ? ['registeredFlagNull'] : []),
        ...(matchedSample ? [] : ['recordedActorFeetForPoint']),
      ],
      glassScope: 'native-rear-only',
      label: `Probe ${safeIdx + 1}/${probes.length}: ${probe.label} (P${probe.point} S${probe.step} φ=${probe.phase})`,
    },
  };
}
