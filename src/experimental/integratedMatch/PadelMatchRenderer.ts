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
  IntegratedMatchFrame,
  PoseCoverageStatus,
  PresentationActorState,
  RenderedContactTelemetry,
} from './contract';
import {
  resolveIdentityActionBank,
  resolveRacketSet,
  type PadelSpritePack,
  type ProcessedSprite,
} from './spriteAtlas';
import { DEFAULT_REACH_BOUNDS, solveStrokeReach, strokeReachWeights } from './strokeReach';

export type MatchRenderFrame = Omit<IntegratedMatchFrame, 'source' | 'diagnostics'> & {
  readonly source: IntegratedMatchFrame['source'] | 'live-practice';
};

export interface RendererOptions {
  readonly reducedMotion: boolean;
  readonly showContactOverlay: boolean;
  readonly elapsedSec: number;
  readonly locale?: 'en' | 'ru';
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

/** Racket face offset from the ball along the striking direction, metres. */
const RACKET_FACE_DEPTH_M = 0.06;
/** Longest foot speed the drawn reach step may use, metres per second. */
const REACH_FOOT_SPEED_MPS = 6;
const REACH_LEAN_SPEED_RPS = 6;
/** Frames further apart than this are independent renders, not one continuous motion. */
const REACH_CONTINUITY_SEC = 0.25;
/** Smallest depth-key separation used to place one item just in front of another. */
const DEPTH_EPSILON = 1e-4;
/** A see-through ball is only drawn within the racket head: this share of the racket height from the sweet spot. */
const GHOST_FACE_RADIUS_RATIO = 0.2;

interface AthleteLayout {
  readonly actor: PresentationActorState;
  /** Drawn feet (the recorded position plus any solved floor step). */
  readonly foot: ProjectedPoint;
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
export class PadelMatchRenderer {
  public lastContactTelemetry: RenderedContactTelemetry | null = null;
  private readonly actorMetricsMap = new Map<string, ActorRenderMetrics>();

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
    ctx.fillStyle = '#0e141e';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // LAYER 1: Calibrated Indoor Brick Club Court Backdrop (exact same crop matrix as projection!)
    if (pack?.ready) {
      ctx.imageSmoothingEnabled = false;
      const sx = pack.courtImage.naturalWidth * cal.crop.left;
      const sy = pack.courtImage.naturalHeight * cal.crop.top;
      const sw = pack.courtImage.naturalWidth * cal.crop.width;
      const sh = pack.courtImage.naturalHeight * cal.crop.height;
      ctx.drawImage(pack.courtImage, sx, sy, sw, sh, stage.x, stage.y, stage.width, stage.height);

      if (!options.reducedMotion) {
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

    // Pose, reach and racket registration for every athlete, before anything is drawn,
    // so the ground shadows follow the drawn feet and the draw order can use depth.
    const layouts = frame.actors
      .map((actor) => this.layoutAthlete(actor, ballScreen, frame, pack, stage, framing, options))
      .filter((l): l is AthleteLayout => l !== null);

    // LAYER 2: Ground FX — Turf bounce ripples, ground shadows, Alex own-athlete turf marker
    this.renderGroundLayer(ctx, frame, stage, framing, options, layouts);

    // Far-side rear glass impact reflection (behind every athlete and the ball)
    this.renderGlassPlaneHighlight(ctx, frame, stage, framing, 'rear_far');

    // LAYERS 3–6: athletes, ball, net and impact effects in camera-relative depth order.
    this.renderDepthSorted(ctx, frame, layouts, ballScreen, stage, framing, options);

    this.renderGlassPlaneHighlight(ctx, frame, stage, framing, 'rear_near');

    // LAYER 7: Subtle Foreground Near Rear-Glass Glaze
    this.renderForegroundNearGlassGlaze(ctx, stage, framing);

    // LAYER 8: Crisp Turf Nameplates + Optional Dev-Only Contact Overlay
    for (const actor of frame.actors) {
      const drawn = layouts.find((l) => l.actor.id === actor.id);
      const foot = drawn?.foot ?? this.projectActorFoot(actor, stage, framing);
      this.renderTurfNameplate(ctx, actor, foot, stage, options.locale ?? 'en');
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
    // Grounded turf bounce ripples (serve pre-strike bounce + rally floor bounce)
    if (frame.floorBounces && !options.reducedMotion) {
      for (const b of frame.floorBounces) {
        const p = projectCourtToStage(b.x, 0, b.z, stage, framing);
        const rx = (5 + b.progress * 15) * p.scale;
        const ry = rx * 0.38;
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = Math.max(0, (1 - b.progress) * 0.65);
        ctx.lineWidth = Math.max(1, 1.7 * p.scale);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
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
      ctx.fillStyle = `rgba(6, 15, 28, ${0.44 * jumpShrink})`;
      ctx.beginPath();
      ctx.ellipse(ground.x, ground.y + 1, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Restrained personal identity cue beneath Alex's feet (never on partner or opponents!)
      if (actor.isHero) {
        const isActive = frame.activeActorId === actor.id;
        ctx.strokeStyle = isActive ? 'rgba(244, 200, 122, 0.85)' : 'rgba(89, 189, 209, 0.62)';
        ctx.lineWidth = isActive ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y + 1.2, rx * 1.24, ry * 1.28, 0, 0, Math.PI * 2);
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
        const hFactor = Math.max(0.32, 1 - pos.y * 0.16);
        const brx = Math.max(2.1, stage.width * 0.0102 * ballGround.scale * hFactor);
        ctx.save();
        ctx.fillStyle = `rgba(6, 14, 26, ${0.48 * hFactor * ballAlpha})`;
        ctx.beginPath();
        ctx.ellipse(ballGround.x, ballGround.y, brx, brx * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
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
    const { bank, supportedIdentity } = resolveIdentityActionBank(
      pack,
      actor.identity,
      actor.team,
      actor.equipment.jersey,
      actor.equipment.wristband,
    );

    const sequence = bank[actor.action] ?? bank.ready;
    const poseStatus: PoseCoverageStatus =
      actor.identitySupported && supportedIdentity ? sequence.status : 'unsupported';

    let frameIdx = 0;
    if (sequence.frames.length > 1) {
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

    const sprite: ProcessedSprite = sequence.frames[frameIdx]!;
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
        : Math.sin(options.elapsedSec * 2.0 + recordedFoot.x * 0.03) * 0.32 * recordedFoot.scale;
    const crouchPx = options.reducedMotion ? 0 : (actor.kinematics?.crouchPx ?? 0) * recordedFoot.scale;
    const baseLean = options.reducedMotion ? 0 : (actor.kinematics?.leanRad ?? 0);

    // Local coordinates relative to grounded foot pivot (0, 0) so lean never slides planted feet!
    const localDrawX0 = -sprite.anchorX * drawScale0;
    const localDrawY0 = -sprite.anchorY * drawScale0 - strideBob + crouchPx;
    const localHandX0 = localDrawX0 + sprite.handX * drawScale0;
    const localHandY0 = localDrawY0 + sprite.handY * drawScale0;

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
      wristDelta = swingCurve * sequence.wristArcRad * dirSign;
    } else if (!options.reducedMotion) {
      wristDelta = Math.sin(options.elapsedSec * 2.1 + actor.stridePhase * 0.45) * sequence.wristArcRad;
    }

    const racketSet = resolveRacketSet(pack, actor.equipment.racket, actor.equipment.overgrip);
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
    let racketRotation = sprite.racketAngle + wristDelta + baseLean;
    let foot = recordedFoot;
    let ground = this.projectActorGround(actor, stage, framing);
    let floorZ = actor.position.mode === 'world-3d' ? actor.position.z : Number.NaN;
    let racketWorldZ = floorZ;
    let reachWeight = 0;
    let reachTarget: { screen: ProjectedPoint; bound: number; weight: number } | null = null;
    const live = frame.source === 'native-live-match' || frame.source === 'live-practice';
    const strike = actor.strike;
    let wantStep = { x: 0, z: 0, lean: 0 };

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
        const targetScreen = projectCourtToStage(strike.x, strike.y, strike.z, stage, framing);
        const n = sequence.frames.length;
        const contactSprite = sequence.frames[
          Math.min(n - 1, Math.floor(Math.max(0, Math.min(0.999, sequence.contactProgress)) * n))
        ]!;
        const contactScale =
          (stage.height * cal.crop.athleteHeightRatio * recordedFoot.scale * contactSprite.heightScale) /
          Math.max(1, contactSprite.height);
        const chx = (contactSprite.handX - contactSprite.anchorX) * contactScale;
        const chy = (contactSprite.handY - contactSprite.anchorY) * contactScale - strideBob + crouchPx;
        const cosB = Math.cos(baseLean);
        const sinB = Math.sin(baseLean);
        const overhead = actor.action === 'smash' || actor.action === 'bandeja';
        const bounds = authoredSmash ? { ...DEFAULT_REACH_BOUNDS, wristRad: 1.22 } : DEFAULT_REACH_BOUNDS;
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
        });
        wantStep = { x: solved.stepX * weights.body, z: solved.stepZ * weights.body, lean: solved.leanDelta * weights.body };
        reachTarget = { screen: targetScreen, bound: bounds.wristRad, weight: weights.racket };
        // The racket face meets the ball from the striker's side of it: the near
        // team strikes from the camera side, the far team from the far side.
        const faceZ = strike.z + (actor.team === 'near' ? 1 : -1) * RACKET_FACE_DEPTH_M;
        racketWorldZ = floorZ + (faceZ - floorZ) * weights.racket;
        reachWeight = weights.racket;
      }
    }

    // The drawn feet follow the solved step at a bounded foot speed, so a pose change,
    // a missed contact or a basin switch in the solver can never teleport them.
    if (live && actor.position.mode === 'world-3d') {
      const pos = actor.position;
      const sm = this.smoothReachStep(actor.id, wantStep, options.elapsedSec);
      if (sm.x !== 0 || sm.z !== 0 || sm.lean !== 0) {
        leanRad = baseLean + sm.lean;
        racketRotation += sm.lean;
        foot = projectCourtToStage(pos.x + sm.x, pos.jumpY, pos.z + sm.z, stage, framing);
        ground = projectCourtToStage(pos.x + sm.x, 0, pos.z + sm.z, stage, framing);
        floorZ = pos.z + sm.z;
        if (reachWeight === 0) racketWorldZ = floorZ;
      }
    }

    // Sprite geometry at the drawn feet.
    const drawScale = drawScaleAt(foot.scale);
    const k = foot.scale / Math.max(1e-6, recordedFoot.scale);
    const drawW = sprite.width * drawScale;
    const drawH = sprite.height * drawScale;
    const localDrawX = localDrawX0 * k;
    const localDrawY = localDrawY0 * k;
    const localHandX = localHandX0 * k;
    const localHandY = localHandY0 * k;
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
      racketRotation += Math.max(-reachTarget.bound, Math.min(reachTarget.bound, diff)) * reachTarget.weight;
    }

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

    return {
      actor,
      foot,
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
    };
  }

  private readonly reachStep = new Map<string, { x: number; z: number; lean: number; t: number }>();

  /**
   * Rate-limits the drawn reach step. A first frame, a time gap or a rewind snaps to the
   * target, so single-frame renders (contact proofs, screenshots) are unchanged.
   */
  private smoothReachStep(
    id: string,
    want: { x: number; z: number; lean: number },
    now: number,
  ): { x: number; z: number; lean: number } {
    const prev = this.reachStep.get(id);
    const dt = prev ? now - prev.t : Infinity;
    let cur = want;
    if (prev && dt >= 0 && dt <= REACH_CONTINUITY_SEC) {
      const maxM = REACH_FOOT_SPEED_MPS * dt;
      const maxL = REACH_LEAN_SPEED_RPS * dt;
      const dx = want.x - prev.x;
      const dz = want.z - prev.z;
      const d = Math.hypot(dx, dz);
      const k = d > maxM ? maxM / d : 1;
      cur = {
        x: prev.x + dx * k,
        z: prev.z + dz * k,
        lean: prev.lean + Math.max(-maxL, Math.min(maxL, want.lean - prev.lean)),
      };
    } else if (prev && dt >= 0 && dt < 1e-9) {
      cur = prev;
    }
    this.reachStep.set(id, { ...cur, t: now });
    return cur;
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
   * Draws athletes, the ball, the net and impact effects farthest first.
   * Each athlete is one depth item (its authored body and racket order is kept);
   * the ball is placed against the striker's racket face while it is engaged with
   * it, and against every other athlete's body depth otherwise.
   */
  private renderDepthSorted(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    layouts: readonly AthleteLayout[],
    ballScreen: ProjectedPoint,
    stage: StageRect,
    framing: CourtFramingMode,
    options: RendererOptions,
  ): void {
    type Item = { key: number; order: number; draw: () => void };
    const items: Item[] = [];
    const netKey = this.netDepthKey(frame, stage, framing);
    items.push({ key: netKey, order: 1, draw: () => this.renderForegroundNetOverlay(ctx, stage, framing) });

    let ghostOver: AthleteLayout | null = null;
    if (frame.ball.visible) {
      let ballKey = this.ballDepthKey(frame, stage, framing);
      for (const l of layouts) {
        if (l.reachWeight <= 0) continue;
        const nearFace =
          Math.hypot(ballScreen.x - l.sweetSpotX, ballScreen.y - l.sweetSpotY) < l.racketHeightPx * 0.9;
        if (!nearFace) continue;
        // Engaged with this racket: the face decides which of the two is in front.
        const behindFace = ballKey < l.racketDepth;
        if (behindFace && ballKey >= l.depth) ballKey = l.depth - DEPTH_EPSILON;
        if (!behindFace && ballKey <= l.depth) ballKey = l.depth + DEPTH_EPSILON;
        if (behindFace && !l.racketFirst && Math.hypot(ballScreen.x - l.sweetSpotX, ballScreen.y - l.sweetSpotY) <
          l.racketHeightPx * GHOST_FACE_RADIUS_RATIO) {
          ghostOver = l;
        }
      }
      items.push({ key: ballKey, order: 2, draw: () => this.renderBallAndTrail(ctx, frame, ballScreen, stage, framing) });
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
          this.drawAthleteLayout(ctx, l, options, ghostOver === l ? () => this.renderBallThroughFace(ctx, frame, ballScreen, stage) : undefined);
        },
      });
    }

    items.sort((a, b) => a.key - b.key || a.order - b.order);
    for (const item of items) item.draw();
  }

  /**
   * A padel face is solid with holes. When the striker's face is in front of the
   * ball at impact, keep a faint ball visible through it so contact never reads
   * as the ball vanishing.
   */
  private renderBallThroughFace(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    bp: ProjectedPoint,
    stage: StageRect,
  ): void {
    const radius = Math.max(2.6, Math.min(5.0, stage.width * 0.0102 * bp.scale));
    ctx.save();
    ctx.globalAlpha = 0.42 * (frame.ball.opacity ?? 1);
    ctx.fillStyle = '#e6f43c';
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, radius * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawAthleteLayout(
    ctx: CanvasRenderingContext2D,
    l: AthleteLayout,
    options: RendererOptions,
    afterRacket?: () => void,
  ): void {
    const { actor, foot, sprite } = l;
    const drawRacket = () => {
      ctx.save();
      ctx.translate(l.handX, l.handY);
      ctx.rotate(l.racketRotation);

      // Subtle restrained speed arc right at impact peak (off in reduced motion)
      if (
        !options.reducedMotion &&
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
      ctx.drawImage(sprite.canvas, l.localDrawX, l.localDrawY, l.drawW, l.drawH);
      ctx.restore();
    };

    const drawGripFingers = () => {
      if (!sprite.drawGripOverlay) return;
      const r = Math.max(1.4, 2.1 * foot.scale);
      ctx.save();
      ctx.fillStyle = actor.identity === 'mateo' ? '#b87446' : '#cf8c5a';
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
      drawRacket();
      // A ball seen through the strings belongs on the racket face, never on the body.
      afterRacket?.();
      drawGripFingers();
    }
  }

  private renderForegroundNetOverlay(
    ctx: CanvasRenderingContext2D,
    stage: StageRect,
    framing: CourtFramingMode,
  ): void {
    const leftBase = projectCourtToStage(-COURT_WORLD.HALF_W, 0, 0, stage, framing);
    const rightBase = projectCourtToStage(COURT_WORLD.HALF_W, 0, 0, stage, framing);
    const leftTop = projectCourtToStage(-COURT_WORLD.HALF_W, COURT_WORLD.NET_HEIGHT_POST, 0, stage, framing);
    const centerTop = projectCourtToStage(0, COURT_WORLD.NET_HEIGHT_CENTER, 0, stage, framing);
    const rightTop = projectCourtToStage(COURT_WORLD.HALF_W, COURT_WORLD.NET_HEIGHT_POST, 0, stage, framing);
    const topY = Math.min(leftTop.y, centerTop.y, rightTop.y);
    const baseY = leftBase.y;

    ctx.save();
    ctx.fillStyle = 'rgba(13, 24, 38, 0.22)';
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

    ctx.strokeStyle = 'rgba(18, 32, 48, 0.24)';
    ctx.lineWidth = 1;
    for (let y = topY + 4; y < baseY; y += 4.5) {
      ctx.beginPath();
      ctx.moveTo(leftBase.x, y);
      ctx.lineTo(rightBase.x, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(242, 246, 250, 0.9)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(leftTop.x, leftTop.y);
    ctx.quadraticCurveTo(
      centerTop.x,
      centerTop.y * 2 - (leftTop.y + rightTop.y) * 0.5,
      rightTop.x,
      rightTop.y,
    );
    ctx.stroke();
    ctx.restore();
  }

  private renderForegroundNearGlassGlaze(
    ctx: CanvasRenderingContext2D,
    stage: StageRect,
    framing: CourtFramingMode,
  ): void {
    const nearLeft = projectCourtToStage(-COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
    const nearRight = projectCourtToStage(COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
    const topY = nearLeft.y - stage.height * 0.05;
    const h = stage.height * 0.056;

    ctx.save();
    const grad = ctx.createLinearGradient(0, topY, 0, topY + h);
    grad.addColorStop(0, 'rgba(150, 212, 238, 0.10)');
    grad.addColorStop(0.5, 'rgba(120, 195, 226, 0.03)');
    grad.addColorStop(1, 'rgba(120, 195, 226, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(nearLeft.x, topY, nearRight.x - nearLeft.x, h);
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
    const r = (4 + b.progress * 11) * p.scale;
    ctx.save();
    ctx.strokeStyle = b.color;
    ctx.globalAlpha = Math.max(0, (1 - b.progress) * 0.78);
    ctx.lineWidth = Math.max(1.2, 1.8 * p.scale);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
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

  private renderBallAndTrail(
    ctx: CanvasRenderingContext2D,
    frame: MatchRenderFrame,
    bp: ProjectedPoint,
    stage: StageRect,
    framing: CourtFramingMode,
  ): void {
    const ballAlpha = frame.ball.opacity ?? 1;
    const trail = frame.ball.trail;
    const maxSegments = Math.min(trail.length - 1, 8);
    if (maxSegments > 0 && ballAlpha > 0.02) {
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
        const frac = 1 - i / maxSegments;
        ctx.save();
        ctx.strokeStyle = frame.ball.trailColor;
        ctx.globalAlpha = frac * 0.42 * ballAlpha;
        ctx.lineWidth = Math.max(1, 3.8 * pa.scale * frac);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Visual screen-readability ball radius (2.6–5.0 CSS px), strictly independent of
    // physical FIP Rule 3 ball radius (`COURT_WORLD.BALL_RADIUS = 0.0328 m`).
    const radius = Math.max(2.6, Math.min(5.0, stage.width * 0.0102 * bp.scale));
    const squash = frame.ball.squash || 1;

    ctx.save();
    ctx.globalAlpha = ballAlpha;
    ctx.translate(bp.x, bp.y);
    ctx.scale(2 - squash, squash);

    ctx.fillStyle = '#151c27';
    ctx.beginPath();
    ctx.arc(0, 0, radius + 0.95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e6f43c';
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
  ): void {
    const isHero = actor.isHero;
    const fontSize = Math.max(8.5, Math.round((isHero ? 10.5 : 9.2) * (0.74 + 0.28 * foot.scale)));
    const youTag = locale === 'ru' ? 'ВЫ' : 'YOU';
    const label = isHero ? `${actor.displayName} · ${youTag}` : actor.displayName;

    ctx.save();
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const textW = ctx.measureText(label).width;
    const padX = isHero ? 6.5 : 5;
    const boxW = textW + padX * 2;
    const boxH = fontSize + 5;
    const bx = Math.max(stage.x + 4, Math.min(stage.x + stage.width - boxW - 4, foot.x - boxW * 0.5));
    const by = Math.min(stage.y + stage.height - boxH - 4, foot.y + 4.5 * foot.scale);

    ctx.fillStyle = isHero ? 'rgba(13, 30, 38, 0.92)' : 'rgba(13, 21, 32, 0.84)';
    ctx.strokeStyle = isHero ? 'rgba(244, 200, 122, 0.88)' : 'rgba(65, 86, 112, 0.62)';
    ctx.lineWidth = isHero ? 1.2 : 0.9;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isHero ? '#fde6b0' : '#dce7f3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + boxW * 0.5, by + boxH * 0.5 + 0.5);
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
