import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import { equippedVisualLevel } from '../waveX2/gearLevelArtTest';
import { drawCourtHeadwear } from '../heroLook/headwearDraw';
import { equippedHeadwear, headwearHidden, headwearTestActive } from '../heroLook/headwearTest';
import { nearPairRoleLabel, type NearPairChaser, type NearPairRole } from '../livePractice/nearPairRole';
import { renderA633AimRegion, renderAimDirection, renderLandingZone, renderAimSpread } from './a633AimRegion';
import type { SettledCourtMark } from '../livePractice/settledCourtMark';
import { renderSettledCourtGlyph } from './settledCourtGlyph';
import type { RehearsalAimRisk } from '../livePractice/simulation';
import type { A633ReachVisual } from '../livePractice/a633Presentation';
import { shuffleSprite } from './shuffleSprite';
import { isPreparedGrip, readyGrip } from './readyGrip';
import { PoseBlend, type BlendedPose } from './poseBlend';
import { backswing, heldBank, raisedFist, RAISE_FROM } from './grips';
import { chooseMeeting, meetingPoses, mirrored, racketSide, turnedForStroke, wristRange, type Meeting } from './strokePoses';
import { drawStrokeArc } from './strokeArc';
import { drawStepping, type SteppingFeet } from './steppingSprite';
import { inBodyScreenEnvelope } from './bodyScreenEnvelope';
import { splitFlightAtNet } from './flightDepth';
import { serviceMarkerStrokes } from './readyServiceMarker';
import { resolveVenueAtmosphere, serviceBoxCorners, type CourtVenueSpec } from './venueAtmosphere';
import { renderVisualWorldCourtSurround } from '../visualWorld/courtVenueSurrounds';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';
import { castBankFromPack, castNameplateAccent, courtActorLabel, getCastTintedSprite, heroKitTint, resolveCastVisualProfile, resolveGeneratedCastVisualProfile, type CastVisualProfile } from './castIdentity';
import { careerWorldPage } from '../careerWorld/flag';
import { withCourtLook } from './courtLook';
import { courtFingers, courtHeroSprite } from '../heroLook/courtHero';
import { ballRadius, ballRim, ballShadow } from './ballDepth';
import { sofiaOnCourt, victoryOf } from './motionArt';
import { resolveRegionalIdentity } from './regionalSprites';
import { resolveTournamentPortraits, type TournamentPennant } from './tournamentIdentity';
import {
  COURT_WORLD,
  getCourtCalibration,
  NATIVE_COURT_SPEC,
  projectCourtToStage,
  projectNativeLogicalToStage,
  type CourtFramingMode,
  type ProjectedPoint,
  type StageRect,
} from './courtProjection';
import type {
  AthleteActionKind,
  FootOffset,
  IntegratedMatchFrame,
  PoseCoverageStatus,
  PresentationActorState,
  RenderedContactTelemetry,
} from './contract';
import {
  resolveIdentityActionBank,
  resolveRacketSet,
  type ActionSequence,
  type PadelSpritePack,
  type ProcessedSprite,
} from './spriteAtlas';
import { contactBallGapRadius, observedCourtGlyph, RACKET_CONTACT_COLOR, type RacketContactAccent } from './observedCourtGlyph';
import { winningPairGesture } from './winningPairGesture';
import { readyFollowThrough } from './readyFollowThrough';
import { strokeExpression } from './strokeExpression';
import { DEFAULT_REACH_BOUNDS, solveStrokeReach, strokeReachWeights } from './strokeReach';

type Plate = { left: number; right: number; top: number; bottom: number };
type BallDisk = { x: number; y: number; radius: number };
type BallOutline = { x: number; y: number; rx: number; ry: number };

/** Visible portion of the already transformed stage. Only labels use these
 * bounds; actor feet, court, ball and camera keep their original projection. */
export function visibleNameplateStage(stage: StageRect, width: number, height: number, camera: { zoom: number; x: number; y: number }): StageRect {
  const x = Math.max(stage.x, -camera.x / camera.zoom), y = Math.max(stage.y, -camera.y / camera.zoom);
  const right = Math.min(stage.x + stage.width, (width - camera.x) / camera.zoom);
  const bottom = Math.min(stage.y + stage.height, (height - camera.y) / camera.zoom);
  return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : stage;
}


function ballIntersectsNameplate(plate: Plate, ball: BallDisk, pointerHeight: number, dy = 0, margin = 0): boolean {
  const x = Math.max(plate.left - 0.8, Math.min(plate.right + 0.8, ball.x));
  const y = Math.max(plate.top + dy - pointerHeight - 0.8, Math.min(plate.bottom + dy + 0.8, ball.y));
  return (x - ball.x) ** 2 + (y - ball.y) ** 2 <= (ball.radius + margin) ** 2;
}

/** Pick one existing label row below the ball, without changing the actor's horizontal anchor. */
export function ballClearNameplateY(
  plate: Plate, ball: BallDisk, pointerHeight: number, held: boolean, fits: (below: number) => boolean,
): number {
  // A fixed row plus a small release margin prevents thrashing at the edge of the disk.
  if (!ballIntersectsNameplate(plate, ball, pointerHeight, 0, held ? 3 : 0)) return plate.top;
  const dy = plate.bottom - plate.top + 4;
  const below = plate.top + dy;
  return !ballIntersectsNameplate(plate, ball, pointerHeight, dy) && fits(below) ? below : plate.top;
}


export type MatchRenderFrame = Omit<IntegratedMatchFrame, 'source' | 'diagnostics'> & {
  readonly lastHitterId?: string;
  /** Private playtest: improve far-side ball contrast without moving its center. */
  readonly clearBall?: boolean;
  readonly readingDepth?: boolean;
  /** Career World: the ball, its shadow, its trail and its bounce are sized by their place on the court. */
  readonly ballDepth?: boolean;
  readonly wave1Readability?: boolean;
  readonly continuousPresentation?: boolean;
  readonly depthSortedFlight?: boolean;
  /** Career World: how much wider and brighter the recorded flight is drawn. Absent: 1. */
  readonly trailWeight?: number;
  /** Local visual pilot: the guide projects future flight, not observed path. */
  readonly projectedFlightGuide?: true;
  readonly flightRead?: 'comet' | 'forecast';
  readonly coveringPartnerId?: string;
  /** The current receiving pair assignment, never a predicted landing or guaranteed contact. */
  readonly nearPairChaser?: NearPairChaser;
  /** Actual game-winning side; never inferred from an isolated shot, score prediction or an NPC result. */
  readonly earnedCourtGame?: {readonly side:'near'|'far';readonly age:number};
  readonly readyServer?: { readonly server: string; readonly attempt: 1 | 2 };
  /** Presentation-only pre-serve diagonal service box highlight (never alters physics or serve legality). */
  readonly readyServeBox?: { readonly server: string; readonly deuce: boolean; readonly attempt: 1 | 2; readonly manualCareer?: true; readonly serverRelative?: true };
  /** Energy left, 0..1, by athlete: a thin scale under the name. */
  readonly energy?: Readonly<Record<string, number>>;
  /** Presentation-only career club/title venue atmosphere (never alters projection or ball visibility). */
  readonly venue?: CourtVenueSpec;
  readonly ordinaryCourtFx?: true;
  /** Read-only treatment of the English phone court and its in-court replay. */
  readonly enhancedCourtFeel?: true;
  readonly quietCourtTags?: true;
  readonly shotSignature?: 'smash' | 'bandeja' | 'lob' | 'glass';
  /** Admitted ordinary Live only. Venue FX may also be used by title courts. */
  readonly ordinaryContactReadability?: true;
  /** Isolated A633: effective lateral ground reach, not a legal contact prediction. */
  readonly heldHeroGroundReach?: number;
  /** Isolated A633: authoritative reach footprint & earned preparation state around Alex. */
  readonly a633Reach?: A633ReachVisual;
  /** Actual last aimed A633 contact spread, never an aim forecast. */
  readonly a633ContactRisk?: RehearsalAimRisk;
  /** Isolated A633: 0..1 collapse progress immediately after neutral aim cancellation. */
  readonly a633CancelProgress?: number;
  /** Exact terminal surface in the isolated visual pilot, fixed during dead-ball closure. */
  readonly settledCourtMark?: SettledCourtMark;
  /** A recent authoritative visible event. Never sourced from an aim/landing forecast. */
  readonly observedCourtMark?: {
    readonly kind: 'contact' | 'bounce' | 'glass' | 'net';
    readonly x: number; readonly y: number; readonly z: number;
    readonly age: number; readonly sidePlane?: boolean;
    readonly groundOnsetContrast?: boolean;
    readonly softAngleContact?: boolean;
    readonly racketAccent?: RacketContactAccent;
  };
  /** Optional paired close-succession mark (contact/glass, or ordinary floor/glass). */
  readonly secondaryCourtMark?: MatchRenderFrame['observedCourtMark'];
  readonly source: IntegratedMatchFrame['source'] | 'live-practice';
};

/** Limit the enhanced face pass to the real striker and the existing
 * one-contact presentation window; no aim estimate or replay marker qualifies. */
function ordinaryContactStriker(frame: MatchRenderFrame): string | undefined {
  const contact = frame.contact;
  const impact = contact?.kernelContact;
  const mark = frame.observedCourtMark;
  if (!frame.ordinaryContactReadability || frame.source !== 'live-practice' || !frame.ordinaryCourtFx ||
      !contact?.nativeImpactTimestampRecorded || contact.measurementOrigin !== 'live-kernel-tick' ||
      contact.shot === 'serve' || !impact || mark?.kind !== 'contact' || contact.actorId !== frame.activeActorId) return;
  const age = impact.renderTick - impact.tick;
  if (!Number.isInteger(age) || age < 0 || age > 2 || mark.age !== age ||
      mark.x !== impact.x || mark.y !== impact.y || mark.z !== impact.z) return;
  return contact.actorId;
}

/** Keep occlusion, racket-face ghost and paint in sync (CSS px only). */
function ballRadiusPx(frame: MatchRenderFrame, stage: StageRect, position: ProjectedPoint) {
  if (frame.ballDepth && frame.ball.position.mode === 'world-3d') return Math.max(frame.enhancedCourtFeel ? 3.5 : 0, ballRadius(stage, position.scale, frame.ball.position.y));
  return Math.max(frame.wave1Readability ? 4.6 : frame.readingDepth ? 4.15 : frame.clearBall ? 3.6 : 2.6, Math.min(5, stage.width * 0.0102 * position.scale));
}

function ballRimWidth(frame: MatchRenderFrame, contrast: boolean, radius: number): number {
  const rim = frame.ballDepth ? ballRim(radius) : frame.wave1Readability ? 1.65 : frame.clearBall ? 1.3 : 0.95;
  return rim + (contrast ? 0.45 : 0) + (frame.enhancedCourtFeel ? .65 : 0);
}

export interface RendererOptions {
  readonly reducedMotion: boolean;
  readonly showContactOverlay: boolean;
  readonly elapsedSec: number;
  readonly locale?: 'en' | 'ru';
  readonly ballNameplateGap?: boolean;
  readonly ballNameplateCutout?: boolean;
  readonly nameplateStage?: StageRect;
  /** Presentation-only accessibility: bolder ball rim, clearer shadow ring, and shape-coded team markers. */
  readonly highContrastCourt?: boolean;
  /** Court Hall TEST: the painted club hall stays visible in every venue and continues to both screen edges. */
  readonly paintedHall?: boolean;
  /** The venue's own hall at the size and calibration of the base court. Absent: the brick hall. */
  readonly hallArt?: HTMLImageElement;
  /** Career World: extra drawing at three depths of the court. Drawing only; it reads the frame and changes nothing in it. */
  readonly spectacle?: {
    readonly backdrop: (ctx: CanvasRenderingContext2D, stage: StageRect, court: HTMLImageElement) => void;
    readonly ground: (ctx: CanvasRenderingContext2D, stage: StageRect) => void;
    readonly air: (ctx: CanvasRenderingContext2D, stage: StageRect) => void;
    /** How far from their recorded place a player was drawn, metres: the feet have to walk there. */
    readonly stepped: (id: string, x: number, z: number) => void;
  };
}

interface ActorRenderMetrics {
  readonly actor: PresentationActorState;
  readonly foot: ProjectedPoint;
  readonly sweetSpotX: number;
  readonly sweetSpotY: number;
  readonly gripX: number;
  readonly gripY: number;
  readonly frameIndex: number;
  readonly poseStatus: PoseCoverageStatus;
}

/** Career World: a longer last step, so that the racket and not only the reach gets to the ball. */
const MEETING_BOUNDS = { stepM: 1, bodyClearanceM: 0.15, maxFloorGapM: 1.4 } as const;
/** Ticks before contact at which the drawn body starts to move to where it has to stand, and its largest slide per tick, metres. */
const MEETING_AHEAD = 24, MEETING_SLIDE_M_PER_TICK = 0.075;
/** The share of the step done at `ticks` before contact. */
const approach = (ticks: number) => { const t = Math.max(0, Math.min(1, 1 - (ticks - 1) / MEETING_AHEAD)); return t * t * (3 - 2 * t); };
/** Racket face offset from the ball along the striking direction, metres. */
const RACKET_FACE_DEPTH_M = 0.06;
/** Smallest depth-key separation used to place one item just in front of another. */
const DEPTH_EPSILON = 1e-4;
/** Largest change of the drawn foot offset (solved step) per simulation tick, metres. */
const MAX_STEP_SLIDE_M_PER_TICK = 0.1;
/** Largest change of the solved lean per simulation tick, radians. */
const MAX_LEAN_SLIDE_RAD_PER_TICK = 0.08;
/** Presentation frames further apart than this start a fresh reach (seek, new point, tab restore). */
const REACH_MEMORY_GAP_SEC = 0.25;

/** Per-athlete reach state carried between frames of one stroke (presentation only). */
interface ReachMemory {
  readonly key: string;
  readonly elapsedSec: number;
  /** Full-strength solution from the previous frame (prior for the solver). */
  readonly stepX: number;
  readonly stepZ: number;
  readonly leanDelta: number;
  /** Weighted step and lean actually drawn on the previous frame. */
  readonly drawnX: number;
  readonly drawnZ: number;
  readonly drawnLean: number;
}

/** Forecast contact below this height (metres) uses the athlete's low-contact pose when one exists. */
const LOW_CONTACT_HEIGHT_M = 0.85;
/** Strokes that may borrow the low pose: forehand-side swings played below the waist. */
const LOW_CONTACT_ACTIONS: ReadonlySet<string> = new Set(['forehand', 'lob', 'glass_recover_fh']);
/** The low pose must hold the racket head at least this much lower (body heights) to replace the contact pose. */
const LOW_CONTACT_MIN_GAIN = 0.12;

/**
 * Racket head position of a sprite relative to its foot anchor, in body heights
 * (up and toward the forehand side positive). Presentation geometry only.
 */
function racketHeadInBodies(sprite: ProcessedSprite): { up: number; side: number } {
  const len = -sprite.sweetSpotOffsetY;
  const x = sprite.handX - sprite.anchorX + len * Math.sin(sprite.racketAngle);
  const y = sprite.handY - sprite.anchorY - len * Math.cos(sprite.racketAngle);
  const h = Math.max(1, sprite.anchorY);
  return { up: -y / h, side: x / h };
}

function towards(from: number, to: number, maxDelta: number): number {
  return from + Math.max(-maxDelta, Math.min(maxDelta, to - from));
}

interface AthleteLayout {
  readonly actor: PresentationActorState;
  /** Drawn feet (the recorded position plus any solved floor step). */
  readonly foot: ProjectedPoint;
  /** Where each foot stands apart from its painted place, for a player who steps. */
  readonly feet?: SteppingFeet;
  /** The painted pose this one comes from, still partly seen. */
  readonly blend?: BlendedPose;
  readonly ground: ProjectedPoint;
  /** Camera-relative depth of the body; larger is closer to the camera. */
  readonly depth: number;
  /** Camera-relative depth of the racket face. */
  readonly racketDepth: number;
  /** How strongly the racket is registered to a strike target (0 when none). */
  readonly reachWeight: number;
  readonly sprite: ProcessedSprite;
  readonly drawW: number;
  readonly drawH: number;
  readonly localDrawX: number;
  readonly localDrawY: number;
  readonly leanRad: number;
  readonly handX: number;
  readonly handY: number;
  readonly racketRotation: number;
  readonly racketSprite: ProcessedSprite;
  readonly racketScale: number;
  readonly racketHeightPx: number;
  readonly sweetSpotX: number;
  readonly sweetSpotY: number;
  readonly isStroke: boolean;
  /** The authored pose draws the racket behind the body. */
  readonly racketFirst: boolean;
  /** Optional extended cast palette profile (undefined for canonical Alex/Mateo/Mia/Leo/Nora/Sam). */
  readonly castProfile?: CastVisualProfile;
}

function isStrokeAction(action: AthleteActionKind): boolean {
  return (
    action === 'forehand' ||
    action === 'backhand' ||
    action === 'serve' ||
    action === 'volley_fh' ||
    action === 'volley_bh' ||
    action === 'lob' ||
    action === 'bandeja' ||
    action === 'smash' ||
    action === 'glass_recover_fh' ||
    action === 'glass_recover_bh'
  );
}

function normalizeAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Pure, read-only 2.5D pixel-art padel match renderer.
 * Consumes `IntegratedMatchFrame` in either 'world-3d' (live native match)
 * or 'native-300x330' (PR77 read-only fixtures) without mutating inputs or running local physics.
 */
/** The plate grows by this much for the energy scale. */
const ENERGY_PX = 5, COMPACT_ENERGY_PX = 3.5;
/** Energy left, inside the player's own name plate: full green, amber below half, red when the legs are gone. */
function drawEnergy(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, energy: number, compact = false): void {
  const left = Math.max(0, Math.min(1, energy));
  const h = compact ? 2.4 : 3.5, r = h * 0.5;
  ctx.fillStyle = compact ? 'rgba(5, 9, 13, 0.72)' : '#05090d'; ctx.beginPath(); ctx.roundRect(x, y, width, h, r); ctx.fill();
  if (left * width < 1) return;
  ctx.fillStyle = left > .5 ? '#5fd08a' : left > .25 ? '#ffc247' : '#ff6a55';
  ctx.beginPath(); ctx.roundRect(x, y, left * width, h, Math.min(r, left * width / 2)); ctx.fill();
}

export class PadelMatchRenderer {
  /** Canvas-space bounds of the hero tag, for the DOM aim dial. */
  heroNameplate?: Plate;
  public lastContactTelemetry: RenderedContactTelemetry | null = null;
  private readonly poseBlend = new PoseBlend();
  /** The painted pose each athlete meets the current ball in, chosen once for a stroke. */
  private readonly meetings = new Map<string, { key: string; pose: Meeting }>();
  /** The side of the screen each athlete's racket is drawn on. */
  private readonly racketSides = new Map<string, -1 | 1>();
  private readonly shuffleSprites = new WeakMap<ProcessedSprite, Map<number, HTMLCanvasElement>>();
  private readonly heroTintedBodies = new WeakMap<HTMLCanvasElement, ProcessedSprite>();
  private readonly castTintSprites = new WeakMap<ProcessedSprite, Map<string, HTMLCanvasElement>>();
  private readonly actorMetricsMap = new Map<string, ActorRenderMetrics>();
  private readonly reachMemory = new Map<string, ReachMemory>();
  /** Presentation-only racket angle smoothing between strokes under premium-v1. */
  private readonly racketAngleMemory = new Map<string, { readonly pointIndex: number; readonly elapsedSec: number; readonly angle: number }>();
  /** Low-contact choice per athlete, decided once per stroke so the pose never flickers. */
  private readonly lowContactMemory = new Map<string, { readonly key: string; readonly low: boolean }>();
  private readonly lowContactSequences = new WeakMap<ActionSequence, ActionSequence | null>();
  private readonly shiftedNameplates = new Set<string>();
  private readonly tournamentPortraitImages = new Map<string, HTMLImageElement>();
  private nameplateFrame?: { point: number; elapsed: number; width: number; height: number };

  public getActorSweetSpot(
    actorId: string,
  ): { x: number; y: number; poseStatus: PoseCoverageStatus } | null {
    const m = this.actorMetricsMap.get(actorId);
    if (!m) return null;
    return { x: m.sweetSpotX, y: m.sweetSpotY, poseStatus: m.poseStatus };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    pack: PadelSpritePack | null,
    cssWidth: number,
    cssHeight: number,
    stage: StageRect,
    options: RendererOptions,
  ): RenderedContactTelemetry | null {
    this.actorMetricsMap.clear();
    const framing = frame.framing;
    const cal = getCourtCalibration(framing);

    ctx.save();
    const venue = frame.ordinaryCourtFx ? frame.venue : undefined;
    const venuePalette = venue ? resolveVenueAtmosphere(venue) : undefined;
    ctx.fillStyle = venuePalette?.backdropFill ?? '#0e141e';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // LAYER 1: Calibrated Indoor Brick Club Court Backdrop (exact same crop matrix as projection!)
    if (pack?.ready) {
      ctx.imageSmoothingEnabled = false;
      const court = options.paintedHall && options.hallArt || pack.courtImage;
      const sx = court.naturalWidth * cal.crop.left;
      const sy = court.naturalHeight * cal.crop.top;
      const sw = court.naturalWidth * cal.crop.width;
      const sh = court.naturalHeight * cal.crop.height;
      ctx.drawImage(court, sx, sy, sw, sh, stage.x, stage.y, stage.width, stage.height);
      if (options.paintedHall) {
        // The same artwork and scale: its own cropped rafters above, its own floorboards below.
        const px = stage.height / sh, rafters = Math.min(sy, stage.y / px);
        if (rafters > 0) ctx.drawImage(court, sx, sy - rafters, sw, rafters, stage.x, stage.y - rafters * px, stage.width, rafters * px + 1);
        const floorY = stage.y + stage.height, left = cssHeight - floorY;
        if (left > 0) {
          ctx.drawImage(court, sx, court.naturalHeight - 8, sw, 7, stage.x, floorY - 1, stage.width, left + 1);
          const shade = ctx.createLinearGradient(0, floorY, 0, cssHeight);
          shade.addColorStop(0, 'rgba(14, 16, 24, 0)'); shade.addColorStop(1, 'rgba(14, 16, 24, .72)');
          ctx.fillStyle = shade; ctx.fillRect(0, floorY, cssWidth, left);
        }
      }

      options.spectacle?.backdrop(ctx, stage, court);

      if (options.paintedHall) { /* keep the painted hall */ } else if (venue?.frontierIndex === 1 && (pack.regional || unifiedAlphaVisualWorldEnabled())) {
        this.renderRegionalClaySurround(ctx, stage, framing);
      } else if (venue && (venue.frontierIndex === 2 || venue.frontierIndex === 3) && unifiedAlphaVisualWorldEnabled()) {
        renderVisualWorldCourtSurround(ctx, stage, framing, venue.frontierIndex, options);
      }

      if (venuePalette?.eventPennant) {
        this.renderLocalEventPennants(ctx,stage,framing,venuePalette.eventPennant,resolveTournamentPortraits(frame.actors));
      }
      if (frame.visualMode === 'premium-v1') {
        this.renderPremiumCourtAtmosphere(ctx, stage, framing, options, venue);
      } else if (!options.reducedMotion) {
        const lampPulse = 0.032 + Math.sin(options.elapsedSec * 1.8) * 0.01;
        const grad = ctx.createRadialGradient(
          stage.x + stage.width * 0.5,
          stage.y + stage.height * 0.06,
          4,
          stage.x + stage.width * 0.5,
          stage.y + stage.height * 0.14,
          stage.width * 0.5,
        );
        grad.addColorStop(0, `rgba(255, 198, 114, ${lampPulse})`);
        grad.addColorStop(1, 'rgba(255, 198, 114, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(stage.x, stage.y, stage.width, stage.height * 0.34);
      }
    } else {
      ctx.fillStyle = '#155c82';
      ctx.fillRect(stage.x, stage.y, stage.width, stage.height);
    }

    const ballScreen = this.projectBall(frame, stage, framing);
    // Use the existing true-flight restriction for all three visual layers.
    // The stationary pre-serve drop and the settled point keep their original look.
    const visibleFlight = frame.continuousPresentation && frame.strokeIndex > 0 &&
      frame.ball.visible && (frame.ball.opacity ?? 1) > 0.02 && !frame.isHoldingPoint;
    const ballGapLive = Boolean(options.ballNameplateGap && visibleFlight);
    // The authored banks are installed only by the local ordinary Regional pilot.
    const regionalPlateClear = Boolean(visibleFlight && venue?.frontierIndex === 1 && pack?.regional);
    // The same real-ball cutout works for every ordinary premium court. It
    // removes only nameplate pixels, never repaints the ball over geometry.
    const ordinaryPlateClear = Boolean(visibleFlight && frame.source === 'live-practice' && frame.visualMode === 'premium-v1' && frame.ordinaryContactReadability);
    const observed = frame.observedCourtMark;
    const groundOnsetContrast = Boolean(visibleFlight && observed?.kind === 'contact' &&
      observed.groundOnsetContrast && observed.age >= 0 && observed.age <= 3);

    // Pose, reach and racket registration for every athlete, before anything is drawn,
    // so the ground shadows follow the drawn feet and the draw order can use depth.
    const layouts = frame.actors
      .map((actor) => this.layoutAthlete(actor, ballScreen, frame, pack, stage, framing, options))
      .filter((l): l is AthleteLayout => l !== null);
    const recordedStriker = visibleFlight ? ordinaryContactStriker(frame) : undefined;
    const protectedStriker = recordedStriker && layouts.some(l => l.actor.id === recordedStriker) ? recordedStriker : undefined;

    // LAYER 2: Ground FX — Turf bounce ripples, ground shadows, Alex own-athlete turf marker
    this.renderGroundLayer(ctx, frame, stage, framing, options, layouts);
    options.spectacle?.ground(ctx, stage);
    if (frame.a633ContactRisk && !frame.isHoldingPoint)
      renderA633AimRegion(ctx,frame.a633ContactRisk,stage,framing,Boolean(options.highContrastCourt));
    if (frame.a633Reach && !frame.isHoldingPoint) {
      const hero = frame.actors.find(actor => actor.isHero);
      if (hero?.kinematics?.legs && hero.position.mode === 'world-3d') {
        const drawn = this.reachMemory.get(hero.id);
        drawStrokeArc(ctx, { x: hero.position.x + (drawn?.drawnX ?? 0), z: hero.position.z + (drawn?.drawnZ ?? 0) }, frame.a633Reach, stage, framing);
      } else this.renderA633ReachFootprint(ctx, frame, frame.a633Reach, stage, framing);
    } else if (frame.heldHeroGroundReach && Number.isFinite(frame.heldHeroGroundReach) && frame.heldHeroGroundReach > 0 && !frame.isHoldingPoint) {
      const heldReach = frame.heldHeroGroundReach;
      const hero = frame.actors.find(actor => actor.id === 'alex' && actor.isHero);
      if (hero?.position.mode === 'world-3d') {
        const {x,z} = hero.position;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 245, 215, .75)';
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const sign of [-1,1]) {
          const edge = x + sign * heldReach;
          if (Math.abs(edge) > COURT_WORLD.HALF_W) continue;
          const a = projectCourtToStage(edge,0,z-.15,stage,framing);
          const b = projectCourtToStage(edge,0,z+.15,stage,framing);
          ctx.moveTo(a.x,a.y);
          ctx.lineTo(b.x,b.y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
    if (frame.a633CancelProgress !== undefined && frame.a633CancelProgress >= 0 && frame.a633CancelProgress < 1 && !frame.isHoldingPoint && !options.reducedMotion) {
      this.renderA633CancelPulse(ctx, frame, frame.a633CancelProgress, stage, framing);
    }
    if (frame.visualMode === 'premium-v1' && frame.aimPreview) {
      this.renderAimPreview(ctx, frame.aimPreview, stage, framing, options);
    }

    // Far-side rear glass impact reflection (and side-wall glass when enhanced visual feedback is active)
    this.renderGlassPlaneHighlight(ctx, frame, stage, framing, 'rear_far');
    if (frame.visualMode) {
      this.renderGlassPlaneHighlight(ctx, frame, stage, framing, 'side_left');
      this.renderGlassPlaneHighlight(ctx, frame, stage, framing, 'side_right');
    }

    // LAYERS 3–6: athletes, ball, net and impact effects in camera-relative depth order.
    this.renderDepthSorted(ctx, frame, layouts, ballScreen, stage, framing, options, ballGapLive, groundOnsetContrast, protectedStriker);

    this.renderGlassPlaneHighlight(ctx, frame, stage, framing, 'rear_near');

    // LAYER 7: Subtle Foreground Near Rear-Glass Glaze
    this.renderForegroundNearGlassGlaze(ctx, stage, framing, frame.visualMode === 'premium-v1', venue);
    options.spectacle?.air(ctx, stage);
    const protectSurfaceRebound = Boolean(visibleFlight && (observed?.kind === 'glass' || observed?.kind === 'net'));
    const protectOrdinaryContact = Boolean(protectedStriker);
    let ballOutline: BallOutline | undefined;
    if ((observed?.kind === 'contact' && (ballGapLive || groundOnsetContrast || protectOrdinaryContact)) ||
      (frame.ballDepth && frame.ball.visible) ||
      (visibleFlight && options.ballNameplateCutout) || regionalPlateClear || ordinaryPlateClear || protectSurfaceRebound) {
      const core = ballRadiusPx(frame, stage, ballScreen), radius = core + ballRimWidth(frame, ballGapLive, core);
      const squash = options.reducedMotion ? 1 : (frame.ball.squash || 1);
      ballOutline = { x: ballScreen.x, y: ballScreen.y, rx: radius * (2 - squash) + 0.25, ry: radius * squash + 0.25 };
    }
    if (frame.secondaryCourtMark && frame.secondaryCourtMark.kind !== 'bounce') {
      this.renderObservedCourtMark(ctx, frame.secondaryCourtMark, stage, framing, options.reducedMotion, Boolean(frame.continuousPresentation),
        frame.ballDepth || ballGapLive || groundOnsetContrast || protectSurfaceRebound || protectOrdinaryContact ? ballOutline : undefined, frame.ballDepth);
    }
    if (observed && observed.kind !== 'bounce') this.renderObservedCourtMark(ctx, observed, stage, framing, options.reducedMotion, Boolean(frame.continuousPresentation),
      frame.ballDepth || ballGapLive || groundOnsetContrast || protectSurfaceRebound || protectOrdinaryContact ? ballOutline : undefined, frame.ballDepth);

    if (frame.isHoldingPoint && frame.settledCourtMark) {
      const core=ballRadiusPx(frame,stage,ballScreen),radius=core+ballRimWidth(frame,false,core);
      const squash=options.reducedMotion?1:frame.ball.squash||1;
      renderSettledCourtGlyph(ctx,frame.settledCourtMark,stage,framing,frame.ball.visible&&(frame.ball.opacity??1)>0.02
        ? {x:ballScreen.x,y:ballScreen.y,rx:radius*(2-squash)+.5,ry:radius*squash+.5}
        : undefined);
    }

    // LAYER 8: Crisp Turf Nameplates + Optional Dev-Only Contact Overlay
    // Give the owner tag first claim to its foot anchor. A close partner
    // must not paint over it as the pair converges at the net.
    const plates = frame.continuousPresentation ? [] as Plate[] : undefined;
    const clearBallPlate = visibleFlight && (ballGapLive || options.ballNameplateCutout)
      ? { x: ballScreen.x, y: ballScreen.y, radius: options.ballNameplateCutout && ballOutline
        ? Math.max(ballOutline.rx, ballOutline.ry) : ballRadiusPx(frame, stage, ballScreen) + 0.75 }
      : undefined;
    const prevPlateFrame = this.nameplateFrame;
    if (!clearBallPlate || !prevPlateFrame || prevPlateFrame.point !== frame.pointIndex ||
        prevPlateFrame.elapsed > options.elapsedSec || prevPlateFrame.width !== cssWidth || prevPlateFrame.height !== cssHeight) {
      this.shiftedNameplates.clear();
    }
    this.nameplateFrame = clearBallPlate
      ? { point: frame.pointIndex, elapsed: options.elapsedSec, width: cssWidth, height: cssHeight } : undefined;
    const labelOrder = plates ? [...frame.actors].sort((a, b) => Number(Boolean(b.isHero)) - Number(Boolean(a.isHero))) : frame.actors;
    this.heroNameplate = undefined;
    for (const actor of labelOrder) {
      if (frame.quietCourtTags && !actor.isHero) continue;
      const drawn = layouts.find((l) => l.actor.id === actor.id);
      const foot = drawn?.foot ?? this.projectActorFoot(actor, stage, framing);
      const regionalId = regionalPlateClear && actor.team === 'far' && !actor.generatedCast ? resolveRegionalIdentity(actor.displayName) : undefined;
      const flightCutout = (ordinaryPlateClear || (regionalId && pack?.regional?.[regionalId])) ? ballOutline : undefined;
      this.renderTurfNameplate(ctx, actor, foot, options.nameplateStage ?? stage, options.locale ?? 'en', frame.visualMode === 'premium-v1', plates, clearBallPlate, Boolean(options.ballNameplateCutout), ballOutline,
        frame.lastHitterId === actor.id, Boolean(frame.ordinaryCourtFx && frame.readyServer?.server === actor.id), Boolean(frame.ordinaryCourtFx), flightCutout,
        actor.isHero && !frame.isHoldingPoint && !actor.kinematics?.legs ? frame.a633Reach : undefined, Boolean(options.highContrastCourt),
        frame.nearPairChaser && actor.team === 'near' && !frame.isHoldingPoint ? actor.id === frame.nearPairChaser ? 'chase' : 'cover' : undefined,
        Boolean(frame.isHoldingPoint && frame.earnedCourtGame?.side === actor.team), frame.energy?.[actor.id], Boolean(frame.enhancedCourtFeel));
    }

    // Measure actual rendered racket sweet-spot to ball separation WITHOUT modifying ball coordinates!
    let telemetry: RenderedContactTelemetry | null = null;
    if (frame.activeActorId && frame.ball.visible && !frame.isHoldingPoint) {
      const m = this.actorMetricsMap.get(frame.activeActorId);
      if (m) {
        const sep = Math.hypot(m.sweetSpotX - ballScreen.x, m.sweetSpotY - ballScreen.y);
        const isStrikeEvent = Boolean(frame.contact?.isStrikeEvent);
        telemetry = {
          pointIndex: frame.pointIndex,
          strokeIndex: frame.strokeIndex,
          shot: frame.shot,
          actorId: frame.activeActorId,
          identity: m.actor.identity,
          identitySupported: m.actor.identitySupported,
          action: m.actor.action,
          poseStatus: m.poseStatus,
          measurementOrigin: frame.contact?.measurementOrigin ?? 'presentation-derived',
          nativeImpactTimestampRecorded: Boolean(frame.contact?.nativeImpactTimestampRecorded),
          gripStageX: m.gripX,
          gripStageY: m.gripY,
          frameIndex: m.frameIndex,
          ...(frame.contact?.kernelContact ? { kernelContact: frame.contact.kernelContact } : {}),
          sweetSpotStageX: m.sweetSpotX,
          sweetSpotStageY: m.sweetSpotY,
          ballStageX: ballScreen.x,
          ballStageY: ballScreen.y,
          separationStagePx: Math.round(sep * 10) / 10,
          stageWidthPx: Math.round(stage.width),
          stageHeightPx: Math.round(stage.height),
          isStrikeEvent,
          exactImpact: Boolean(frame.contact?.nativeImpactTimestampRecorded && isStrikeEvent),
        };
        this.lastContactTelemetry = telemetry;

        if (
          options.showContactOverlay &&
          (isStrikeEvent || frame.source === 'native-pr77-probes')
        ) {
          this.renderContactDiagnosticMarkers(ctx, m, ballScreen, sep);
        }
      }
    }

    ctx.restore();
    return telemetry;
  }

  private projectActorFoot(
    actor: PresentationActorState,
    stage: StageRect,
    framing: CourtFramingMode,
  ): ProjectedPoint {
    if (actor.position.mode === 'world-3d') {
      return projectCourtToStage(
        actor.position.x,
        actor.position.jumpY,
        actor.position.z,
        stage,
        framing,
      );
    }
    return projectNativeLogicalToStage(actor.position.feetX, actor.position.feetY, stage, framing);
  }

  private projectActorGround(
    actor: PresentationActorState,
    stage: StageRect,
    framing: CourtFramingMode,
  ): ProjectedPoint {
    if (actor.position.mode === 'world-3d') {
      return projectCourtToStage(actor.position.x, 0, actor.position.z, stage, framing);
    }
    return projectNativeLogicalToStage(actor.position.feetX, actor.position.feetY, stage, framing);
  }

  private projectBall(
    frame: MatchRenderFrame,
    stage: StageRect,
    framing: CourtFramingMode,
  ): ProjectedPoint {
    const pos = frame.ball.position;
    if (pos.mode === 'world-3d') {
      return projectCourtToStage(pos.x, pos.y, pos.z, stage, framing);
    }
    return projectNativeLogicalToStage(pos.x, pos.y, stage, framing);
  }

  private renderGroundLayer(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
    layouts: readonly AthleteLayout[] = [],
  ): void {
    // Grounded turf bounce ripples, predicted landing ring, and aim target
    // Reduced motion must suppress animated turf ripples, not the player's
    // explicitly selected, semantic landing guide. Restrict the static cue to
    // the admitted live career presentation; historic comparison routes stay
    // unchanged. The guide remains the same predicted landing, never a new aim.
    const staticLandingGuide = Boolean(options.reducedMotion && frame.ordinaryContactReadability &&
      frame.source === 'live-practice' && frame.visualMode === 'premium-v1' &&
      frame.ball.visible && !frame.isHoldingPoint);
    if (frame.floorBounces && (!options.reducedMotion || staticLandingGuide)) {
      const enhanced = Boolean(frame.visualMode);
      for (const b of frame.floorBounces) {
        if (options.reducedMotion && b.kind !== 'landing') continue;
        if (frame.wave1Readability && b.kind === 'bounce') continue;
        const p = projectCourtToStage(b.x, 0, b.z, stage, framing);
        ctx.save();
        ctx.strokeStyle = b.color;
        if (enhanced && b.kind === 'landing') {
          const rx = staticLandingGuide ? Math.max(6, 8.5 * p.scale) : (11 - b.progress * 4.5) * p.scale;
          const ry = rx * 0.38;
          ctx.globalAlpha = staticLandingGuide ? 0.8 : 0.52 + b.progress * 0.24;
          ctx.lineWidth = Math.max(1, 1.35 * p.scale);
          ctx.setLineDash([Math.max(2, 3 * p.scale), Math.max(2, 2.5 * p.scale)]);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = b.color;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, Math.max(1.2, 1.8 * p.scale), Math.max(0.6, 0.85 * p.scale), 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (enhanced && b.kind === 'aim') {
          const rx = 10.5 * p.scale;
          const ry = rx * 0.38;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = Math.max(1.1, 1.6 * p.scale);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = b.color;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, Math.max(1.5, 2.2 * p.scale), Math.max(0.7, 1.0 * p.scale), 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (enhanced) {
          const rx = (5 + b.progress * 16) * p.scale;
          const ry = rx * 0.38;
          ctx.globalAlpha = Math.max(0, (1 - b.progress) * 0.72);
          ctx.lineWidth = Math.max(1, 1.85 * p.scale);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (b.progress < 0.35) {
            const coreAlpha = (1 - b.progress / 0.35) * 0.65;
            ctx.fillStyle = b.color;
            ctx.globalAlpha = coreAlpha;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, Math.max(1.8, 3.2 * p.scale), Math.max(0.8, 1.3 * p.scale), 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const rx = (5 + b.progress * 15) * p.scale;
          const ry = rx * 0.38;
          ctx.globalAlpha = Math.max(0, (1 - b.progress) * 0.65);
          ctx.lineWidth = Math.max(1, 1.7 * p.scale);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    const observed = frame.observedCourtMark;
    if (frame.ordinaryContactReadability && observed?.kind === 'glass' && frame.secondaryCourtMark?.kind === 'bounce')
      this.renderObservedCourtMark(ctx, frame.secondaryCourtMark, stage, framing, options.reducedMotion, Boolean(frame.continuousPresentation));
    if (observed?.kind === 'bounce' && !frame.ballDepth) this.renderObservedCourtMark(ctx, observed, stage, framing, options.reducedMotion, Boolean(frame.continuousPresentation));

    // Pre-serve FIP diagonal target service box highlight (read-only from point.serve; disappears once ball is served).
    if (frame.ordinaryCourtFx && frame.readyServeBox && (frame.readyServeBox.manualCareer || !frame.ball.visible) && !frame.isHoldingPoint) {
      this.renderReadyServiceBox(ctx, frame.readyServeBox, stage, framing, options);
    }

    // Ground shadows for all 4 athletes + subtle single-athlete turf ring ONLY under Alex
    for (const actor of frame.actors) {
      const ground =
        layouts.find((l) => l.actor.id === actor.id)?.ground ??
        this.projectActorGround(actor, stage, framing);
      const jumpY = actor.position.mode === 'world-3d' ? actor.position.jumpY : 0;
      const jumpShrink = Math.max(0.55, 1 - jumpY * 0.45);
      const scaleRatio = framing === 'B' ? 0.052 : framing === 'Cplus' ? 0.047 : 0.044;
      const rx = stage.width * scaleRatio * ground.scale * jumpShrink;
      const ry = rx * 0.34;

      ctx.save();
      const premium = frame.visualMode === 'premium-v1';
      if (premium) {
        // Layered ambient occlusion + grounded contact shadow for stronger turf separation at mobile size.
        ctx.fillStyle = `rgba(4, 10, 22, ${0.24 * jumpShrink})`;
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y + 1.6, rx * 1.28, ry * 1.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(5, 12, 24, ${0.52 * jumpShrink})`;
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y + 1, rx * 0.94, ry * 0.96, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(6, 15, 28, ${0.44 * jumpShrink})`;
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y + 1, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Restrained personal identity & control authority cue beneath Alex's feet (never on partner or opponents!)
      if (actor.isHero) {
        const isActive = frame.activeActorId === actor.id;
        const isManual = Boolean(frame.visualMode) && frame.authority === 'manual';
        if ((isManual || (premium && isActive)) && !options.reducedMotion) {
          ctx.strokeStyle = isActive ? 'rgba(244, 200, 122, 0.34)' : 'rgba(161, 234, 214, 0.32)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(ground.x, ground.y + 1.2, rx * 1.4, ry * 1.44, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = isActive
          ? (frame.visualMode ? 'rgba(244, 200, 122, 0.95)' : 'rgba(244, 200, 122, 0.85)')
          : isManual
            ? 'rgba(161, 234, 214, 0.94)'
            : premium
              ? 'rgba(244, 206, 134, 0.72)'
              : (frame.visualMode ? 'rgba(89, 189, 209, 0.56)' : 'rgba(89, 189, 209, 0.62)');
        ctx.lineWidth = isActive || isManual ? (frame.visualMode ? 1.85 : 1.8) : premium ? 1.55 : 1.3;
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y + 1.2, rx * 1.24, ry * 1.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (frame.wave1Readability) {
        // Shape plus color: an open team rim does not rely on kit or hue alone.
        const near = actor.team === 'near';
        ctx.strokeStyle = near ? 'rgba(146, 223, 220, .65)' : 'rgba(237, 172, 142, .62)';
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y + 1, rx * 1.11, ry * 1.14, 0, near ? 0.22 : Math.PI + 0.22, near ? Math.PI - 0.22 : 2 * Math.PI - 0.22);
        ctx.stroke();
      } else if (premium) {
        // Subtle team-side ground rim arc to distinguish partner vs opponents at mobile scale without competing with Alex.
        ctx.strokeStyle = actor.team === 'near' ? 'rgba(89, 189, 209, 0.34)' : 'rgba(232, 134, 86, 0.32)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y + 1.2, rx * 1.15, ry * 1.18, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (frame.coveringPartnerId === actor.id && !actor.isHero && actor.team === 'near') {
        // Two short turf stitches under the moving partner. Not the player's
        // ownership ring, a landing marker, or a forecast destination.
        ctx.beginPath();
        const stitch = Math.max(3, rx * .30);
        for (const side of [-1, 1]) {
          const x = ground.x + side * rx * 1.16;
          const y = ground.y + 1 + ry * .38;
          ctx.moveTo(x, y);
          ctx.lineTo(x + side * stitch, y - 1);
        }
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#132332';
        ctx.lineWidth = 3.1;
        ctx.stroke();
        ctx.strokeStyle = '#abe7ee';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      if (frame.readyServer?.server === actor.id && !frame.ball.visible && !frame.isHoldingPoint) {
        const stitches = serviceMarkerStrokes(ground.x, ground.y + 1, rx, frame.readyServer.attempt);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const mark of stitches) {
          ctx.moveTo(mark.x, mark.y + mark.size * 0.45);
          ctx.lineTo(mark.x + mark.size, mark.y - mark.size * 0.45);
        }
        ctx.strokeStyle = '#132332';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.strokeStyle = '#ffe0a6';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Calibrated ground shadow for the ball
    if (frame.ball.visible) {
      const ballAlpha = frame.ball.opacity ?? 1;
      const pos = frame.ball.position;
      if (pos.mode === 'world-3d') {
        const ballGround = projectCourtToStage(pos.x, 0, pos.z, stage, framing);
        if (frame.visualMode) {
          const hFactor = Math.max(0.36, 1 - pos.y * 0.14);
          const place = frame.ballDepth ? ballShadow(stage, ballGround.scale, pos.y) : undefined;
          const brx = place?.rx ?? Math.max(2.3, stage.width * 0.011 * ballGround.scale * hFactor);
          ctx.save();
          // High-lob elevation guide: subtle vertical drop-line + loft ring when the ball rises above 2.35 m.
          if (frame.ordinaryCourtFx && frame.visualMode === 'premium-v1' && pos.y > 2.35 && !frame.isHoldingPoint) {
            const ballAir = projectCourtToStage(pos.x, pos.y, pos.z, stage, framing);
            const lobT = Math.min(1, (pos.y - 2.35) / 2.2);
            const tetherTopY = ballGround.y - (ballGround.y - ballAir.y) * (0.28 + lobT * 0.14);
            ctx.strokeStyle = `rgba(184, 240, 255, ${(0.22 + lobT * 0.18) * ballAlpha})`;
            ctx.lineWidth = Math.max(0.85, 1.05 * ballGround.scale);
            ctx.setLineDash([2.5, 3]);
            ctx.beginPath();
            ctx.moveTo(ballGround.x, ballGround.y - 1);
            ctx.lineTo(ballGround.x, tetherTopY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.ellipse(ballGround.x, ballGround.y, brx * (1.85 + lobT * 0.35), brx * 0.72, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Soft penumbra + crisp inner core improves ball height readability over dark turf.
          ctx.fillStyle = `rgba(6, 14, 26, ${0.24 * hFactor * ballAlpha})`;
          ctx.beginPath();
          ctx.ellipse(ballGround.x, ballGround.y, brx * 1.45, brx * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(4, 10, 20, ${(place?.alpha ?? 0.58 * hFactor) * ballAlpha})`;
          ctx.beginPath();
          ctx.ellipse(ballGround.x, ballGround.y, brx, brx * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          if (options.highContrastCourt) {
            ctx.strokeStyle = `rgba(255, 252, 210, ${0.78 * ballAlpha})`;
            ctx.lineWidth = Math.max(1.1, 1.35 * ballGround.scale);
            ctx.beginPath();
            ctx.ellipse(ballGround.x, ballGround.y, brx * 1.48, brx * 0.64, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          const hFactor = Math.max(0.32, 1 - pos.y * 0.16);
          const brx = Math.max(2.1, stage.width * 0.0102 * ballGround.scale * hFactor);
          ctx.save();
          ctx.fillStyle = `rgba(6, 14, 26, ${0.48 * hFactor * ballAlpha})`;
          ctx.beginPath();
          ctx.ellipse(ballGround.x, ballGround.y, brx, brx * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (pos.shadowX !== undefined && pos.shadowY !== undefined) {
        const sh = projectNativeLogicalToStage(pos.shadowX, pos.shadowY, stage, framing);
        const brx = Math.max(2.1, stage.width * 0.0102 * sh.scale);
        ctx.save();
        ctx.fillStyle = `rgba(6, 14, 26, ${0.42 * ballAlpha})`;
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y, brx, brx * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /**
   * Low balls on the forehand side: show the athlete's own lowest forehand-side
   * stroke frame (existing art, same identity and kit) at contact instead of the
   * waist-high contact pose. Decided once per stroke from the kernel forecast.
   */
  private withLowContact(
    bank: Readonly<Record<string, ActionSequence>>,
    actor: PresentationActorState,
    frame: MatchRenderFrame,
  ): ActionSequence {
    const base = bank[actor.action] ?? bank.ready!;
    const live = frame.source === 'native-live-match' || frame.source === 'live-practice';
    if (!live || !LOW_CONTACT_ACTIONS.has(actor.action) || !actor.strike) {
      if (!actor.strike) this.lowContactMemory.delete(actor.id);
      return base;
    }
    const key = `${frame.pointIndex}:${actor.action}`;
    let memo = this.lowContactMemory.get(actor.id);
    if (!memo || memo.key !== key) {
      memo = { key, low: actor.strike.y < LOW_CONTACT_HEIGHT_M };
      this.lowContactMemory.set(actor.id, memo);
    }
    if (!memo.low) return base;
    let low = this.lowContactSequences.get(base);
    if (low === undefined) {
      low = this.buildLowContactSequence(bank, base);
      this.lowContactSequences.set(base, low);
    }
    return low ?? base;
  }

  private buildLowContactSequence(
    bank: Readonly<Record<string, ActionSequence>>,
    base: ActionSequence,
  ): ActionSequence | null {
    const n = base.frames.length;
    if (n < 3) return null;
    const ci = Math.min(n - 1, Math.floor(Math.max(0, Math.min(0.999, base.contactProgress)) * n));
    const contact = racketHeadInBodies(base.frames[ci]!);
    let best: ProcessedSprite | null = null;
    let bestUp = contact.up - LOW_CONTACT_MIN_GAIN;
    for (const action of LOW_CONTACT_ACTIONS) {
      for (const candidate of bank[action]?.frames ?? []) {
        const head = racketHeadInBodies(candidate);
        // Forehand side of the body, below the waist, but not a resting racket.
        if (Math.sign(head.side) !== Math.sign(contact.side) || Math.abs(head.side) < 0.3) continue;
        if (head.up < 0.25 || head.up >= bestUp) continue;
        best = candidate;
        bestUp = head.up;
      }
    }
    if (!best) return null;
    const frames = base.frames.slice();
    frames[ci] = best;
    return { ...base, frames };
  }

  /**
   * Career World: the painted stroke that reaches this ball with a natural wrist, and where the body has to stand for it. Known
   * from the flight of the ball before the stroke starts, so that the player walks there instead of bending the racket.
   */
  private meet(actor: PresentationActorState, bank: Readonly<Record<string, ActionSequence>>, frame: MatchRenderFrame, pack: PadelSpritePack, stage: StageRect, framing: CourtFramingMode, options: RendererOptions): Meeting | undefined {
    const coming = actor.kinematics?.coming, target = actor.strike ?? coming, at = actor.position;
    if (!target || at.mode !== 'world-3d') return undefined;
    // Chosen again a few times while the ball is on its way, then once for the stroke itself.
    const key = actor.strike ? `${frame.pointIndex}:${actor.action}:${Math.round(options.elapsedSec * 60 + target.ticksToImpact)}` : `${frame.pointIndex}:ahead:${Math.ceil(target.ticksToImpact / 5)}`;
    const known = this.meetings.get(actor.id);
    if (known?.key === key) return known.pose;
    const action = actor.strike ? actor.action : target.y > 1.75 ? 'smash' : 'forehand', overhead = action === 'smash' || action === 'bandeja';
    const cal = getCourtCalibration(framing), x = coming?.fromX ?? at.x, z = coming?.fromZ ?? at.z;
    const foot = projectCourtToStage(x, at.jumpY, z, stage, framing), ball = projectCourtToStage(target.x, target.y, target.z, stage, framing);
    const racket = resolveRacketSet(pack, actor.equipment.racket, actor.equipment.overgrip, actor.isHero ? actor.equipment.rawNative?.racket : undefined,actor.isHero ? actor.equipment.rawNative?.overgrip : undefined).upright;
    const racketScale = stage.height * cal.crop.racketHeightRatio * foot.scale / Math.max(1, racket.height);
    const turnedTo = this.racketSides.get(actor.id);
    const pose = chooseMeeting(meetingPoses(bank, action, overhead), {
      ball: { x: ball.x - foot.x, y: ball.y - foot.y }, maxStep: MEETING_BOUNDS.stepM,
      metre: { x: projectCourtToStage(x + 1, at.jumpY, z, stage, framing).x - foot.x, z: projectCourtToStage(x, at.jumpY, z + .5, stage, framing).y - projectCourtToStage(x, at.jumpY, z - .5, stage, framing).y },
      size: sprite => stage.height * cal.crop.athleteHeightRatio * foot.scale * sprite.heightScale / Math.max(1, sprite.height),
      sweet: { x: racket.sweetSpotOffsetX * racketScale, y: racket.sweetSpotOffsetY * racketScale },
      ...(turnedTo && (actor.team === 'near' || actor.strike) ? { turnedTo } : {}),
    });
    if (pose) this.meetings.set(actor.id, { key, pose });
    return pose;
  }

  private layoutAthlete(
    actor: PresentationActorState,
    ballScreen: ProjectedPoint,
    frame: MatchRenderFrame,
    pack: PadelSpritePack | null,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
  ): AthleteLayout | null {
    if (!pack?.ready) return null;

    const cal = getCourtCalibration(framing);
    const regionalId = !actor.isHero && actor.team === 'far' && !actor.generatedCast ? resolveRegionalIdentity(actor.displayName) : undefined;
    const regionalBank = regionalId ? pack.regional?.[regionalId] : undefined;
    // Career World shows the people of the portraits in every match, cups and arena included.
    const people = frame.ordinaryCourtFx || careerWorldPage();
    const castPerson = !regionalBank && people && !actor.isHero && actor.identity === 'unknown'
      ? (actor.generatedCast&&actor.team==='far'?resolveGeneratedCastVisualProfile(actor.generatedCast.style,actor.id,actor.displayName):withCourtLook(resolveCastVisualProfile(actor.displayName, actor.team, actor.id),actor.displayName))
      : undefined;
    // Career World: Sofia has a painted body of her own, so nothing is recoloured.
    const ownBank = options.spectacle && castPerson?.key === 'look-sofia' ? sofiaOnCourt() : undefined;
    const castProfile = ownBank && castPerson ? { ...castPerson, look: undefined } : castPerson;
    const resolvedBank = regionalBank || ownBank
      ? { bank: (regionalBank ?? ownBank)!, supportedIdentity: true }
      : castProfile
        ? { bank: castBankFromPack(pack, castProfile.baseBank), supportedIdentity: false }
        : resolveIdentityActionBank(
            pack,
            actor.identity,
            actor.team,
            actor.equipment.jersey,
            actor.equipment.wristband,
          );
    const { supportedIdentity } = resolvedBank;
    // Career World: the racket lies in the painted fist in every pose.
    const bank = options.spectacle && !regionalBank && !ownBank ? heldBank(resolvedBank.bank, actor.identity !== 'unknown' ? actor.identity : castProfile?.baseBank ?? (actor.team === 'near' ? 'mateo' : 'leo')) : resolvedBank.bank;

    const authoredSequence = this.withLowContact(bank, actor, frame);
    const poseStatus: PoseCoverageStatus =
      (regionalBank || ownBank || actor.identitySupported) && supportedIdentity ? authoredSequence.status : 'unsupported';
    // Ordinary settled points already assign the winning/losing pair from the
    // recorded result. Show the actual authored final celebration, not Alex's
    // glass-scoop lead-in. A borrowed stroke labelled as an approximate reaction
    // is not a celebration: hold that identity's neutral stance instead.
    const settledReaction = frame.source === 'live-practice' && frame.ordinaryContactReadability &&
      frame.continuousPresentation && frame.visualMode === 'premium-v1' && frame.isHoldingPoint &&
      (actor.action === 'celebrate' || actor.action === 'defeat');
    const registeredReaction = settledReaction && poseStatus === 'registered';
    const sequence = settledReaction && !registeredReaction ? bank.ready : authoredSequence;

    let frameIdx = 0;
    if (registeredReaction) {
      frameIdx = sequence.frames.length - 1;
    } else if (sequence.frames.length > 1 && !settledReaction) {
      if (actor.action === 'run_right' || actor.action === 'run_left') {
        frameIdx = Math.abs(Math.floor(actor.stridePhase)) % sequence.frames.length;
      } else if (actor.action === 'ready') {
        frameIdx = 0;
      } else {
        const clampedP = Math.max(0, Math.min(0.999, actor.actionProgress));
        frameIdx = Math.min(
          sequence.frames.length - 1,
          Math.floor(clampedP * sequence.frames.length),
        );
      }
    }

    // The rivals' winning poses are asked for from the first frame, so they are here by the end of a point.
    const victory = options.spectacle && !regionalBank && actor.team === 'far' ? victoryOf(actor.identity !== 'unknown' ? actor.identity : castProfile?.baseBank ?? 'leo') : undefined;
    const won = settledReaction && actor.action === 'celebrate' ? victory?.[frame.earnedCourtGame?.side === 'far' ? 1 : 0] : undefined;

    let pose = actor.kinematics?.pose;
    if (pose === 'contact') frameIdx = Math.min(sequence.frames.length - 1, Math.floor(sequence.contactProgress * sequence.frames.length));
    const meeting = actor.kinematics?.legs && (actor.strike ? actor.action !== 'serve' : actor.kinematics.coming) ? this.meet(actor, bank, frame, pack, stage, framing, options) : undefined;
    // An overhead met with a borrowed pose finishes in it: its own painted finish would throw the arm up after the ball has gone.
    if (meeting && !meeting.own && actor.strike && !pose) pose = actor.strike.ticksToImpact > -8 ? 'contact' : actor.team === 'near' ? 'turned' : 'rest';
    const side = meeting ? racketSide(meeting.sprite) : actor.kinematics?.side ?? 1;
    const charge = pose === 'turned' && actor.isHero ? actor.kinematics?.raise ?? 0 : 0;
    const swing = charge > RAISE_FROM ? backswing(bank.glass_watch.frames[0]!, raisedFist(bank), charge) : undefined;
    const partner = frame.enhancedCourtFeel && settledReaction && actor.action === 'celebrate'
      ? frame.actors.find(other => other.team === actor.team && other.id !== actor.id) : undefined;
    const turnToPartner = partner?.position.mode === 'world-3d' && actor.position.mode === 'world-3d'
      ? Math.sign(partner.position.x - actor.position.x) : 0;
    // A painted celebration always wins. Without one, the near pair turns to
    // each other in the side-on stance, which already has a painted profile.
    const pairSalute = !registeredReaction && turnToPartner && actor.team === 'near' && !regionalBank
      ? turnedForStroke(bank.glass_watch.frames[0]!, turnToPartner < 0 ? -1 : 1) : undefined;
    const painted: ProcessedSprite = pairSalute || won || (pose === 'turned' && !regionalBank ? turnedForStroke(swing?.sprite ?? bank.glass_watch.frames[0]!, side)
      : pose === 'contact' && meeting ? meeting.sprite : pose === 'rest' ? bank.ready.frames[0]!
        : meeting?.mirrored && actor.strike ? mirrored(sequence.frames[frameIdx]!) : sequence.frames[frameIdx]!);
    // The hand-up guard is a live ready pose only. Keep the underlying racket side and all
    // strike / recovery / celebration poses in the original bank used for contact selection.
    const inGuard = !regionalBank && options.spectacle && frame.source === 'live-practice' && !frame.isHoldingPoint && !actor.strike &&
      (!pose || pose === 'rest') && (actor.action === 'ready' || actor.action === 'split_step');
    const body = ownBank ? 'sofia' : actor.identity !== 'unknown' ? actor.identity : castProfile?.baseBank ?? (actor.team === 'near' ? 'mateo' : 'leo');
    const sprite = inGuard ? readyGrip(painted, body, body === 'mateo' ? bank.run_right.frames.find(f => f.width === 216 && f.height === 339) : undefined) : painted;
    this.racketSides.set(actor.id, racketSide(painted));
    const recordedFoot = this.projectActorFoot(actor, stage, framing);
    const heightPxAt = (scale: number) =>
      stage.height * cal.crop.athleteHeightRatio * scale * sprite.heightScale;
    const drawScaleAt = (scale: number) => heightPxAt(scale) / Math.max(1, sprite.height);
    const drawScale0 = drawScaleAt(recordedFoot.scale);

    const isMoving = actor.action === 'run_right' || actor.action === 'run_left';
    const strideBob = options.reducedMotion
      ? 0
      : isMoving
        ? Math.abs(Math.sin(actor.stridePhase * Math.PI * 0.5)) * 1.45 * recordedFoot.scale
        : (actor.kinematics?.shufflePx ??
          Math.sin(options.elapsedSec * 2.0 + recordedFoot.x * 0.03) * 0.32) * recordedFoot.scale;
    const afterStrike = frame.enhancedCourtFeel && actor.strike && actor.strike.ticksToImpact < -3 && actor.strike.madeContact
      ? Math.max(0, 1 - Math.abs(actor.strike.ticksToImpact + 10) / 7) : 0;
    const compression = frame.enhancedCourtFeel && settledReaction && actor.action === 'defeat' ? .065 : actor.action === 'bandeja' ? .09 * afterStrike : 0;
    const readyHeight = options.reducedMotion ? 1 : 1 - (actor.kinematics?.readyCompression ?? 0) - compression;
    const crouchPx = options.reducedMotion ? 0 : (actor.kinematics?.crouchPx ?? 0) * recordedFoot.scale;
    const lean = actor.action === 'glass_recover_bh' || actor.action === 'glass_recover_fh' ? .12
      : actor.action === 'smash' ? .18 : actor.action === 'bandeja' ? -.1 : 0;
    const baseLean = options.reducedMotion ? 0 : (actor.kinematics?.leanRad ?? 0) + lean * afterStrike;

    // Local coordinates relative to grounded foot pivot (0, 0) so lean never slides planted feet!
    const localDrawX0 = -sprite.anchorX * drawScale0;
    const localDrawY0 = -sprite.anchorY * drawScale0 * readyHeight - strideBob * readyHeight + crouchPx;
    const localHandX0 = localDrawX0 + sprite.handX * drawScale0;
    const localHandY0 = localDrawY0 + sprite.handY * drawScale0 * readyHeight;

    const isStroke = isStrokeAction(actor.action);
    let wristDelta = 0;
    if (isStroke) {
      const p = Math.max(0, Math.min(1, actor.actionProgress));
      const cp = Math.max(0.2, Math.min(0.75, sequence.contactProgress));
      const swingCurve =
        p <= cp
          ? -Math.cos((p / cp) * Math.PI * 0.5) * 0.78
          : Math.sin(((p - cp) / Math.max(0.15, 1 - cp)) * Math.PI * 0.74);
      const dirSign =
        actor.action === 'backhand' ||
        actor.action === 'volley_bh' ||
        actor.action === 'glass_recover_bh'
          ? -1
          : 1;
      // Keep exact reach/contact, legacy renders, and reduced-motion mode on
      // their existing paths. Only the opted-in live visual follows the shot.
      const expressive = frame.source === 'live-practice' && frame.continuousPresentation &&
        frame.visualMode === 'premium-v1' && !frame.isHoldingPoint && !options.reducedMotion &&
        (poseStatus === 'registered' || frame.enhancedCourtFeel) && actor.strike &&
        !(frame.contact?.actorId === actor.id && frame.contact.isStrikeEvent);
      const weight = expressive && actor.strike
        ? Math.max(0, Math.min(1, (Math.abs(actor.strike.ticksToImpact) - 1) / 4))
        : 0;
      const expression = weight > 0
        ? swingCurve + (strokeExpression(actor.action, p, cp) - swingCurve) * weight
        : swingCurve;
      wristDelta = expression * sequence.wristArcRad * (meeting ? meeting.mirrored ? -1 : 1 : dirSign);
    } else if (!options.reducedMotion) {
      wristDelta = Math.sin(options.elapsedSec * 2.1 + actor.stridePhase * 0.45) * sequence.wristArcRad;
    }

    const racketSet = resolveRacketSet(pack, actor.equipment.racket, actor.equipment.overgrip, actor.isHero?actor.equipment.rawNative?.racket:undefined,actor.isHero?actor.equipment.rawNative?.overgrip:undefined);
    const authoredSmash = actor.identity === 'alex' && actor.action === 'smash'
      && actor.equipment.jersey === 'starter' && actor.equipment.wristband === 'navy';
    const authoredFace = actor.equipment.overgrip === 'cream'
      && (actor.equipment.racket === 'northglass' || actor.equipment.racket === 'backyard');
    const racketSprite = authoredSmash && authoredFace && frameIdx === 1 ? racketSet.angled : racketSet.upright;
    const racketHeightPx0 = stage.height * cal.crop.racketHeightRatio * recordedFoot.scale;
    const racketScale0 = racketHeightPx0 / Math.max(1, racketSprite.height);
    const sxLocal0 = racketSprite.sweetSpotOffsetX * racketScale0;
    const syLocal0 = racketSprite.sweetSpotOffsetY * racketScale0;

    let leanRad = baseLean;
    let racketRotation = (swing ? side * swing.angle : sprite.racketAngle) + wristDelta + baseLean;
    if (pairSalute) {
      // Lift the racket toward the partner around the anchored fist.
      racketRotation = (turnToPartner < 0 ? -1 : 1) * .55 + baseLean;
    } else if (settledReaction && (frame.enhancedCourtFeel || !registeredReaction && !won) && actor.action === 'celebrate' && frame.earnedCourtGame?.side === actor.team) {
      racketRotation = winningPairGesture(sprite.racketAngle + baseLean, frame.earnedCourtGame.age, options.reducedMotion);
    }
    let foot = recordedFoot;
    let ground = this.projectActorGround(actor, stage, framing);
    let floorZ = actor.position.mode === 'world-3d' ? actor.position.z : Number.NaN;
    let racketWorldZ = floorZ;
    let reachWeight = 0;
    let reachTarget: { screen: ProjectedPoint; min: number; max: number; weight: number } | null = null;
    let reachActive = false;
    const live = frame.source === 'native-live-match' || frame.source === 'live-practice';
    const strike = actor.strike;

    if (
      live && isStroke && strike && actor.position.mode === 'world-3d' &&
      frame.ball.visible && !frame.isHoldingPoint
    ) {
      // Shared bounded reach. The floor step and lean are solved once per stroke
      // against the contact pose (the frame shown at the kernel impact tick) and
      // eased in and out, so the body moves continuously through pose changes.
      const pos = actor.position;
      const weights = strokeReachWeights(strike.ticksToImpact, strike.madeContact);
      if (weights.body > 0 || weights.racket > 0) {
        reachActive = true;
        const targetScreen = projectCourtToStage(strike.x, strike.y, strike.z, stage, framing);
        const n = sequence.frames.length;
        const contactSprite = meeting?.sprite ?? sequence.frames[
          Math.min(n - 1, Math.floor(Math.max(0, Math.min(0.999, sequence.contactProgress)) * n))
        ]!;
        const contactScale =
          (stage.height * cal.crop.athleteHeightRatio * recordedFoot.scale * contactSprite.heightScale) /
          Math.max(1, contactSprite.height);
        const chx = (contactSprite.handX - contactSprite.anchorX) * contactScale;
        const chy = (contactSprite.handY - contactSprite.anchorY) * contactScale - strideBob + crouchPx + (meeting ? meeting.bend * contactSprite.height * contactScale : 0);
        const cosB = Math.cos(baseLean);
        const sinB = Math.sin(baseLean);
        const overhead = actor.action === 'smash' || actor.action === 'bandeja';
        const baseBounds = frame.visualMode === 'premium-v1'
          ? { ...DEFAULT_REACH_BOUNDS, leanRad: 0.1, ...(meeting ? { ...MEETING_BOUNDS, wrist: wristRange(contactSprite) } : {}) }
          : DEFAULT_REACH_BOUNDS;
        const bounds = authoredSmash ? { ...baseBounds, wristRad: 1.22 } : baseBounds;
        // Temporal continuity: one stroke keeps one solution family and the drawn feet
        // slide at a bounded rate, so the step never jumps between frames.
        const memoryKey = meeting ? `${frame.pointIndex}:meeting` : `${frame.pointIndex}:${actor.action}`;
        const memory = this.reachMemory.get(actor.id);
        const dtSec = memory ? options.elapsedSec - memory.elapsedSec : Number.NaN;
        const fresh = !memory || memory.key !== memoryKey || !(dtSec >= 0) || dtSec > REACH_MEMORY_GAP_SEC;
        const solved = solveStrokeReach({
          athlete: { x: pos.x, z: pos.z },
          target: strike,
          targetScreen,
          projectFloor: (x, z) => projectCourtToStage(x, pos.jumpY, z, stage, framing),
          handOffset: { x: chx * cosB - chy * sinB, y: chx * sinB + chy * cosB },
          baseScale: recordedFoot.scale,
          racketRotation: contactSprite.racketAngle + baseLean,
          sweetLocal: { x: sxLocal0, y: syLocal0 },
          overhead,
          bounds,
          ...(fresh ? {} : { prior: { stepX: memory.stepX, stepZ: memory.stepZ, leanDelta: memory.leanDelta } }),
        });
        const walked = meeting && strike.ticksToImpact > 0 ? approach(strike.ticksToImpact) : weights.body;
        let stepX = solved.stepX * walked;
        let stepZ = solved.stepZ * walked;
        let leanDelta = solved.leanDelta * weights.body;
        if (!fresh) {
          const ticks = Math.max(1, dtSec * 60);
          const leanSlide = frame.visualMode === 'premium-v1' ? 0.025 : MAX_LEAN_SLIDE_RAD_PER_TICK;
          const slide = meeting ? strike.ticksToImpact > 0 ? .16 : MEETING_SLIDE_M_PER_TICK : MAX_STEP_SLIDE_M_PER_TICK;
          stepX = towards(memory.drawnX, stepX, slide * ticks);
          stepZ = towards(memory.drawnZ, stepZ, slide * ticks);
          leanDelta = towards(memory.drawnLean, leanDelta, leanSlide * ticks);
        }
        this.reachMemory.set(actor.id, {
          key: memoryKey, elapsedSec: options.elapsedSec,
          stepX: solved.stepX, stepZ: solved.stepZ, leanDelta: solved.leanDelta,
          drawnX: stepX, drawnZ: stepZ, drawnLean: leanDelta,
        });
        leanRad = baseLean + leanDelta;
        racketRotation += leanDelta;
        foot = projectCourtToStage(pos.x + stepX, pos.jumpY, pos.z + stepZ, stage, framing);
        ground = projectCourtToStage(pos.x + stepX, 0, pos.z + stepZ, stage, framing);
        floorZ = pos.z + stepZ;
        reachTarget = { screen: targetScreen, min: bounds.wrist?.min ?? -bounds.wristRad, max: bounds.wrist?.max ?? bounds.wristRad, weight: weights.racket };
        // The racket face meets the ball from the striker's side of it: the near
        // team strikes from the camera side, the far team from the far side.
        const faceZ = strike.z + (actor.team === 'near' ? 1 : -1) * RACKET_FACE_DEPTH_M;
        racketWorldZ = floorZ + (faceZ - floorZ) * weights.racket;
        reachWeight = weights.racket;
      }
    }
    // When a reach ends abruptly (a missed ball, an interrupted stroke), the drawn feet
    // slide back to the recorded position at the bounded rate instead of snapping.
    if (!reachActive) {
      const memory = this.reachMemory.get(actor.id);
      const dtSec = memory ? options.elapsedSec - memory.elapsedSec : Number.NaN;
      const walk = meeting && !strike && actor.kinematics?.coming ? approach(actor.kinematics.coming.ticksToImpact) : 0;
      const pending = memory && Math.abs(memory.drawnX) + Math.abs(memory.drawnZ) + Math.abs(memory.drawnLean) > 1e-4;
      if (memory && (pending || walk > 0) && actor.position.mode === 'world-3d' && dtSec >= 0 && dtSec <= REACH_MEMORY_GAP_SEC) {
        const pos = actor.position;
        const ticks = Math.max(1, dtSec * 60);
        const leanSlide = frame.visualMode === 'premium-v1' ? 0.025 : MAX_LEAN_SLIDE_RAD_PER_TICK;
        const slide = actor.kinematics?.legs ? MEETING_SLIDE_M_PER_TICK : MAX_STEP_SLIDE_M_PER_TICK;
        const stepX = towards(memory.drawnX, meeting ? meeting.stepX * walk : 0, slide * ticks);
        const stepZ = towards(memory.drawnZ, meeting ? meeting.stepZ * walk : 0, slide * ticks);
        const leanDelta = towards(memory.drawnLean, 0, leanSlide * ticks);
        this.reachMemory.set(actor.id, { ...memory, elapsedSec: options.elapsedSec, ...(meeting ? { key: `${frame.pointIndex}:meeting`, stepX: meeting.stepX, stepZ: meeting.stepZ, leanDelta: 0 } : {}), drawnX: stepX, drawnZ: stepZ, drawnLean: leanDelta });
        leanRad = baseLean + leanDelta;
        racketRotation += leanDelta;
        foot = projectCourtToStage(pos.x + stepX, pos.jumpY, pos.z + stepZ, stage, framing);
        ground = projectCourtToStage(pos.x + stepX, 0, pos.z + stepZ, stage, framing);
        floorZ = pos.z + stepZ;
        racketWorldZ = floorZ;
      } else if (meeting && walk > 0) {
        this.reachMemory.set(actor.id, { key: `${frame.pointIndex}:meeting`, elapsedSec: options.elapsedSec, stepX: meeting.stepX, stepZ: meeting.stepZ, leanDelta: 0, drawnX: 0, drawnZ: 0, drawnLean: 0 });
      } else {
        // The stroke's reach has fully released; the next stroke starts fresh.
        this.reachMemory.delete(actor.id);
      }
    }

    // Sprite geometry at the drawn feet.
    if (actor.kinematics?.legs) { const drawn = this.reachMemory.get(actor.id); options.spectacle?.stepped(actor.id, drawn?.drawnX ?? 0, drawn?.drawnZ ?? 0); }
    const drawScale = drawScaleAt(foot.scale);
    const k = foot.scale / Math.max(1e-6, recordedFoot.scale);
    const drawW = sprite.width * drawScale;
    const drawH = sprite.height * drawScale * readyHeight;
    const localDrawX = localDrawX0 * k;
    const bendPx = meeting && strike ? meeting.bend * drawH * reachWeight : 0;
    const localDrawY = localDrawY0 * k + bendPx;
    let localHandX = localHandX0 * k;
    let localHandY = localHandY0 * k + bendPx;
    // Career World: the body and the racket travel between two painted poses. At contact nothing is blended.
    const blend = actor.kinematics?.legs && !options.reducedMotion ? this.poseBlend.begin(actor.id, sprite, options.elapsedSec, 1 - reachWeight) : undefined;
    const anchoredTransition = isPreparedGrip(sprite) || Boolean(blend && isPreparedGrip(blend.sprite));
    if (blend && !anchoredTransition) { localHandX += (blend.handX * foot.scale - localHandX) * blend.weight; localHandY += (blend.handY * foot.scale - localHandY) * blend.weight; }
    const cosL = Math.cos(leanRad);
    const sinL = Math.sin(leanRad);
    const handScreenX = foot.x + localHandX * cosL - localHandY * sinL;
    const handScreenY = foot.y + localHandX * sinL + localHandY * cosL;
    const racketHeightPx = racketHeightPx0 * k;
    const racketScale = racketScale0 * k;
    const sxLocal = sxLocal0 * k;
    const syLocal = syLocal0 * k;

    // Wrist: aim the current pose's racket at the strike target within the bound.
    if (reachTarget && reachTarget.weight > 0) {
      const wanted =
        Math.atan2(reachTarget.screen.y - handScreenY, reachTarget.screen.x - handScreenX) -
        Math.atan2(syLocal, sxLocal);
      const diff = normalizeAngleDelta(wanted - racketRotation);
      // A pose other than the one at contact has its own arm, so its own limits.
      const own = meeting && sprite !== meeting.sprite ? wristRange(sprite) : reachTarget;
      racketRotation += Math.max(own.min, Math.min(own.max, diff)) * reachTarget.weight;
    }

    if (blend) racketRotation += normalizeAngleDelta(blend.rotation - racketRotation) * blend.weight;
    if (actor.kinematics?.legs) this.poseBlend.end(actor.id, localHandX / foot.scale, localHandY / foot.scale, racketRotation);

    const impact = frame.contact?.actorId === actor.id ? frame.contact.kernelContact : undefined;
    const overheadWindow = authoredSmash && frame.source === 'live-practice';

    // Frames without a strike target keep the original rotation-only registration
    // around the drawn hand near impact.
    if (
      reachWeight === 0 &&
      !strike &&
      live &&
      isStroke &&
      (frame.activeActorId === actor.id || overheadWindow) &&
      frame.ball.visible &&
      !frame.isHoldingPoint
    ) {
      const target = impact ? projectCourtToStage(impact.x, impact.y, impact.z, stage, framing) : ballScreen;
      const p = Math.max(0, Math.min(1, actor.actionProgress));
      const cp = sequence.contactProgress;
      const distFromContact = Math.abs(p - cp);
      if (distFromContact < 0.22) {
        const vx = target.x - handScreenX;
        const vy = target.y - handScreenY;
        const sweetLen = Math.hypot(sxLocal, syLocal);
        const ballDist = Math.hypot(vx, vy);
        if (ballDist > 2 && ballDist < sweetLen * 1.95 && (!overheadWindow || vy < 0)) {
          const desiredAngle = Math.atan2(vy, vx) - Math.atan2(syLocal, sxLocal);
          const diff = normalizeAngleDelta(desiredAngle - racketRotation);
          const blend = Math.max(0, 1 - distFromContact / 0.22);
          const bound = overheadWindow ? 1.22 : 0.46;
          const clampedAdjust = Math.max(-bound, Math.min(bound, diff));
          racketRotation += clampedAdjust * blend;
        }
      }
    }

    // Only the opted-in court presentation and a confirmed stroke may settle
    // toward ready. During the registered reach window, even follow-through
    // keeps the original face and contact geometry.
    if (frame.continuousPresentation && frame.visualMode === 'premium-v1' &&
        frame.source === 'live-practice' && !options.reducedMotion && !frame.isHoldingPoint &&
        isStroke && strike && poseStatus === 'registered' && bank.ready.frames[0]) {
      racketRotation = readyFollowThrough({
        rotation: racketRotation,
        readyRotation: bank.ready.frames[0].racketAngle + leanRad,
        progress: actor.actionProgress,
        contactProgress: sequence.contactProgress,
        ticksToImpact: strike.ticksToImpact,
        madeContact: strike.madeContact,
        reachWeight,
      });
    }

    if (frame.visualMode === 'premium-v1' && live && !options.reducedMotion) {
      const prev = this.racketAngleMemory.get(actor.id);
      const dtSec = prev ? options.elapsedSec - prev.elapsedSec : Number.NaN;
      const continuous = prev && prev.pointIndex === frame.pointIndex && dtSec >= 0 && dtSec <= REACH_MEMORY_GAP_SEC;
      const exactContact = frame.contact?.actorId === actor.id && frame.contact.isStrikeEvent;
      if (continuous && !exactContact && reachWeight < 0.25) {
        const ticks = Math.max(1, dtSec * 60);
        const delta = normalizeAngleDelta(racketRotation - prev.angle);
        const maxStep = 0.28 * ticks;
        racketRotation = prev.angle + Math.max(-maxStep, Math.min(maxStep, delta));
      }
      this.racketAngleMemory.set(actor.id, { pointIndex: frame.pointIndex, elapsedSec: options.elapsedSec, angle: racketRotation });
    }

    const cosR = Math.cos(racketRotation);
    const sinR = Math.sin(racketRotation);
    const sweetSpotX = handScreenX + sxLocal * cosR - syLocal * sinR;
    const sweetSpotY = handScreenY + sxLocal * sinR + syLocal * cosR;

    this.actorMetricsMap.set(actor.id, {
      actor,
      foot,
      sweetSpotX,
      sweetSpotY,
      gripX: handScreenX, gripY: handScreenY, frameIndex: frameIdx,
      poseStatus,
    });

    const depth = this.floorDepthKey(actor, foot, floorZ, stage, framing);
    const racketDepth = Number.isFinite(racketWorldZ)
      ? projectCourtToStage(0, 0, racketWorldZ, stage, framing).depthT
      : depth;

    // The body rises a little in mid-step; the feet stay on the court.
    const legs = actor.kinematics?.legs, at = actor.position;
    const place = (step: FootOffset) => {
      const p = at.mode === 'world-3d' ? projectCourtToStage(at.x + step.x, at.jumpY + step.lift, at.z + step.z, stage, framing) : recordedFoot;
      return { x: p.x - recordedFoot.x, y: p.y - recordedFoot.y + strideBob * readyHeight - bendPx };
    };
    const feet = legs && !options.reducedMotion ? { left: place(legs.left), right: place(legs.right) } : undefined;

    return {
      actor,
      foot,
      ...(feet ? { feet } : {}),
      ...(blend ? { blend } : {}),
      ground,
      depth,
      racketDepth,
      reachWeight,
      sprite,
      drawW,
      drawH,
      localDrawX,
      localDrawY,
      leanRad,
      handX: handScreenX,
      handY: handScreenY,
      racketRotation,
      racketSprite,
      racketScale,
      racketHeightPx,
      sweetSpotX,
      sweetSpotY,
      isStroke,
      racketFirst: sprite.racketBehind && (!isStroke || authoredSmash),
      // A rival with a sheet of their own keeps it, in the colours of the portrait.
      castProfile: castProfile ?? (!regionalBank && !actor.isHero && actor.team === 'far' && careerWorldPage()
        ? withCourtLook(resolveCastVisualProfile(actor.displayName, 'far', actor.id), actor.displayName) : undefined),
    };
  }

  /** Camera-relative depth key for a floor position: larger is closer to the camera. */
  private floorDepthKey(
    actor: PresentationActorState,
    foot: ProjectedPoint,
    floorZ: number,
    stage: StageRect,
    framing: CourtFramingMode,
  ): number {
    if (actor.position.mode === 'world-3d' && Number.isFinite(floorZ)) {
      return projectCourtToStage(0, 0, floorZ, stage, framing).depthT;
    }
    return foot.depthT;
  }

  private ballDepthKey(frame: MatchRenderFrame, stage: StageRect, framing: CourtFramingMode): number {
    const pos = frame.ball.position;
    if (pos.mode === 'world-3d') return projectCourtToStage(0, 0, pos.z, stage, framing).depthT;
    const floor = projectNativeLogicalToStage(
      pos.shadowX ?? pos.x,
      pos.shadowY ?? pos.y,
      stage,
      framing,
    );
    return floor.depthT;
  }

  private netDepthKey(frame: MatchRenderFrame, stage: StageRect, framing: CourtFramingMode): number {
    if (frame.ball.position.mode === 'native-300x330') {
      return projectNativeLogicalToStage(150, NATIVE_COURT_SPEC.netY, stage, framing).depthT;
    }
    return projectCourtToStage(0, 0, 0, stage, framing).depthT;
  }

  /**
   * Draws athletes, the ball, the net and impact effects farthest first, by camera
   * depth (world z). The ball keeps its own depth against every body. While it is
   * engaged with a striker's racket, the racket face is a separate layer:
   *  - ball between the body and the face: body, ball, racket;
   *  - ball behind the body: ball first, and where the racket face covers it, a
   *    faint ball shows through the perforated face only (clipped to the face).
   */
  private renderDepthSorted(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    layouts: readonly AthleteLayout[],
    ballScreen: ProjectedPoint,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
    ballContrast: boolean,
    groundOnsetContrast: boolean,
    protectedStriker?: string,
  ): void {
    type Item = { key: number; order: number; draw: () => void };
    const items: Item[] = [];
    const netKey = this.netDepthKey(frame, stage, framing);
    items.push({ key: netKey, order: 1, draw: () => this.renderForegroundNetOverlay(ctx, stage, framing, frame.visualMode === 'premium-v1', frame.ordinaryCourtFx ? frame.venue : undefined, frame.ordinaryCourtFx ? frame.observedCourtMark : undefined, options.reducedMotion) });

    const drawBall = () => this.renderBallAndTrail(ctx, frame, ballScreen, stage, framing, options, ballContrast, groundOnsetContrast);
    let between: AthleteLayout | null = null;
    let ghostOver: AthleteLayout | null = null;
    let screened = false;
    if (frame.ball.visible) {
      const ballKey = this.ballDepthKey(frame, stage, framing);
      if (frame.depthSortedFlight && (frame.ball.opacity ?? 1) > 0.02) {
        const trail = frame.ball.trail;
        const count = this.trailSegmentCount(frame, options);
        // Paint each recorded segment at its own depth. When a sample pair
        // straddles the net, place each half on its own side of the overlay.
        let guideDistance = 0;
        for (let i = 0; i < count; i++) {
          const a = trail[i]!;
          const b = trail[i + 1]!;
          if (a.mode !== 'world-3d' || b.mode !== 'world-3d') continue;
          const frac = 1 - i / count;
          const start = projectCourtToStage(a.x, a.y, a.z, stage, framing);
          const end = projectCourtToStage(b.x, b.y, b.z, stage, framing);
          const crossing = splitFlightAtNet(a, b);
          const widthScale = start.scale;
          const add = (from: ProjectedPoint, to: ProjectedPoint) => {
            const phase = guideDistance;
            if (frame.projectedFlightGuide) guideDistance += Math.hypot(to.x - from.x, to.y - from.y);
            // A wide coloured trail never covers the ball itself: next to it, on the same side of the net, it is painted first.
            const depth = (from.depthT + to.depthT) / 2, beside = frame.trailWeight !== undefined && i < 3 && !crossing;
            items.push({ key: beside ? Math.min(depth, ballKey) : depth, order: 0.5,
              draw: () => this.renderTrailStroke(ctx, frame, from, to, frac, widthScale, phase, options.reducedMotion) });
          };
          if (crossing) {
            const net = projectCourtToStage(crossing.x, crossing.y, 0, stage, framing);
            add(start, net);
            add(net, end);
          } else add(start, end);
        }
      }
      const ballRadius = ballRadiusPx(frame, stage, ballScreen);
      // A static split outline helps track a screened ball. Keep the opaque
      // core and the trail at their true depth; never project them over a body.
      screened = Boolean((frame.clearBall || frame.enhancedCourtFeel) && layouts.some(l => ballKey < l.depth &&
        (frame.continuousPresentation ? inBodyScreenEnvelope(l, ballScreen) :
          Math.abs(ballScreen.x - l.foot.x) < l.drawH * 0.25 &&
          ballScreen.y >= l.foot.y + l.localDrawY && ballScreen.y <= l.foot.y)));
      for (const l of layouts) {
        if (l.reachWeight <= 0 || between || ghostOver) continue;
        const nearFace =
          Math.hypot(ballScreen.x - l.sweetSpotX, ballScreen.y - l.sweetSpotY) < l.racketHeightPx * 0.9;
        if (!nearFace) continue;
        if (ballKey > l.depth && ballKey < l.racketDepth && !l.racketFirst) between = l;
        else if (ballKey < l.depth && this.faceCovers(l, ballScreen, ballRadius)) ghostOver = l;
      }
      if (!between) items.push({ key: ballKey, order: 2, draw: drawBall });
    }

    if (frame.impactBurst) {
      const b = frame.impactBurst;
      items.push({
        key: projectCourtToStage(0, 0, b.z, stage, framing).depthT + DEPTH_EPSILON,
        order: 3,
        draw: () => this.renderImpactBurst(ctx, frame, stage, framing, options),
      });
    }

    for (const l of layouts) {
      items.push({
        key: l.depth,
        order: 0,
        draw: () => {
          this.drawAthleteLayout(ctx, l, options, between === l ? drawBall : undefined, Boolean(frame.wave1Readability));
          const localContact = protectedStriker === l.actor.id;
          if (ghostOver === l || (localContact && between === l &&
              this.faceCovers(l, ballScreen, ballRadiusPx(frame, stage, ballScreen)))) {
            this.renderBallThroughFace(ctx, frame, ballScreen, stage, l, localContact);
          }
        },
      });
    }

    items.sort((a, b) => a.key - b.key || a.order - b.order);
    for (const item of items) item.draw();
    if (screened) {
      const radius = ballRadiusPx(frame, stage, ballScreen) + 1.3;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const start of [0, Math.PI]) {
        ctx.moveTo(ballScreen.x + radius * Math.cos(start - 0.85), ballScreen.y + radius * Math.sin(start - 0.85));
        ctx.arc(ballScreen.x, ballScreen.y, radius, start - 0.85, start + 0.85);
      }
      ctx.strokeStyle = '#101822';
      ctx.lineWidth = frame.enhancedCourtFeel ? 3.4 : 2.6;
      ctx.stroke();
      ctx.strokeStyle = frame.enhancedCourtFeel ? '#f0fb70' : '#e6f43c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Racket head as an ellipse around the sweet spot, aligned with the handle (stage pixels). */
  private faceEllipse(l: AthleteLayout): { x: number; y: number; along: number; across: number; angle: number } {
    return {
      x: l.sweetSpotX,
      y: l.sweetSpotY,
      along: l.racketHeightPx * 0.26,
      across: l.racketHeightPx * 0.2,
      angle: Math.atan2(l.sweetSpotY - l.handY, l.sweetSpotX - l.handX),
    };
  }

  private faceCovers(l: AthleteLayout, bp: ProjectedPoint, radius: number): boolean {
    const e = this.faceEllipse(l);
    const dx = bp.x - e.x;
    const dy = bp.y - e.y;
    const c = Math.cos(-e.angle);
    const s = Math.sin(-e.angle);
    const u = dx * c - dy * s;
    const v = dx * s + dy * c;
    return (u / (e.along + radius)) ** 2 + (v / (e.across + radius)) ** 2 <= 1;
  }

  /**
   * A padel face is solid with holes. When the striker's racket face covers a ball
   * that is behind it at contact, keep a faint ball visible through the face only,
   * so contact never reads as the ball vanishing. The ball is never drawn over the body.
   */
  private renderBallThroughFace(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    bp: ProjectedPoint,
    stage: StageRect,
    l: AthleteLayout,
    localContact: boolean,
  ): void {
    const radius = ballRadiusPx(frame, stage, bp);
    const e = this.faceEllipse(l);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.along, e.across, e.angle, 0, Math.PI * 2);
    ctx.clip();
    const ballAlpha = frame.ball.opacity ?? 1;
    if (localContact) {
      // Preserve figure-ground ball separation against the striker's racket face at
      // contact without changing ball coordinates, silhouette size, or body occlusion.
      ctx.globalAlpha = 0.92 * ballAlpha;
      ctx.fillStyle = '#151c27';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, radius + ballRimWidth(frame, false, radius), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.96 * ballAlpha;
      ctx.fillStyle = '#e6f43c';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9 * ballAlpha;
      ctx.fillStyle = '#effa5c';
      ctx.beginPath();
      ctx.arc(bp.x - radius * 0.24, bp.y - radius * 0.24, radius * 0.36, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.5 * ballAlpha;
      ctx.fillStyle = '#e6f43c';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, radius * 0.86, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAthleteLayout(
    ctx: CanvasRenderingContext2D,
    l: AthleteLayout,
    options: RendererOptions,
    /** Drawn between the body and the racket (a ball between the two). */
    between?: () => void,
    wave1Readability = false,
  ): void {
    const { actor, foot, sprite } = l;
    const fist = l.drawH / sprite.heightScale * .036;
    const drawRacket = () => {
      ctx.save();
      ctx.translate(l.handX, l.handY);
      ctx.rotate(l.racketRotation);

      // Subtle restrained speed arc right at impact peak (off in reduced motion)
      if (
        !wave1Readability && !options.reducedMotion &&
        l.isStroke &&
        actor.actionProgress > 0.34 &&
        actor.actionProgress < 0.58
      ) {
        const smearAlpha =
          Math.sin(((actor.actionProgress - 0.34) / 0.24) * Math.PI) *
          (actor.action === 'smash' || actor.action === 'bandeja' ? 0.28 : 0.16);
        ctx.strokeStyle =
          actor.action === 'smash' || actor.action === 'bandeja'
            ? `rgba(251, 191, 36, ${smearAlpha})`
            : actor.action === 'glass_recover_fh' || actor.action === 'glass_recover_bh'
              ? `rgba(89, 189, 209, ${smearAlpha})`
              : `rgba(226, 240, 250, ${smearAlpha})`;
        ctx.lineWidth = Math.max(1.2, 2.4 * foot.scale);
        ctx.beginPath();
        ctx.arc(0, -l.racketHeightPx * 0.56, l.racketHeightPx * 0.32, -Math.PI * 0.68, -Math.PI * 0.32);
        ctx.stroke();
      }

      // The handle ends inside the fist instead of lying over the wrist.
      if (options.spectacle) { ctx.beginPath(); ctx.rect(-l.racketHeightPx, -l.racketHeightPx * 1.2, l.racketHeightPx * 2, l.racketHeightPx * 1.2 + fist * .55); ctx.clip(); }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        l.racketSprite.canvas,
        -l.racketSprite.anchorX * l.racketScale,
        -l.racketSprite.anchorY * l.racketScale,
        l.racketSprite.width * l.racketScale,
        l.racketSprite.height * l.racketScale,
      );
      ctx.restore();
    };

    const drawBody = () => {
      ctx.save();
      ctx.translate(foot.x, foot.y);
      if (l.leanRad !== 0) ctx.rotate(l.leanRad);
      ctx.imageSmoothingEnabled = false;
      const step = actor.kinematics?.shuffleStep;
      const heroTint = heroKitTint(actor);
      const dressed = (from: ProcessedSprite): ProcessedSprite => {
        let base = l.castProfile ? { ...from, canvas: getCastTintedSprite(this.castTintSprites, from, l.castProfile) } : from;
        if (heroTint) {
          const canvas = getCastTintedSprite(this.castTintSprites, from, heroTint);
          if (canvas !== from.canvas) {
            // Reuse the same tinted sprite identity so the existing shuffle cache stays hot.
            base = this.heroTintedBodies.get(canvas) ?? { ...from, canvas };
            this.heroTintedBodies.set(canvas, base);
          }
        }
        return actor.isHero ? courtHeroSprite(from, base, actor.heroLook) : base;
      };
      const baseSprite = dressed(sprite);
      const body = actor.action === 'ready' && step && !options.reducedMotion
        ? shuffleSprite(this.shuffleSprites, baseSprite, step) : baseSprite.canvas;
      if (l.feet) drawStepping(ctx, baseSprite, l.localDrawX, l.localDrawY, l.drawW, l.drawH, l.feet);
      else ctx.drawImage(body, l.localDrawX, l.localDrawY, l.drawW, l.drawH);
      const headwear=actor.isHero&&actor.identity==='alex'?equippedHeadwear(actor.equipment.rawNative?.wristband):undefined;
      const visibleHeadwear=headwear&&!headwearHidden()?headwear:undefined;
      if(actor.isHero&&headwearTestActive()){
        const drawn=visibleHeadwear&&drawCourtHeadwear(ctx,visibleHeadwear,sprite,l.localDrawX,l.localDrawY,l.drawW,l.drawH,ART_TEST_BUILD?equippedVisualLevel(actor.equipment,'wristband'):1);
        const id=drawn?visibleHeadwear?.id:undefined;
        if(ctx.canvas.dataset.headwearId!==id){if(id)ctx.canvas.dataset.headwearId=id;else delete ctx.canvas.dataset.headwearId;}
      }
      if (l.blend?.ghost && l.feet) {
        const from = l.blend.sprite, size = (l.drawH / sprite.height) / sprite.heightScale * sprite.height * from.heightScale / from.height;
        ctx.globalAlpha *= l.blend.ghost;
        ctx.drawImage(dressed(from).canvas, -from.anchorX * size, l.localDrawY + l.drawH - from.height * size, from.width * size, from.height * size);
        if(visibleHeadwear)drawCourtHeadwear(ctx,visibleHeadwear,from,-from.anchorX*size,l.localDrawY+l.drawH-from.height*size,from.width*size,from.height*size,ART_TEST_BUILD?equippedVisualLevel(actor.equipment,'wristband'):1);
      }
      ctx.restore();
    };

    const drawGripFingers = () => {
      // Career World: the painted fist itself closes over the handle. Between two poses it is on its way, so the plain fingers stand in.
      if (options.spectacle && (!l.blend || isPreparedGrip(sprite) || isPreparedGrip(l.blend.sprite))) {
        ctx.save();
        ctx.beginPath(); ctx.arc(l.handX, l.handY, fist, 0, Math.PI * 2); ctx.clip();
        drawBody();
        ctx.restore();
        return;
      }
      if (!sprite.drawGripOverlay) return;
      const r = Math.max(1.4, 2.1 * foot.scale);
      ctx.save();
      ctx.fillStyle = (actor.isHero ? courtFingers(actor.heroLook) : undefined) ?? (actor.identity === 'mateo' ? '#b87446' : '#cf8c5a');
      ctx.strokeStyle = 'rgba(27, 29, 36, 0.72)';
      ctx.lineWidth = Math.max(0.6, 0.75 * foot.scale);
      ctx.beginPath();
      ctx.arc(l.handX, l.handY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    if (l.racketFirst) {
      drawRacket();
      drawBody();
    } else {
      drawBody();
      between?.();
      drawRacket();
      drawGripFingers();
    }
  }

  /** Isolated A633: clean lateral ground reach span at exact authoritative `reachOf(alex)`.
   * Intentionally separated from preparation (which lives on Alex's nameplate clear of legs/joystick). */
  private renderA633ReachFootprint(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    reach: A633ReachVisual,
    stage: StageRect,
    framing: CourtFramingMode,
  ): void {
    const hero = frame.actors.find(actor => actor.id === 'alex' && actor.isHero);
    if (!hero || hero.position.mode !== 'world-3d') return;
    const { x, z } = hero.position;
    const leftEdgeX = Math.max(-COURT_WORLD.HALF_W, x - reach.groundReach);
    const rightEdgeX = Math.min(COURT_WORLD.HALF_W, x + reach.groundReach);
    const leftPt = projectCourtToStage(leftEdgeX, 0, z, stage, framing);
    const rightPt = projectCourtToStage(rightEdgeX, 0, z, stage, framing);
    const committed = reach.phase === 'committed';

    ctx.save();
    // 1. Faint dashed lateral reach baseline connecting left and right reach edges
    ctx.strokeStyle = committed ? 'rgba(255, 247, 214, 0.56)' : 'rgba(220, 240, 250, 0.36)';
    ctx.lineWidth = Math.max(1, 1.2 * leftPt.scale);
    ctx.setLineDash([Math.max(3, 4 * leftPt.scale), Math.max(3, 3.5 * leftPt.scale)]);
    ctx.beginPath();
    ctx.moveTo(leftPt.x, leftPt.y);
    ctx.lineTo(rightPt.x, rightPt.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Crisp angled corner-bracket ticks at both lateral reach edges (clamped to court sidewalls)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const sign of [-1, 1] as const) {
      const edge = x + sign * reach.groundReach;
      if (Math.abs(edge) > COURT_WORLD.HALF_W) continue;
      const front = projectCourtToStage(edge, 0, z - 0.24, stage, framing);
      const back = projectCourtToStage(edge, 0, z + 0.24, stage, framing);
      const inward = projectCourtToStage(edge - sign * 0.22, 0, z - 0.24, stage, framing);
      const inwardBack = projectCourtToStage(edge - sign * 0.22, 0, z + 0.24, stage, framing);
      // Dark contrast backing so the bracket pops cleanly over blue turf
      ctx.strokeStyle = 'rgba(10, 22, 34, 0.72)';
      ctx.lineWidth = Math.max(2.6, 3.2 * front.scale);
      ctx.beginPath();
      ctx.moveTo(inward.x, inward.y);
      ctx.lineTo(front.x, front.y);
      ctx.lineTo(back.x, back.y);
      ctx.lineTo(inwardBack.x, inwardBack.y);
      ctx.stroke();

      ctx.strokeStyle = committed ? '#fff7d6' : 'rgba(244, 248, 252, 0.92)';
      ctx.lineWidth = Math.max(1.3, 1.65 * front.scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Brief understated collapsing neutral ring on the turf confirming a cancelled aim. */
  private renderA633CancelPulse(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    progress: number,
    stage: StageRect,
    framing: CourtFramingMode,
  ): void {
    const hero = frame.actors.find(actor => actor.id === 'alex' && actor.isHero);
    if (!hero || hero.position.mode !== 'world-3d') return;
    const center = projectCourtToStage(hero.position.x, 0, hero.position.z, stage, framing);
    const shrink = 1 - progress * 0.55;
    const rx = Math.max(8, 24 * center.scale * shrink);
    const ry = rx * 0.36;
    ctx.save();
    ctx.strokeStyle = 'rgba(216, 232, 242, 0.85)';
    ctx.globalAlpha = Math.max(0, (1 - progress) * 0.72);
    ctx.lineWidth = Math.max(1.1, 1.6 * center.scale);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.ellipse(center.x, center.y + 1.2, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private renderAimPreview(
    ctx: CanvasRenderingContext2D,
    aim: NonNullable<MatchRenderFrame['aimPreview']>,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
  ): void {
    if (aim.rangeOnly && !aim.targetOnly) {
      renderAimDirection(ctx, aim, stage, framing);
      if (aim.spread) renderLandingZone(ctx, aim, aim.spread, stage, framing, Boolean(options.highContrastCourt));
      return;
    }
    const dest = projectCourtToStage(aim.target.x, 0, aim.target.z, stage, framing);
    ctx.save();

    // 1. Intended landing target zone: outer soft dispersion halo (honest uncertainty, never a guaranteed laser dot)
    //    + crisp inner crosshair ellipse. Readable in both normal and reduced-motion modes.
    if (aim.spread) renderAimSpread(ctx, aim, aim.spread, stage, framing, Boolean(options.highContrastCourt));
    const outerRx = aim.careerServiceTarget ? Math.max(9,18 * dest.scale) : 18 * dest.scale;
    const outerRy = outerRx * 0.38;
    if (!aim.spread) {
      ctx.fillStyle = aim.color;
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.ellipse(dest.x, dest.y, outerRx, outerRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.48;
      ctx.lineWidth = Math.max(1, 1.2 * dest.scale);
      ctx.setLineDash([Math.max(2, 3 * dest.scale), Math.max(2, 2.5 * dest.scale)]);
      ctx.beginPath();
      ctx.ellipse(dest.x, dest.y, outerRx, outerRy, 0, 0, Math.PI * 2);
      ctx.strokeStyle = aim.color;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = aim.color;

    const innerRx = aim.careerServiceTarget ? Math.max(5,8.5 * dest.scale) : 8.5 * dest.scale;
    const innerRy = innerRx * 0.38;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = Math.max(1.2, 1.75 * dest.scale);
    ctx.beginPath();
    ctx.ellipse(dest.x, dest.y, innerRx, innerRy, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp center pip + 4 subtle reticle ticks
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.ellipse(dest.x, dest.y, Math.max(1.5, 2.1 * dest.scale), Math.max(0.7, 1.0 * dest.scale), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = aim.color;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(1, 1.3 * dest.scale);
    const tickIn = 1.15;
    const tickOut = 1.55;
    for (const [cx, cy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(dest.x + cx * innerRx * tickIn, dest.y + cy * innerRy * tickIn);
      ctx.lineTo(dest.x + cx * innerRx * tickOut, dest.y + cy * innerRy * tickOut);
      ctx.stroke();
    }

    if (aim.targetOnly) { ctx.restore(); return; }

    // 2. Dotted schematic arc to the intended landing target.
    //    Spaced dots remain visually unmistakable from the solid tapered actual ball trail.
    const steps = 10;
    const phaseShift = options.reducedMotion ? 0 : (options.elapsedSec * 1.4) % 1;
    for (let i = 1; i < steps; i++) {
      const t = Math.min(0.96, (i + phaseShift * 0.6) / steps);
      const wx = aim.origin.x + (aim.target.x - aim.origin.x) * t;
      const wz = aim.origin.z + (aim.target.z - aim.origin.z) * t;
      // Parabolic arc starting at strike height, peaking at apexY near mid-flight, landing at y=0.
      const baseLine = aim.origin.y * (1 - t);
      const hump = 4 * t * (1 - t) * Math.max(0.4, aim.apexY - aim.origin.y * 0.5);
      const wy = Math.max(0, baseLine + hump);
      const p = projectCourtToStage(wx, wy, wz, stage, framing);
      const dotR = Math.max(1.3, (2.3 - t * 0.6) * p.scale);
      ctx.fillStyle = '#0c1622';
      ctx.globalAlpha = 0.35 * (1 - t * 0.25);
      ctx.beginPath();
      ctx.arc(p.x, p.y, dotR + 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = aim.color;
      ctx.globalAlpha = 0.86 * (1 - t * 0.22);
      ctx.beginPath();
      ctx.arc(p.x, p.y, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderReadyServiceBox(
    ctx: CanvasRenderingContext2D,
    serve: NonNullable<MatchRenderFrame['readyServeBox']>,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
  ): void {
    const corners = serviceBoxCorners(serve).map((pt) =>
      projectCourtToStage(pt.x, 0, pt.z, stage, framing),
    );
    const [c0, c1, c2, c3] = corners;
    if (!c0 || !c1 || !c2 || !c3) return;
    const nearServes = serve.server === 'alex' || serve.server === 'mateo';
    const pulse = options.reducedMotion ? 0 : Math.sin(options.elapsedSec * 3.1) * 0.025;
    const fillRgb = nearServes ? '150, 232, 214' : '255, 224, 158';
    const strokeRgb = nearServes ? '176, 244, 226' : '255, 226, 166';
    const secondAttempt = serve.attempt === 2;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(c0.x, c0.y);
    ctx.lineTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.lineTo(c3.x, c3.y);
    ctx.closePath();
    ctx.fillStyle = `rgba(${fillRgb}, ${(serve.manualCareer ? 0.13 : secondAttempt ? 0.095 : 0.07) + pulse})`;
    ctx.fill();

    ctx.strokeStyle = `rgba(${strokeRgb}, ${(serve.manualCareer ? 0.88 : secondAttempt ? 0.54 : 0.42) + pulse * 1.5})`;
    ctx.lineWidth = Math.max(serve.manualCareer ? 1.8 : 1.05, 1.35 * ((c0.scale + c2.scale) * 0.5));
    ctx.setLineDash([4.5, 3.5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /**
   * Regional Clay Circuit outdoor architectural surround (frontierIndex === 1).
   * Paints strictly outside the calibrated blue playing court & glass enclosure
   * so turf contrast, white lines, glass rebounds, and ball visibility remain exact,
   * while carrying the stucco clubhouse, bell tower, cypresses, and terracotta clay
   * surround from Career & Matchday directly onto the court.
   */
  private renderRegionalClaySurround(
    ctx: CanvasRenderingContext2D,
    stage: StageRect,
    framing: CourtFramingMode,
  ): void {
    const fl = projectCourtToStage(-COURT_WORLD.HALF_W, 0, -COURT_WORLD.HALF_L, stage, framing);
    const fr = projectCourtToStage(COURT_WORLD.HALF_W, 0, -COURT_WORLD.HALF_L, stage, framing);
    const nl = projectCourtToStage(-COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
    const nr = projectCourtToStage(COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
    const flTop = projectCourtToStage(-COURT_WORLD.HALF_W, 4.0, -COURT_WORLD.HALF_L, stage, framing);
    const frTop = projectCourtToStage(COURT_WORLD.HALF_W, 4.0, -COURT_WORLD.HALF_L, stage, framing);
    const nlTop = projectCourtToStage(-COURT_WORLD.HALF_W, 3.0, COURT_WORLD.HALF_L, stage, framing);
    const nrTop = projectCourtToStage(COURT_WORLD.HALF_W, 3.0, COURT_WORLD.HALF_L, stage, framing);
    const horizonY = Math.min(flTop.y, frTop.y) + 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(stage.x, stage.y, stage.width, stage.height);
    ctx.clip();

    // 1. Soft sunlit plaster veil strictly inside the far-wall background band so indoor brick
    //    behind the far glass softens into warm sunlit stucco without touching the blue turf.
    const farGlassW = fr.x - fl.x;
    const farGlassH = Math.max(0, fl.y - horizonY);
    if (farGlassW > 0 && farGlassH > 0) {
      ctx.fillStyle = 'rgba(214, 186, 152, 0.28)';
      ctx.fillRect(fl.x, horizonY, farGlassW, farGlassH);
    }

    // 2. Exterior terracotta clay apron strictly outside the court enclosure (covers indoor lamps/brick margins)
    const clayGrad = ctx.createLinearGradient(0, horizonY, 0, stage.y + stage.height);
    clayGrad.addColorStop(0, '#ab5e3f');
    clayGrad.addColorStop(0.45, '#964d32');
    clayGrad.addColorStop(1, '#713823');
    ctx.fillStyle = clayGrad;

    // Left clay terrace (covers exterior left brick wall & hanging lamp)
    ctx.beginPath();
    ctx.moveTo(stage.x, horizonY);
    ctx.lineTo(flTop.x - 1, horizonY);
    ctx.lineTo(fl.x - 2, fl.y);
    ctx.lineTo(nl.x - 3, nl.y);
    ctx.lineTo(stage.x, stage.y + stage.height);
    ctx.closePath();
    ctx.fill();

    // Right clay terrace (covers exterior right brick wall & hanging lamp)
    ctx.beginPath();
    ctx.moveTo(stage.x + stage.width, horizonY);
    ctx.lineTo(frTop.x + 1, horizonY);
    ctx.lineTo(fr.x + 2, fr.y);
    ctx.lineTo(nr.x + 3, nr.y);
    ctx.lineTo(stage.x + stage.width, stage.y + stage.height);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit clay perspective strata & side glass/mesh rail accent
    ctx.strokeStyle = 'rgba(246, 206, 162, 0.22)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const ly = fl.y + (nl.y - fl.y) * t;
      const lx = fl.x + (nl.x - fl.x) * t;
      const rx = fr.x + (nr.x - fr.x) * t;
      ctx.beginPath();
      ctx.moveTo(stage.x, ly);
      ctx.lineTo(lx - 3, ly);
      ctx.moveTo(rx + 3, ly);
      ctx.lineTo(stage.x + stage.width, ly);
      ctx.stroke();
    }

    // Dark iron outdoor fence rails along left & right court edges
    ctx.strokeStyle = 'rgba(34, 42, 46, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(flTop.x - 1, flTop.y);
    ctx.lineTo(nlTop.x - 2, Math.min(nl.y, nlTop.y + 42));
    ctx.moveTo(frTop.x + 1, frTop.y);
    ctx.lineTo(nrTop.x + 2, Math.min(nr.y, nrTop.y + 42));
    ctx.stroke();

    // Crisp sunlit chalk trim along base of exterior clay walls
    ctx.strokeStyle = 'rgba(245, 212, 174, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fl.x - 2, fl.y);
    ctx.lineTo(nl.x - 3, nl.y);
    ctx.moveTo(fr.x + 2, fr.y);
    ctx.lineTo(nr.x + 3, nr.y);
    ctx.stroke();

    // Near clay apron below near court line
    const nearApronY = Math.max(nl.y, nr.y) + 1;
    if (nearApronY < stage.y + stage.height) {
      const nearGrad = ctx.createLinearGradient(0, nearApronY, 0, stage.y + stage.height);
      nearGrad.addColorStop(0, '#7c3d26');
      nearGrad.addColorStop(1, '#582919');
      ctx.fillStyle = nearGrad;
      ctx.fillRect(stage.x, nearApronY, stage.width, stage.y + stage.height - nearApronY);
    }

    // 3. Outdoor Mediterranean sky & Regional Clay stucco clubhouse above far glass
    const skyH = Math.max(24, horizonY - stage.y);
    const sky = ctx.createLinearGradient(0, stage.y, 0, horizonY);
    sky.addColorStop(0, '#325a80');
    sky.addColorStop(0.55, '#6e96b2');
    sky.addColorStop(1, '#e2c8a0');
    ctx.fillStyle = sky;
    ctx.fillRect(stage.x, stage.y, stage.width, skyH);

    // Distant rolling Tuscan olive hills
    ctx.fillStyle = '#4e6345';
    ctx.beginPath();
    ctx.moveTo(stage.x, horizonY);
    ctx.quadraticCurveTo(stage.x + stage.width * 0.28, horizonY - skyH * 0.28, stage.x + stage.width * 0.56, horizonY - skyH * 0.14);
    ctx.quadraticCurveTo(stage.x + stage.width * 0.82, horizonY - skyH * 0.26, stage.x + stage.width, horizonY - skyH * 0.08);
    ctx.lineTo(stage.x + stage.width, horizonY);
    ctx.closePath();
    ctx.fill();

    // Cream stucco clubhouse & terracotta roof behind far court
    const houseX = stage.x + stage.width * 0.24;
    const houseW = stage.width * 0.68;
    const houseH = Math.min(skyH * 0.44, 56);
    const houseY = horizonY - houseH;
    const roofH = Math.max(7, houseH * 0.26);

    ctx.fillStyle = '#d0c6b3';
    ctx.fillRect(houseX, houseY + roofH, houseW, houseH - roofH);
    ctx.fillStyle = '#96432d';
    ctx.beginPath();
    ctx.moveTo(houseX - 6, houseY + roofH);
    ctx.lineTo(houseX + 4, houseY);
    ctx.lineTo(houseX + houseW - 4, houseY);
    ctx.lineTo(houseX + houseW + 6, houseY + roofH);
    ctx.closePath();
    ctx.fill();

    // Dark green Mediterranean shuttered windows along clubhouse
    const winCount = 5;
    const winW = Math.max(7, houseW / 11);
    const winH = Math.max(7, (houseH - roofH) * 0.42);
    const winY = houseY + roofH + (houseH - roofH) * 0.22;
    ctx.fillStyle = '#264136';
    for (let i = 0; i < winCount; i++) {
      const wx = houseX + houseW * (0.1 + i * 0.19);
      ctx.fillRect(wx, winY, winW, winH);
    }

    // Iconic Regional Clay clock/bell tower on the left (matching club emblem & Matchday art)
    const towerW = Math.max(18, stage.width * 0.085);
    const towerH = Math.min(skyH * 0.72, 92);
    const towerX = stage.x + stage.width * 0.065;
    const towerY = horizonY - towerH;
    ctx.fillStyle = '#d9cfbc';
    ctx.fillRect(towerX, towerY + towerW * 0.45, towerW, towerH - towerW * 0.45);
    ctx.fillStyle = '#9e452e';
    ctx.beginPath();
    ctx.moveTo(towerX - 3, towerY + towerW * 0.48);
    ctx.lineTo(towerX + towerW * 0.5, towerY);
    ctx.lineTo(towerX + towerW + 3, towerY + towerW * 0.48);
    ctx.closePath();
    ctx.fill();
    // Bell arch & clock dial
    ctx.fillStyle = '#3b2b22';
    ctx.fillRect(towerX + towerW * 0.32, towerY + towerW * 0.62, towerW * 0.36, towerW * 0.42);
    ctx.fillStyle = '#f5ecd8';
    ctx.beginPath();
    ctx.arc(towerX + towerW * 0.5, towerY + towerW * 1.38, towerW * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Tall dark Tuscan cypress trees framing left & right of the court
    const cypresses: Array<[number, number, number]> = [
      [stage.x + stage.width * 0.19, horizonY, Math.min(skyH * 0.46, 52)],
      [stage.x + stage.width * 0.92, horizonY, Math.min(skyH * 0.44, 48)],
      [stage.x + stage.width * 0.03, horizonY + 8, Math.min(skyH * 0.34, 38)],
    ];
    for (const [cx, cy, ch] of cypresses) {
      const cw = ch * 0.24;
      ctx.fillStyle = '#203727';
      ctx.beginPath();
      ctx.moveTo(cx, cy - ch);
      ctx.quadraticCurveTo(cx + cw, cy - ch * 0.35, cx + cw * 0.5, cy);
      ctx.lineTo(cx - cw * 0.5, cy);
      ctx.quadraticCurveTo(cx - cw, cy - ch * 0.35, cx, cy - ch);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle bougainvillea rose clusters by the clubhouse wall
    ctx.fillStyle = 'rgba(186, 76, 118, 0.82)';
    for (const bx of [stage.x + stage.width * 0.24, stage.x + stage.width * 0.86]) {
      ctx.beginPath();
      ctx.arc(bx, horizonY - 5, 5, 0, Math.PI * 2);
      ctx.arc(bx + 5, horizonY - 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm terracotta wall coping right above the far glass
    ctx.fillStyle = '#86402a';
    ctx.fillRect(stage.x, horizonY - 2, stage.width, 3);
    ctx.restore();
  }

  /** Static club-wall pennants stay beyond the far glass silhouette.
   * The exact real opponent's portrait acts as venue poster artwork, not a
   * claim of a new authored motion bank. Generated pairs keep tournament art. */
  private renderLocalEventPennants(ctx:CanvasRenderingContext2D,stage:StageRect,framing:CourtFramingMode,palette:TournamentPennant,portraits?:readonly [string,string]):void {
    const left=projectCourtToStage(-COURT_WORLD.HALF_W,4,-COURT_WORLD.HALF_L,stage,framing);
    const right=projectCourtToStage(COURT_WORLD.HALF_W,4,-COURT_WORLD.HALF_L,stage,framing);
    const gutter=Math.min(left.x-stage.x,stage.x+stage.width-right.x);
    const w=Math.min(30,Math.floor(gutter-12));
    if(w<10)return;
    const h=Math.min(54,stage.height*.12);
    const top=Math.max(stage.y+6,Math.min(left.y,right.y)+5);
    ctx.save();
    for(const [index,x] of [left.x-w-6,right.x+6].entries()){
      ctx.fillStyle='#121820';ctx.fillRect(x-2,top-3,w+4,3);
      ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x+w,top);ctx.lineTo(x+w,top+h-9);ctx.lineTo(x+w/2,top+h);ctx.lineTo(x,top+h-9);ctx.closePath();
      ctx.fillStyle=palette.cloth;ctx.fill();ctx.strokeStyle=palette.trim;ctx.lineWidth=1.5;ctx.stroke();
      // Never fetch unknown or substituted portraits. All sources come from
      // the existing own-project registry, loaded lazily only at real events.
      const url=portraits?.[index];
      if(url && typeof Image !== 'undefined' && w>=20){
        let img=this.tournamentPortraitImages.get(url);
        if(!img){img=new Image();img.src=url;this.tournamentPortraitImages.set(url,img);}
        if(img.complete && img.naturalWidth>0 && img.naturalHeight>0){
          const size=w-4;
          ctx.fillStyle='#15232b';ctx.fillRect(x+2,top+3,size,size);
          // Head/shoulders crop preserves the exact source image's aspect ratio.
          const side=Math.min(img.naturalWidth,img.naturalHeight);
          const crop=side*.82;
          ctx.imageSmoothingEnabled=false;
          ctx.drawImage(img,(img.naturalWidth-crop)*.5,Math.max(0,(img.naturalHeight-side)*.5),crop,crop,x+2,top+3,size,size);
        }
      }
      // Legible stage insignia; no fake face or title award for generated pairs.
      ctx.fillStyle=palette.trim;ctx.font=`700 ${w>=24?10:8}px monospace`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(palette.emblem,x+w*.5,top+h-15);
    }
    ctx.restore();
  }

  private renderPremiumCourtAtmosphere(
    ctx: CanvasRenderingContext2D,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
    venue?: CourtVenueSpec,
  ): void {
    const pal = venue ? resolveVenueAtmosphere(venue) : undefined;
    ctx.save();
    // 1. Venue overhead light pool centered over the court.
    const pulse = options.reducedMotion ? 0 : Math.sin(options.elapsedSec * 1.4) * 0.008;
    const lamp = ctx.createRadialGradient(
      stage.x + stage.width * 0.5,
      stage.y + stage.height * 0.08,
      6,
      stage.x + stage.width * 0.5,
      stage.y + stage.height * 0.24,
      stage.width * 0.58,
    );
    lamp.addColorStop(0, pal ? `rgba(${pal.lampInner}, ${pal.lampPeakAlpha + pulse})` : `rgba(255, 208, 132, ${0.095 + pulse})`);
    lamp.addColorStop(0.55, pal ? `rgba(${pal.lampMid}, ${pal.lampPeakAlpha * 0.34 + pulse * 0.5})` : `rgba(255, 190, 108, ${0.032 + pulse * 0.5})`);
    lamp.addColorStop(1, pal ? `rgba(${pal.lampOuter}, 0)` : 'rgba(255, 190, 108, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(stage.x, stage.y, stage.width, stage.height * 0.52);

    // Optional venue ambient wash on upper walls/perimeter (Regional Clay warmth, Coastal breeze, Arena night).
    if (pal?.perimeterWash) {
      const wash = ctx.createLinearGradient(0, stage.y, 0, stage.y + stage.height * 0.46);
      wash.addColorStop(0, pal.perimeterWash);
      wash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = wash;
      ctx.fillRect(stage.x, stage.y, stage.width, stage.height * 0.46);
    }

    // Optional stadium dual spotlights for Champions Arena / Title / Arena Cup matches.
    if (pal?.spotlightBeams) {
      for (const side of [0.16, 0.84]) {
        const beam = ctx.createRadialGradient(
          stage.x + stage.width * side,
          stage.y + stage.height * 0.04,
          4,
          stage.x + stage.width * 0.5,
          stage.y + stage.height * 0.38,
          stage.width * 0.46,
        );
        beam.addColorStop(0, `rgba(255, 232, 178, ${0.11 + pulse})`);
        beam.addColorStop(0.55, 'rgba(186, 212, 255, 0.03)');
        beam.addColorStop(1, 'rgba(186, 212, 255, 0)');
        ctx.fillStyle = beam;
        ctx.fillRect(stage.x, stage.y, stage.width, stage.height * 0.55);
      }
    }

    // 2. Subtle specular turf sheen along the central playing corridor for material depth.
    const center = projectCourtToStage(0, 0, 0, stage, framing);
    const sheen = ctx.createRadialGradient(
      center.x,
      center.y,
      stage.width * 0.04,
      center.x,
      center.y,
      stage.width * 0.44,
    );
    sheen.addColorStop(0, pal?.sheenInner ?? 'rgba(130, 218, 246, 0.07)');
    sheen.addColorStop(0.65, pal?.sheenMid ?? 'rgba(72, 166, 208, 0.025)');
    sheen.addColorStop(1, 'rgba(14, 24, 38, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(stage.x, stage.y + stage.height * 0.22, stage.width, stage.height * 0.68);

    // 3. Soft architectural perimeter vignette so players and ball read cleanly against brick & glass edges.
    const vig = ctx.createRadialGradient(
      stage.x + stage.width * 0.5,
      stage.y + stage.height * 0.52,
      stage.width * 0.34,
      stage.x + stage.width * 0.5,
      stage.y + stage.height * 0.52,
      stage.width * 0.72,
    );
    vig.addColorStop(0, pal ? `rgba(${pal.vignetteEdge}, 0)` : 'rgba(8, 14, 24, 0)');
    vig.addColorStop(1, pal ? `rgba(${pal.vignetteEdge}, ${pal.vignetteAlpha})` : 'rgba(6, 12, 22, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(stage.x, stage.y, stage.width, stage.height);
    ctx.restore();
  }

  private renderForegroundNetOverlay(
    ctx: CanvasRenderingContext2D,
    stage: StageRect,
    framing: CourtFramingMode,
    premium = false,
    venue?: CourtVenueSpec,
    observedMark?: MatchRenderFrame['observedCourtMark'],
    reducedMotion = false,
  ): void {
    const pal = venue ? resolveVenueAtmosphere(venue) : undefined;
    const leftBase = projectCourtToStage(-COURT_WORLD.HALF_W, 0, 0, stage, framing);
    const rightBase = projectCourtToStage(COURT_WORLD.HALF_W, 0, 0, stage, framing);
    const leftTop = projectCourtToStage(-COURT_WORLD.HALF_W, COURT_WORLD.NET_HEIGHT_POST, 0, stage, framing);
    const centerTop = projectCourtToStage(0, COURT_WORLD.NET_HEIGHT_CENTER, 0, stage, framing);
    const rightTop = projectCourtToStage(COURT_WORLD.HALF_W, COURT_WORLD.NET_HEIGHT_POST, 0, stage, framing);
    const topY = Math.min(leftTop.y, centerTop.y, rightTop.y);
    const baseY = leftBase.y;

    ctx.save();
    ctx.fillStyle = premium ? 'rgba(10, 20, 34, 0.26)' : 'rgba(13, 24, 38, 0.22)';
    ctx.beginPath();
    ctx.moveTo(leftTop.x, leftTop.y);
    ctx.quadraticCurveTo(
      centerTop.x,
      centerTop.y * 2 - (leftTop.y + rightTop.y) * 0.5,
      rightTop.x,
      rightTop.y,
    );
    ctx.lineTo(rightBase.x, baseY);
    ctx.lineTo(leftBase.x, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = premium ? 'rgba(18, 34, 52, 0.30)' : 'rgba(18, 32, 48, 0.24)';
    ctx.lineWidth = 1;
    for (let y = topY + 4; y < baseY; y += 4.5) {
      ctx.beginPath();
      ctx.moveTo(leftBase.x, y);
      ctx.lineTo(rightBase.x, y);
      ctx.stroke();
    }

    if (premium) {
      // Subtle taut net posts for architectural grounding, with venue-specific trim cap.
      ctx.strokeStyle = pal?.netPostColor ?? 'rgba(28, 42, 58, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(leftBase.x, baseY);
      ctx.lineTo(leftTop.x, leftTop.y - 1);
      ctx.moveTo(rightBase.x, baseY);
      ctx.lineTo(rightTop.x, rightTop.y - 1);
      ctx.stroke();
      if (pal?.netPostAccent) {
        ctx.fillStyle = pal.netPostAccent;
        ctx.fillRect(leftTop.x - 1.5, leftTop.y - 2.5, 3, 2.5);
        ctx.fillRect(rightTop.x - 1.5, rightTop.y - 2.5, 3, 2.5);
      }
    }

    ctx.strokeStyle = premium ? 'rgba(250, 248, 240, 0.96)' : 'rgba(242, 246, 250, 0.9)';
    ctx.lineWidth = premium ? 2.3 : 2.1;
    ctx.beginPath();
    ctx.moveTo(leftTop.x, leftTop.y);
    ctx.quadraticCurveTo(
      centerTop.x,
      centerTop.y * 2 - (leftTop.y + rightTop.y) * 0.5,
      rightTop.x,
      rightTop.y,
    );
    ctx.stroke();

    // Taut net-cord impact ripple when the ball clips the net tape.
    if (premium && observedMark?.kind === 'net' && observedMark.age >= 0 && observedMark.age < 12) {
      const fade = 1 - observedMark.age / 12;
      const clampedX = Math.max(-COURT_WORLD.HALF_W + 0.3, Math.min(COURT_WORLD.HALF_W - 0.3, observedMark.x));
      const hitPt = projectCourtToStage(clampedX, COURT_WORLD.NET_HEIGHT_CENTER, 0, stage, framing);
      const span = (10 + (1 - fade) * 18) * hitPt.scale;
      const waveY = reducedMotion ? 0 : Math.sin(observedMark.age * 1.45) * 2.2 * fade;
      ctx.strokeStyle = `rgba(255, 232, 162, ${0.85 * fade})`;
      ctx.lineWidth = Math.max(1.4, 2.2 * fade);
      ctx.beginPath();
      ctx.moveTo(hitPt.x - span, hitPt.y);
      ctx.quadraticCurveTo(hitPt.x, hitPt.y + waveY, hitPt.x + span, hitPt.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderForegroundNearGlassGlaze(
    ctx: CanvasRenderingContext2D,
    stage: StageRect,
    framing: CourtFramingMode,
    premium = false,
    venue?: CourtVenueSpec,
  ): void {
    const pal = venue ? resolveVenueAtmosphere(venue) : undefined;
    const nearLeft = projectCourtToStage(-COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
    const nearRight = projectCourtToStage(COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
    const topY = nearLeft.y - stage.height * 0.05;
    const h = stage.height * 0.056;

    ctx.save();
    const grad = ctx.createLinearGradient(0, topY, 0, topY + h);
    grad.addColorStop(0, premium ? (pal?.glazeTop ?? 'rgba(170, 224, 248, 0.14)') : 'rgba(150, 212, 238, 0.10)');
    grad.addColorStop(0.5, 'rgba(120, 195, 226, 0.03)');
    grad.addColorStop(1, premium ? (pal?.glazeBottom ?? 'rgba(120, 195, 226, 0.11)') : 'rgba(120, 195, 226, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(nearLeft.x, topY, nearRight.x - nearLeft.x, h);
    if (premium) {
      ctx.strokeStyle = pal?.glazeLine ?? 'rgba(210, 240, 255, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(nearLeft.x, topY + 0.5);
      ctx.lineTo(nearRight.x, topY + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderObservedCourtMark(
    ctx: CanvasRenderingContext2D,
    mark: NonNullable<MatchRenderFrame['observedCourtMark']>,
    stage: StageRect,
    framing: CourtFramingMode,
    reducedMotion: boolean,
    continuousPresentation: boolean,
    ballOutline?: BallOutline,
    aroundBall = false,
  ): void {
    const p = projectCourtToStage(mark.x, mark.y, mark.z, stage, framing);
    const usual = Math.min(10, Math.max(6.8, p.scale * 8));
    // A near ball is larger than the usual mark, so the mark goes round it instead of over it.
    const baseRadius = aroundBall && mark.kind === 'contact' && ballOutline ? Math.max(usual, Math.max(ballOutline.rx, ballOutline.ry) * 1.35) : usual;
    const protectedRadius = mark.kind === 'contact' && ballOutline ? contactBallGapRadius(baseRadius, {
      dx: ballOutline.x - p.x, dy: ballOutline.y - p.y, rx: ballOutline.rx, ry: ballOutline.ry,
    }) : undefined;
    const r = protectedRadius ?? baseRadius;
    ctx.save();
    const surfaceCue = mark.kind === 'glass' || mark.kind === 'net';
    const clipSurface = surfaceCue && continuousPresentation && ballOutline &&
      Math.hypot(ballOutline.x - p.x, ballOutline.y - p.y) <= r * (mark.kind === 'net' ? 1.25 : 1) + Math.max(ballOutline.rx, ballOutline.ry) + 2;
    if ((protectedRadius !== undefined || clipSurface) && ballOutline) {
      // Protect the live ball from overlaid contact ink, without redrawing it
      // in front of athletes or glass, or changing where the impact happened.
      // This clip is local to the mark and remains in screen coordinates.
      ctx.beginPath();
      ctx.rect(p.x - 4 * r, p.y - 4 * r, 8 * r, 8 * r);
      ctx.ellipse(ballOutline.x, ballOutline.y, ballOutline.rx, ballOutline.ry, 0, 0, Math.PI * 2);
      ctx.clip('evenodd');
    }
    ctx.translate(p.x, p.y);
    if (mark.kind === 'glass' && mark.sidePlane && !continuousPresentation) ctx.rotate(Math.PI / 2);
    if (mark.kind === 'glass' && mark.sidePlane && continuousPresentation) {
      // Use the tangent of this actual projected wall, not a generic 90° marker.
      const along = projectCourtToStage(mark.x, mark.y, mark.z + .5, stage, framing);
      ctx.rotate(Math.atan2(along.y - p.y, along.x - p.x));
    }
    if (mark.kind === 'net') {
      const along = projectCourtToStage(mark.x + .5, mark.y, mark.z, stage, framing);
      ctx.rotate(Math.atan2(along.y - p.y, along.x - p.x));
    }
    if (mark.kind === 'contact') ctx.rotate(-Math.PI / 4);
    // Reduced motion still communicates the event classes; no pulse or drift.
    ctx.globalAlpha = continuousPresentation
      ? (reducedMotion ? 0.92 : Math.min(0.96, 1.10 - mark.age * 0.038))
      : (reducedMotion ? 0.82 : Math.min(0.94, 1.14 - mark.age * 0.041));
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (continuousPresentation) {
      for (const line of observedCourtGlyph(mark.kind, r)) {
        const [first, ...rest] = line;
        ctx.moveTo(first![0], first![1]);
        for (const point of rest) ctx.lineTo(point[0], point[1]);
      }
    } else {
      const dy = mark.kind === 'bounce' ? 2.5 : 4.2;
      for (const dir of [-1, 1]) {
        ctx.moveTo(dir * r, -dy);
        ctx.lineTo(dir * (r - 3), 0);
        ctx.lineTo(dir * r, dy);
      }
    }
    ctx.strokeStyle = '#132332';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // Read the ball as lime, its real racket contact as copper. The existing
    // shape, contrast under-stroke, event lifetime and wall/floor palette stay.
    ctx.strokeStyle = mark.racketAccent ? RACKET_CONTACT_COLOR[mark.racketAccent]
      : mark.kind === 'contact' && mark.softAngleContact ? '#a8f1da'
      : mark.kind === 'contact' && ballOutline ? '#ffc295'
      : mark.kind === 'net' ? '#f5edd5' : mark.kind === 'glass' ? '#b9effc' : mark.kind === 'bounce' && continuousPresentation ? '#c4e8b7' : '#fff1b6';
    ctx.lineWidth = mark.racketAccent === 'drive' ? 1.85 : continuousPresentation ? (mark.kind === 'bounce' ? 1.55 : 1.45) : 1.35;
    ctx.stroke();
    ctx.restore();
  }

  private renderImpactBurst(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
  ): void {
    if (!frame.impactBurst || options.reducedMotion) return;
    const b = frame.impactBurst;
    const p = projectCourtToStage(b.x, b.y, b.z, stage, framing);
    if (!frame.visualMode) {
      const r = (4 + b.progress * 11) * p.scale;
      ctx.save();
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = Math.max(0, (1 - b.progress) * 0.78);
      ctx.lineWidth = Math.max(1.2, 1.8 * p.scale);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const strength = b.strength ?? 0.6;
    const r = (3.5 + b.progress * (9.5 + strength * 5.5)) * p.scale;
    const fade = Math.max(0, 1 - b.progress);
    ctx.save();
    // Brief sweet-spot contact flash core on the first 40% of the burst.
    if (b.progress < 0.4) {
      const coreFade = 1 - b.progress / 0.4;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = coreFade * (0.55 + strength * 0.35);
      ctx.beginPath();
      ctx.arc(p.x, p.y, (2.2 + strength * 2.2) * p.scale * (0.7 + coreFade * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = b.color;
    ctx.globalAlpha = fade * (0.62 + strength * 0.28);
    ctx.lineWidth = Math.max(1.1, (1.4 + strength * 1.1) * p.scale * (0.55 + fade * 0.45));
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    if (frame.visualMode === 'premium-v1' && strength >= 0.7 && b.progress < 0.65) {
      // Subtle 4-tick directional crisp burst on strong/smash contacts.
      const tickFade = 1 - b.progress / 0.65;
      if (!options.highContrastCourt) {
        ctx.strokeStyle = '#ffe599';
        ctx.globalAlpha = tickFade * 0.56;
        ctx.lineWidth = Math.max(0.95, 1.2 * p.scale);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.64, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = tickFade * 0.72;
      ctx.lineWidth = Math.max(1, 1.3 * p.scale);
      for (let i = 0; i < 4; i++) {
        const ang = Math.PI * 0.25 + i * Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(ang) * (r * 0.92), p.y + Math.sin(ang) * (r * 0.92));
        ctx.lineTo(p.x + Math.cos(ang) * (r * 1.28), p.y + Math.sin(ang) * (r * 1.28));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private renderGlassPlaneHighlight(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    stage: StageRect,
    framing: CourtFramingMode,
    plane: 'rear_near' | 'rear_far' | 'side_left' | 'side_right',
  ): void {
    if (!frame.glass?.active || frame.glass.plane !== plane) return;
    const p =
      frame.glass.position.mode === 'world-3d'
        ? projectCourtToStage(
            frame.glass.position.x,
            frame.glass.position.y,
            frame.glass.position.z,
            stage,
            framing,
          )
        : projectNativeLogicalToStage(frame.glass.position.x, frame.glass.position.y, stage, framing);

    const intensity = frame.glass.intensity;
    if (frame.clearBall) {
      // An open glint on the plane, not a second ball or a landing target.
      const side = plane === 'side_left' || plane === 'side_right';
      const r = (8 + (1 - intensity) * 9) * p.scale;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = '#b5f6ff';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.globalAlpha = intensity;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.57, side ? Math.PI / 2 : 0,
          sign * Math.PI / 2 - 0.87, sign * Math.PI / 2 + 0.87);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    const rad = (11 + (1 - intensity) * 15) * p.scale;
    ctx.save();
    const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad);
    grad.addColorStop(0, `rgba(175, 236, 255, ${intensity * 0.68})`);
    grad.addColorStop(0.55, `rgba(89, 189, 209, ${intensity * 0.32})`);
    grad.addColorStop(1, 'rgba(89, 189, 209, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rad * 1.1, rad * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(218, 246, 255, ${intensity * 0.65})`;
    ctx.lineWidth = Math.max(1, 1.5 * p.scale);
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private trailSegmentCount(frame: MatchRenderFrame, options: RendererOptions): number {
    return Math.min(
      frame.ball.trail.length - 1,
      options.reducedMotion && (frame.readingDepth || frame.flightRead)
        ? 3
        : frame.flightRead
          ? 36
          : frame.visualMode === 'premium-v1' && !frame.projectedFlightGuide && !options.reducedMotion
            ? 14
            : frame.visualMode
              ? 10
              : 8,
    );
  }

  private renderTrailStroke(ctx: CanvasRenderingContext2D, frame: MatchRenderFrame,
    a: ProjectedPoint, b: ProjectedPoint, fraction: number, scale: number, guideDistance = 0, reducedMotion = false): void {
    const enhanced = Boolean(frame.visualMode);
    const alpha = (frame.ball.opacity ?? 1) * fraction;
    const signature = frame.projectedFlightGuide ? undefined : frame.shotSignature;
    const signatureWeight = signature === 'smash' ? 1.85 : signature === 'bandeja' ? 1.18 : signature === 'lob' ? .85 : 1;
    const tone = signature === 'smash' ? '#ffae65' : signature === 'bandeja' ? '#f5e1af'
      : signature === 'lob' ? '#a8e3fa' : signature === 'glass' ? '#81f1dd' : frame.ball.trailColor;
    const weight = frame.flightRead || frame.projectedFlightGuide ? 1 : frame.trailWeight ?? 1;
    const observedRibbon = frame.visualMode === 'premium-v1' && !frame.projectedFlightGuide && !reducedMotion;
    // A trail as wide as the ball was there: it narrows into the distance and towards its end.
    const width = frame.flightRead
      ? Math.max(.65, (frame.flightRead === 'comet' ? 2.5 : 1.55) * signatureWeight * scale * (.35 + .65 * fraction))
      : frame.ballDepth
        ? Math.max(observedRibbon ? 1.35 : 1, ballRadius({ width: 390 }, scale, 0) * (observedRibbon ? 1.48 * (.26 + .74 * fraction) : 1.15 * fraction)) * Math.min(observedRibbon ? 2.1 : 2, weight)
        : Math.max(1, (observedRibbon ? 4.4 : enhanced ? 4.1 : 3.8) * scale * fraction) * weight;
    const smoothComet = Boolean(frame.enhancedCourtFeel && !frame.projectedFlightGuide);
    ctx.save();
    ctx.lineCap = frame.projectedFlightGuide ? 'butt' : 'round';
    if (frame.projectedFlightGuide) {
      // Same continuous traced route, even when a depth-sorted segment splits
      // at the net. Static phase: no elapsed/motion effect.
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -(guideDistance % 9);
    }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (enhanced) {
      // Avoid dark round-cap beading between adjacent samples on the enhanced court.
      if (smoothComet) ctx.lineCap = 'butt';
      ctx.strokeStyle = observedRibbon ? '#07111a' : '#0c1622';
      ctx.globalAlpha = smoothComet ? Math.min(0.42, alpha * 0.24) : observedRibbon ? Math.min(0.6, alpha * 0.34) : alpha * 0.24;
      ctx.lineWidth = width + (smoothComet ? 1.5 : observedRibbon ? 2.2 : 1.4);
      ctx.stroke();
      if (smoothComet) ctx.lineCap = 'round';
    }
    if (observedRibbon && !frame.flightRead) {
      ctx.strokeStyle = smoothComet ? tone : frame.ball.trailColor;
      ctx.globalAlpha = Math.min(0.4, alpha * (smoothComet ? 0.18 : 0.24) * weight);
      ctx.lineWidth = width * (smoothComet ? 1.65 : 1.9);
      ctx.stroke();
    }
    ctx.strokeStyle = tone;
    ctx.globalAlpha = Math.min(1, alpha * (frame.flightRead ? .82 : observedRibbon ? (frame.readingDepth ? 0.72 : smoothComet ? 0.78 : 0.84) : frame.readingDepth ? 0.48 : enhanced ? 0.58 : 0.42) * weight);
    ctx.lineWidth = smoothComet ? width * 0.88 : width;
    ctx.stroke();
    ctx.restore();
  }

  private renderBallAndTrail(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    bp: ProjectedPoint,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
    ballContrast: boolean,
    groundOnsetContrast: boolean,
  ): void {
    const ballAlpha = frame.ball.opacity ?? 1;
    const trail = frame.ball.trail;
    const maxSegments = this.trailSegmentCount(frame, options);
    if (!frame.depthSortedFlight && maxSegments > 0 && ballAlpha > 0.02) {
      let guideDistance = 0;
      for (let i = 0; i < maxSegments; i++) {
        const a = trail[i]!;
        const b = trail[i + 1]!;
        const pa =
          a.mode === 'world-3d'
            ? projectCourtToStage(a.x, a.y, a.z, stage, framing)
            : projectNativeLogicalToStage(a.x, a.y, stage, framing);
        const pb =
          b.mode === 'world-3d'
            ? projectCourtToStage(b.x, b.y, b.z, stage, framing)
            : projectNativeLogicalToStage(b.x, b.y, stage, framing);
        this.renderTrailStroke(ctx, frame, pa, pb, 1 - i / maxSegments, pa.scale, guideDistance, options.reducedMotion);
        if (frame.projectedFlightGuide) guideDistance += Math.hypot(pb.x - pa.x, pb.y - pa.y);
      }
    }

    // Visual screen-readability ball radius (2.6–5.0 CSS px), strictly independent of
    // physical FIP Rule 3 ball radius (`COURT_WORLD.BALL_RADIUS = 0.0328 m`).
    const radius = ballRadiusPx(frame, stage, bp);
    const squash = options.reducedMotion ? 1 : (frame.ball.squash || 1);

    ctx.save();
    ctx.globalAlpha = ballAlpha;
    ctx.translate(bp.x, bp.y);
    ctx.scale(2 - squash, squash);

    if (!ballContrast && frame.visualMode === 'premium-v1' && !(frame.readingDepth && options.reducedMotion)) {
      // Subtle luminous halo improves optic-yellow ball tracking over dark net mesh & brick walls.
      ctx.fillStyle = 'rgba(238, 250, 92, 0.26)';
      ctx.beginPath();
      ctx.arc(0, 0, radius + (frame.ballDepth ? radius * .5 : 2.4), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = options.highContrastCourt ? '#070c14' : '#151c27';
    ctx.beginPath();
    // A narrow opaque edge against tape and bright kit, not a larger lime
    // ball or a second head. Keep original position, silhouette and depth.
    ctx.arc(0, 0, radius + ballRimWidth(frame, ballContrast, radius) + (options.highContrastCourt ? 0.85 : 0), 0, Math.PI * 2);
    ctx.fill();

    if (groundOnsetContrast || options.highContrastCourt) {
      // Reuse the contrast palette inside the actual ball rim. No larger
      // silhouette, above-sprite redraw, impact halo or predicted center.
      ctx.fillStyle = options.highContrastCourt ? '#ffffff' : '#efff6e';
      ctx.beginPath();
      ctx.arc(0, 0, radius + Math.min(options.highContrastCourt ? 0.85 : 0.75, ballRimWidth(frame, ballContrast, radius) * (options.highContrastCourt ? 0.52 : 0.48)), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = options.highContrastCourt ? '#faff4d' : '#e6f43c';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(130, 152, 16, 0.45)';
    ctx.beginPath();
    ctx.arc(radius * 0.16, radius * 0.18, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#effa5c';
    ctx.beginPath();
    ctx.arc(-radius * 0.14, -radius * 0.14, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-radius * 0.3, -radius * 0.3, Math.max(0.8, radius * 0.28), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderTurfNameplate(
    ctx: CanvasRenderingContext2D,
    actor: PresentationActorState,
    foot: ProjectedPoint,
    stage: StageRect,
    locale: 'en' | 'ru',
    premium = false,
    plates?: Plate[],
    clearBallPlate?: BallDisk,
    cutoutWhenBlocked = false,
    paintedBall?: BallOutline,
    lastHitter = false,
    isServer = false,
    castAccent = false,
    flightCutout?: BallOutline,
    a633Reach?: A633ReachVisual,
    highContrastCourt = false,
    pairRole?: NearPairRole,
    earnedGame = false,
    energy?: number,
    compact = false,
  ): void {
    const isHero = actor.isHero;
    const fontSize = Math.max(8.5, Math.round((isHero ? 10.5 : 9.2) * (0.74 + 0.28 * foot.scale)));
    const serverDotW = isServer ? 8 : 0;
    const shapeMarkerW = (highContrastCourt || compact) && !isHero ? 9 : 0;

    ctx.save();
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const name = compact ? actor.displayName.trim().split(/\s+/u)[0] || actor.displayName : actor.displayName;
    const label = pairRole ? nearPairRoleLabel(name,Boolean(isHero),pairRole,locale) : courtActorLabel(name,Boolean(isHero),locale);
    const textW = ctx.measureText(label).width;
    const padX = isHero ? (compact ? 5.5 : 6.5) : (compact ? 4 : 5);
    const energyPx = energy === undefined ? 0 : compact ? COMPACT_ENERGY_PX : ENERGY_PX;
    const boxW = textW + padX * 2 + serverDotW + shapeMarkerW;
    const boxH = fontSize + (compact ? 2.5 : 5) + energyPx;
    const safeMarginX = Math.max(12, Math.round(stage.width * 0.04));
    const bx = Math.max(stage.x + safeMarginX, Math.min(stage.x + stage.width - boxW - safeMarginX, foot.x - boxW * 0.5));
    let by = Math.min(stage.y + stage.height - boxH - 4, foot.y + 4.5 * foot.scale);
    let cutout = false;
    if (plates) {
      const clear = (x: number, y: number) =>
        x >= stage.x + 4 && x + boxW <= stage.x + stage.width - 4 &&
        y >= stage.y + 4 && y + boxH <= stage.y + stage.height - 4 &&
        plates.every(p => x >= p.right + 2 || x + boxW <= p.left - 2 ||
          y >= p.bottom + 2 || y + boxH <= p.top - 2);
      if (plates.length && !clear(bx, by)) {
        // Keep the same horizontal anchor as the pair crosses: switching
        // between left/right candidates makes the tag jump across players.
        const below = by + boxH + 4;
        if (clear(bx, below)) by = below;
      }
      if (clearBallPlate) {
        const next = ballClearNameplateY({ left: bx, right: bx + boxW, top: by, bottom: by + boxH },
          clearBallPlate, isHero ? 4 : 0, this.shiftedNameplates.has(actor.id), y => clear(bx, y));
        cutout = cutoutWhenBlocked && next === by &&
          ballIntersectsNameplate({ left: bx, right: bx + boxW, top: by, bottom: by + boxH }, clearBallPlate, isHero ? 4 : 0);
        if (next !== by) this.shiftedNameplates.add(actor.id);
        else this.shiftedNameplates.delete(actor.id);
        by = next;
      }
      // Keep the same plate occupancy for its neighbour and suppress only
      // pixels that would cover the current in-flight ball (including hero tip).
      if (flightCutout) {
        cutout ||= ballIntersectsNameplate({ left: bx, right: bx + boxW, top: by, bottom: by + boxH },
          { x: flightCutout.x, y: flightCutout.y, radius: Math.max(flightCutout.rx, flightCutout.ry) }, isHero ? 4 : 0);
      }
      plates.push({ left: bx, right: bx + boxW, top: by, bottom: by + boxH });
    }

    if (isHero) this.heroNameplate = { left: bx, right: bx + boxW, top: by, bottom: by + boxH };
    if (cutout && paintedBall) {
      // Erase nothing and never paint a ball over genuine foreground geometry:
      // only suppress the plate's own pixels in the existing ball footprint.
      ctx.beginPath();
      const left = Math.min(bx - 1, paintedBall.x - paintedBall.rx - 1);
      const top = Math.min(by - 6, paintedBall.y - paintedBall.ry - 1);
      const right = Math.max(bx + boxW + 1, paintedBall.x + paintedBall.rx + 1);
      const bottom = Math.max(by + boxH + 1, paintedBall.y + paintedBall.ry + 1);
      ctx.rect(left, top, right - left, bottom - top);
      ctx.moveTo(paintedBall.x + paintedBall.rx, paintedBall.y);
      ctx.ellipse(paintedBall.x, paintedBall.y, paintedBall.rx, paintedBall.ry, 0, 0, Math.PI * 2);
      ctx.clip('evenodd');
    }

    ctx.fillStyle = isHero
      ? (compact ? 'rgba(10, 22, 31, 0.84)' : premium ? 'rgba(12, 26, 36, 0.94)' : 'rgba(13, 30, 38, 0.92)')
      : (compact ? 'rgba(9, 16, 24, 0.74)' : premium ? 'rgba(11, 18, 28, 0.88)' : 'rgba(13, 21, 32, 0.84)');
    ctx.strokeStyle = isHero
      ? 'rgba(244, 200, 122, 0.92)'
      : premium
        ? (castAccent ? castNameplateAccent(actor) : (actor.team === 'near' ? 'rgba(89, 189, 209, 0.62)' : 'rgba(232, 134, 86, 0.62)'))
        : 'rgba(65, 86, 112, 0.62)';
    ctx.lineWidth = isHero ? 1.25 : premium ? 1.05 : 0.9;
    ctx.beginPath();
    if (isHero) {
      // A pointer on the plate connects the "You" tag to this athlete without relying on kit colour.
      const tipX = Math.max(bx + 11, Math.min(bx + boxW - 11, foot.x));
      ctx.moveTo(bx + 4, by);
      ctx.lineTo(tipX - 4, by);
      ctx.lineTo(tipX, by - 4);
      ctx.lineTo(tipX + 4, by);
      ctx.arcTo(bx + boxW, by, bx + boxW, by + boxH, 4);
      ctx.arcTo(bx + boxW, by + boxH, bx, by + boxH, 4);
      ctx.arcTo(bx, by + boxH, bx, by, 4);
      ctx.arcTo(bx, by, bx + boxW, by, 4);
      ctx.closePath();
    } else {
      ctx.roundRect(bx, by, boxW, boxH, 4);
    }
    // Invert the existing plate inside its ball cutout. Keep the hero pointer,
    // label metrics and clearance identical, including with reduced motion.
    if (earnedGame) {
      // The two familiar labels share one bright ribbon without adding icons, text,
      // occupied space or animation. Keep the hero pointer and high-contrast shapes.
      ctx.fillStyle = actor.team === 'near' ? '#b8edda' : '#ffdbad';
      ctx.strokeStyle = '#14232b';
    } else if (lastHitter) {
      ctx.fillStyle = compact ? '#13272f' : '#fff3a6';
      ctx.strokeStyle = compact ? '#aaece2' : '#101c27';
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = (lastHitter && !compact || earnedGame) ? '#101c27' : isHero ? '#fde6b0' : '#dce7f3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textH = boxH - energyPx;
    ctx.fillText(label, bx + (boxW + serverDotW + shapeMarkerW) * 0.5, by + textH * 0.5 + 0.5);
    if (energy !== undefined) drawEnergy(ctx, bx + 4, by + textH - .25, boxW - 8, energy, compact);
    if (shapeMarkerW > 0) {
      const mx = bx + padX + serverDotW + 3;
      const my = by + textH * 0.5;
      ctx.fillStyle = (lastHitter && !compact || earnedGame) ? '#101c27' : actor.team === 'near' ? '#8ce9e4' : '#ffb48a';
      ctx.beginPath();
      if (actor.team === 'near') {
        // Circle marker for partner / near pair (shape-coded beyond color alone)
        ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
      } else {
        // Diamond marker for opponents / far pair (shape-coded beyond color alone)
        ctx.moveTo(mx, my - 3.1);
        ctx.lineTo(mx + 3.1, my);
        ctx.lineTo(mx, my + 3.1);
        ctx.lineTo(mx - 3.1, my);
        ctx.closePath();
      }
      ctx.fill();
    }
    if (isServer) {
      ctx.fillStyle = (lastHitter && !compact || earnedGame) ? '#101c27' : '#ffe08a';
      ctx.beginPath();
      ctx.arc(bx + padX + 2.5, by + textH * 0.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Isolated A633: crisp accumulated-preparation bar attached flush beneath Alex's
    // nameplate, separate from the lateral reach brackets.
    if (isHero && a633Reach) {
      const barH = 4;
      const barY = Math.min(stage.y + stage.height - barH - 2, by + boxH + 2);
      const barX = bx + 2;
      const barW = Math.max(18, boxW - 4);
      const prep = Math.max(0, Math.min(1, a633Reach.preparation));
      const committed = a633Reach.phase === 'committed';
      const fillColor = committed
        ? '#fff7d6'
        : a633Reach.intent === 'pressure'
          ? '#ff9a5a'
          : a633Reach.intent === 'lob'
            ? '#7dd3fc'
            : '#ffe08a';
      ctx.fillStyle = 'rgba(10, 20, 30, 0.92)';
      ctx.strokeStyle = 'rgba(244, 200, 122, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 2);
      ctx.fill();
      ctx.stroke();
      const fillW = (barW - 2) * prep;
      if (fillW > 0.5) {
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.roundRect(barX + 1, barY + 1, fillW, barH - 2, 1.2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderContactDiagnosticMarkers(
    ctx: CanvasRenderingContext2D,
    metrics: ActorRenderMetrics,
    ballScreen: ProjectedPoint,
    separationPx: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = separationPx <= 12 ? '#4ade80' : separationPx <= 24 ? '#fbbf24' : '#f87171';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(metrics.sweetSpotX, metrics.sweetSpotY);
    ctx.lineTo(ballScreen.x, ballScreen.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(metrics.sweetSpotX, metrics.sweetSpotY, 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(ballScreen.x, ballScreen.y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    const badge = `Δ${separationPx.toFixed(1)}px · ${metrics.poseStatus}`;
    ctx.font = '700 9.5px ui-monospace, monospace';
    const tw = ctx.measureText(badge).width;
    const lx = Math.max(6, (metrics.sweetSpotX + ballScreen.x) * 0.5 - tw * 0.5 - 4);
    const ly = Math.max(18, Math.min(metrics.sweetSpotY, ballScreen.y) - 16);
    ctx.fillStyle = 'rgba(10, 16, 26, 0.9)';
    ctx.fillRect(lx, ly - 9, tw + 8, 13);
    ctx.fillStyle = '#e2f1ff';
    ctx.fillText(badge, lx + 4, ly + 0.5);
    ctx.restore();
  }
}
