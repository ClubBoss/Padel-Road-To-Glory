/**
 * Calibrated 20x10m Padel Court Projection for the Integrated Native Match Experience.
 *
 * Single source of truth for mapping regulation 3D padel world coordinates (meters)
 * and PR77 native logical coordinates (300x330) onto the illustrated indoor court artwork
 * (`indoor_padel_court_1796925986122.jpg`, 896x1200).
 *
 * Supports explicit A/B/C spatial composition comparison:
 * - 'B': Prototype reclaimed-attic framing with original athlete scale (0.158).
 * - 'C': Combined court-first framing + calibrated athlete-to-net proportion (0.126),
 *        maximizing playable 20x10m court space on 393px and 320px viewports while
 *        preserving athlete & equipment readability.
 */

export const COURT_WORLD = {
  WIDTH: 10, // X: -5..+5m (regulation 10m)
  LENGTH: 20, // Z: -10..+10m (regulation 20m)
  HALF_W: 5,
  HALF_L: 10,
  NET_HEIGHT_CENTER: 0.88, // FIP regulation center net height
  NET_HEIGHT_POST: 0.92, // FIP regulation post net height
  SERVICE_LINE_Z: 6.95, // Regulation 6.95m from net (3.05m from back glass)
  BACK_GLASS_H: 3.0,
  /** FIP Rule 3 official ball diameter: 6.35–6.77 cm (nominal 6.56 cm = 0.0656 m). */
  BALL_DIAMETER: 0.0656,
  /** Official physical ball radius = BALL_DIAMETER / 2 (3.28 cm = 0.0328 m), separate from screen readability radius. */
  BALL_RADIUS: 0.0328,
  /** Physical trajectory clearance safety buffer above (netTop + BALL_RADIUS), kept separate from physical ball size. */
  NET_CLEARANCE_SAFETY_MARGIN: 0.035,
} as const;

export const NATIVE_COURT_SPEC = {
  width: 300,
  height: 330,
  centerX: 150,
  farRearGlassY: 87,
  nearRearGlassY: 285,
  netY: 186,
  farHalfWidthPx: 74,
  nearHalfWidthPx: 118,
  contactHoldPhase: 0.22,
  backGlassSplitU: 0.68,
} as const;

export type CourtFramingMode = 'B' | 'C' | 'Cplus';

export interface StageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
  depthT: number; // 0 at far baseline (z=-10), 1 at near baseline (z=+10)
}

/**
 * Pixel-measured court landmarks on indoor_padel_court_1796925986122.jpg (896x1200).
 */
export const RAW_COURT_LANDMARKS = {
  imageWidth: 896,
  imageHeight: 1200,
  farY: 0.3933, // Far baseline z = -10.0m (row 472 / 1200)
  netBaseY: 0.6195, // Base of illustrated net at z = 0.0m, y = 0.0m
  netTopY: 0.579, // Top white net tape at z = 0.0m, y = 0.88m (row 695 / 1200)
  nearY: 0.8833, // Near baseline z = +10.0m (row 1060 / 1200)
  farHalfW: 0.251, // Half-width at far baseline (x = ±5.0m)
  nearHalfW: 0.456, // Half-width at near baseline (x = ±5.0m)
  centerX: 0.5,
} as const;

export interface FramingCropSpec {
  readonly mode: CourtFramingMode;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
  /** Fraction of stage height for a 1.0-scale near-baseline athlete (~1.78m tall) */
  readonly athleteHeightRatio: number;
  /** Fraction of stage height for a 1.0-scale upright racket (~0.455m long) */
  readonly racketHeightRatio: number;
}

export const COURT_FRAMING_PRESETS: Record<CourtFramingMode, FramingCropSpec> = {
  // Option B: Reclaimed rafters, original prototype athlete scale
  B: {
    mode: 'B',
    left: 0.036,
    right: 0.036,
    top: 0.088,
    bottom: 0.012,
    width: 0.928,
    height: 0.9,
    athleteHeightRatio: 0.158,
    racketHeightRatio: 0.055,
  },
  // Option C: Court-first framing reclaiming unused upper rafters + calibrated ~2.1x net athlete scale
  C: {
    mode: 'C',
    left: 0.026,
    right: 0.026,
    top: 0.132,
    bottom: 0.008,
    width: 0.948,
    height: 0.86,
    athleteHeightRatio: 0.134,
    racketHeightRatio: 0.048,
  },
  // Option C+: Reclaimed lower screen space + bolder athlete readability without distorting court geometry
  Cplus: {
    mode: 'Cplus',
    left: 0.036,
    right: 0.036,
    top: 0.105,
    bottom: 0.004,
    width: 0.928,
    height: 0.891,
    athleteHeightRatio: 0.140,
    racketHeightRatio: 0.050,
  },
};

export interface CalibratedCourtGeometry {
  readonly mode: CourtFramingMode;
  readonly crop: FramingCropSpec;
  readonly aspectRatio: number;
  readonly farY: number;
  readonly nearY: number;
  readonly farHalfW: number;
  readonly nearHalfW: number;
  readonly centerX: number;
  readonly netBaseY: number;
  readonly netTopY: number;
  readonly perspectiveRatio: number;
  readonly meterHeightAtNear: number;
}

const RAW_NET_T =
  (RAW_COURT_LANDMARKS.netBaseY - RAW_COURT_LANDMARKS.farY) /
  (RAW_COURT_LANDMARKS.nearY - RAW_COURT_LANDMARKS.farY);
const DEPTH_PERSPECTIVE_K = 1 / RAW_NET_T - 1;
const NET_HALF_W_RAW =
  RAW_COURT_LANDMARKS.farHalfW +
  (RAW_COURT_LANDMARKS.nearHalfW - RAW_COURT_LANDMARKS.farHalfW) * RAW_NET_T;
const SCALE_AT_NET = NET_HALF_W_RAW / RAW_COURT_LANDMARKS.nearHalfW;
const RAW_METER_HEIGHT_AT_NEAR =
  (RAW_COURT_LANDMARKS.netBaseY - RAW_COURT_LANDMARKS.netTopY) /
  (COURT_WORLD.NET_HEIGHT_CENTER * SCALE_AT_NET);

function buildCalibration(mode: CourtFramingMode): CalibratedCourtGeometry {
  const crop = COURT_FRAMING_PRESETS[mode];
  const rawToCroppedY = (rawY: number) => (rawY - crop.top) / crop.height;
  const rawToCroppedHalfW = (rawHalfW: number) => rawHalfW / crop.width;

  return {
    mode,
    crop,
    aspectRatio:
      (RAW_COURT_LANDMARKS.imageWidth * crop.width) /
      (RAW_COURT_LANDMARKS.imageHeight * crop.height),
    farY: rawToCroppedY(RAW_COURT_LANDMARKS.farY),
    nearY: rawToCroppedY(RAW_COURT_LANDMARKS.nearY),
    farHalfW: rawToCroppedHalfW(RAW_COURT_LANDMARKS.farHalfW),
    nearHalfW: rawToCroppedHalfW(RAW_COURT_LANDMARKS.nearHalfW),
    centerX: (RAW_COURT_LANDMARKS.centerX - crop.left) / crop.width,
    netBaseY: rawToCroppedY(RAW_COURT_LANDMARKS.netBaseY),
    netTopY: rawToCroppedY(RAW_COURT_LANDMARKS.netTopY),
    perspectiveRatio: DEPTH_PERSPECTIVE_K,
    meterHeightAtNear: RAW_METER_HEIGHT_AT_NEAR / crop.height,
  };
}

export const COURT_CALIBRATIONS: Record<CourtFramingMode, CalibratedCourtGeometry> = {
  B: buildCalibration('B'),
  C: buildCalibration('C'),
  Cplus: buildCalibration('Cplus'),
};

export function getCourtCalibration(mode: CourtFramingMode = 'C'): CalibratedCourtGeometry {
  return COURT_CALIBRATIONS[mode];
}

export function linearToPerspectiveT(u: number, mode: CourtFramingMode = 'C'): number {
  const k = COURT_CALIBRATIONS[mode].perspectiveRatio;
  const denom = k + (1 - k) * u;
  return u / Math.max(0.15, denom);
}

export function perspectiveTToLinear(t: number, mode: CourtFramingMode = 'C'): number {
  const k = COURT_CALIBRATIONS[mode].perspectiveRatio;
  const denom = 1 - (1 - k) * t;
  return (k * t) / Math.max(0.15, denom);
}

/**
 * Projects regulation 3D padel court coordinates (x in [-5..5]m, y >= 0m altitude, z in [-10..10]m)
 * onto exact pixel coordinates inside the rendered court stage rect.
 */
export function projectCourtToStage(
  worldX: number,
  worldY: number,
  worldZ: number,
  stage: StageRect,
  mode: CourtFramingMode = 'C',
): ProjectedPoint {
  const cal = COURT_CALIBRATIONS[mode];
  const u = (worldZ + COURT_WORLD.HALF_L) / COURT_WORLD.LENGTH;
  const clampedU = Math.max(-0.25, Math.min(1.2, u));
  const t = linearToPerspectiveT(clampedU, mode);

  const normYFloor = cal.farY + (cal.nearY - cal.farY) * t;
  const halfWNorm = cal.farHalfW + (cal.nearHalfW - cal.farHalfW) * t;

  const scale = halfWNorm / cal.nearHalfW;
  const normX = cal.centerX + (worldX / COURT_WORLD.HALF_W) * halfWNorm;
  const heightNorm = worldY * cal.meterHeightAtNear * scale;

  return {
    x: stage.x + normX * stage.width,
    y: stage.y + (normYFloor - heightNorm) * stage.height,
    scale,
    depthT: t,
  };
}

/**
 * Projects PR77 native logical SVG court coordinates (300x330, x right, y down)
 * onto the calibrated court stage rectangle using the shared projective homography.
 */
export function projectNativeLogicalToStage(
  nx: number,
  ny: number,
  stage: StageRect,
  mode: CourtFramingMode = 'C',
): ProjectedPoint {
  const depthSpan = Math.max(1, NATIVE_COURT_SPEC.nearRearGlassY - NATIVE_COURT_SPEC.farRearGlassY);
  const rawT = (ny - NATIVE_COURT_SPEC.farRearGlassY) / depthSpan;
  const clampedT = Math.max(-0.22, Math.min(1.18, rawT));

  const nativeHalfWAtT =
    NATIVE_COURT_SPEC.farHalfWidthPx +
    (NATIVE_COURT_SPEC.nearHalfWidthPx - NATIVE_COURT_SPEC.farHalfWidthPx) *
      Math.max(0, Math.min(1, clampedT));

  const normLateral = (nx - NATIVE_COURT_SPEC.centerX) / Math.max(1, nativeHalfWAtT);
  const worldX = normLateral * COURT_WORLD.HALF_W;
  const worldZ = (clampedT * 2 - 1) * COURT_WORLD.HALF_L;

  const projected = projectCourtToStage(worldX, 0, worldZ, stage, mode);
  return {
    ...projected,
    depthT: Math.max(0, Math.min(1, clampedT)),
  };
}

/**
 * Computes the exact centered stage rect preserving the calibrated cropped artwork aspect ratio
 * with zero independent background stretching across 320px, 393px, and desktop containers.
 */
export function computeCourtStageRect(
  canvasW: number,
  canvasH: number,
  mode: CourtFramingMode = 'C',
): StageRect {
  const targetAspect = COURT_CALIBRATIONS[mode].aspectRatio;
  const containerAspect = canvasW / Math.max(1, canvasH);

  if (containerAspect > targetAspect) {
    const height = canvasH;
    const width = height * targetAspect;
    return {
      x: (canvasW - width) * 0.5,
      y: 0,
      width,
      height,
    };
  }
  const width = canvasW;
  const height = width / targetAspect;
  return {
    x: 0,
    y: (canvasH - height) * 0.5,
    width,
    height,
  };
}
