import { ART_TEST_BUILD,localAlphaArtRoute } from '../waveX2/alphaArtBuild';
import { equippedVisualLevel } from '../waveX2/gearLevelArtTest';
import { finishWardrobeSprite,wardrobeFinishLevels } from './gearLevelFinish';
import { catalogArtTestEntry,literalCatalogArtTestEntry } from '../waveX2/catalogArtTest';
import { equipmentAppearance, type EquipmentAppearance } from './equipmentAppearance';
import { authoredKitMotionEnabled, composeAuthoredKitMotion, paintAuthoredKitFrame } from './authoredKitMotion';
import { authoredModelRacket, ownedCourtArtModel,literalGripRacketSet, type CourtArtModel } from './modelRacketArt';
import { dressLiteralWardrobe,literalGarmentSlots,type LiteralGarmentSlots } from './literalWardrobeTest';
import type {
  EquipmentLoadout,
  AthleteActionKind,
  AthleteIdentityId,
  JerseyVisualId,
  OvergripVisualId,
  PoseCoverageStatus,
  RacketVisualId,
  WristbandVisualId,
} from './contract';

import { wornTiers, loadWornMaskAtlas, wornBaseFrame, wornSprite, type WornTiers } from './wornEquipment';
import { PrebakedSpriteSource, fetchPrebakedManifest, prebakedEnabled, prebakedUrl } from './prebakedSprites';
import type { RegionalIdentityId } from './regionalSprites';
import authoredRackets from '../../assets/integrated-match/authored-rackets/manifest.json';
const racketUrls = import.meta.glob('../../assets/integrated-match/authored-rackets/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
import smashManifest from '../../assets/integrated-match/authored-smash/manifest.json';
const smashUrls = import.meta.glob('../../assets/integrated-match/authored-smash/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
import courtUrl from '../../assets/integrated-match/indoor_padel_court_1796925986122.jpg';
import alexRearUrl from '../../assets/integrated-match/alex_rear_actions_1796925987486.jpg';
import alexFrontUrl from '../../assets/integrated-match/alex_front_hero_1796925989466.jpg';
import mateoRearUrl from '../../assets/integrated-match/mateo_rear_actions_1796925989578.jpg';
import rivalsFrontUrl from '../../assets/integrated-match/rivals_mia_leo_actions_1796925991294.jpg';
import racketsBaseUrl from '../../assets/integrated-match/padel_rackets_sprites_1796925990196.jpg';
import alexBackhandGlassUrl from '../../assets/integrated-match/alex_backhand_glass_sheet_1796937153206.jpg';
import alexForehandStrokesUrl from '../../assets/integrated-match/alex_forehand_strokes_sheet_1796937149137.jpg';
import mateoMotionUrl from '../../assets/integrated-match/mateo_full_motion_sheet_1796937148702.jpg';
import miaLeoMotionUrl from '../../assets/integrated-match/mia_leo_full_motion_sheet_1796937151444.jpg';
import noraSamRivalsUrl from '../../assets/integrated-match/nora_sam_rivals_sheet_1796937159593.jpg';
import racketsProUrl from '../../assets/integrated-match/rackets_pro_angles_sheet_1796937151856.jpg';

export const INTEGRATED_ASSET_PATHS = {
  court: courtUrl,
  alexRear: alexRearUrl,
  alexFront: alexFrontUrl,
  mateoRear: mateoRearUrl,
  rivalsFront: rivalsFrontUrl,
  racketsBase: racketsBaseUrl,
  alexBackhandGlass: alexBackhandGlassUrl,
  alexForehandStrokes: alexForehandStrokesUrl,
  mateoMotion: mateoMotionUrl,
  miaLeoMotion: miaLeoMotionUrl,
  noraSamRivals: noraSamRivalsUrl,
  racketsPro: racketsProUrl,
} as const;

export type RacketOrientationKey = 'upright' | 'angled';

export interface SpriteRegionSpec {
  readonly rx: number;
  readonly ry: number;
  readonly rw: number;
  readonly rh: number;
  /** Normalized right-hand grip socket (0..1 of cropped tight bounding box) */
  readonly handX: number;
  readonly handY: number;
  /** Authored base racket rotation in radians (0 = upright) */
  readonly racketAngle: number;
  readonly racketOrientation?: RacketOrientationKey;
  readonly racketBehind?: boolean;
  readonly drawGripOverlay?: boolean;
  readonly heightScale?: number;
}

export interface ProcessedSprite {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  /** Bottom-center sneaker contact anchor in cropped pixels */
  readonly anchorX: number;
  readonly anchorY: number;
  /** Right-hand grip socket in cropped pixels */
  readonly handX: number;
  readonly handY: number;
  readonly racketAngle: number;
  readonly racketOrientation: RacketOrientationKey;
  readonly racketBehind: boolean;
  readonly drawGripOverlay: boolean;
  readonly heightScale: number;
  /** For racket sprites: center of perforated carbon sweet spot relative to grip anchor (px) */
  readonly sweetSpotOffsetX: number;
  readonly sweetSpotOffsetY: number;
}

export interface ActionSequence {
  readonly frames: ReadonlyArray<ProcessedSprite>;
  readonly status: PoseCoverageStatus;
  /** Normalized progress [0..1] where peak contact occurs */
  readonly contactProgress: number;
  /** Smooth wrist articulation arc around the authored per-frame angle (radians) */
  readonly wristArcRad: number;
}

export type IdentityActionBank = Record<AthleteActionKind, ActionSequence>;

export interface ProcessedRacketSet {
  readonly upright: ProcessedSprite;
  readonly angled: ProcessedSprite;
}

export interface IdentityCoverageSummary {
  readonly identity: string;
  readonly label: string;
  readonly registeredActions: ReadonlyArray<AthleteActionKind>;
  readonly approximateActions: ReadonlyArray<AthleteActionKind>;
  readonly notes: string;
}

export interface PadelSpritePack {
  readonly courtImage: HTMLImageElement;
  readonly alexByJersey: Record<JerseyVisualId, Partial<Record<WristbandVisualId, IdentityActionBank>>>;
  readonly prebaked?: PrebakedSpriteSource;
  readonly worn?: WornTiers;
  readonly appearance?: EquipmentAppearance;
  readonly alexSourceImgs?: {
    readonly rear: HTMLImageElement;
    readonly front: HTMLImageElement;
    readonly bg: HTMLImageElement;
    readonly fs: HTMLImageElement;
  };
  readonly alexFrontHero: ProcessedSprite;
  readonly mateo: IdentityActionBank;
  readonly mia: IdentityActionBank;
  readonly leo: IdentityActionBank;
  readonly nora: IdentityActionBank;
  readonly sam: IdentityActionBank;
  regional?: Partial<Record<RegionalIdentityId, IdentityActionBank>>;
  readonly rackets: Record<RacketVisualId, Record<OvergripVisualId, ProcessedRacketSet>>;
  readonly modelRacketArt?: {model:CourtArtModel;grip:OvergripVisualId;set:ProcessedRacketSet};
  readonly literalGripArt?: {id:string;racket:RacketVisualId;grip:OvergripVisualId;set:ProcessedRacketSet};
  readonly coverage: ReadonlyArray<IdentityCoverageSummary>;
  readonly ready: boolean;
}

// ==================== CURATED PER-FRAME REGION SPECS (STRICTLY RIGHT-HANDED, ZERO FACING FLIPS) ====================

const ALEX_REAR_BASE = {
  idle: { rx: 0.02, ry: 0.01, rw: 0.24, rh: 0.49, handX: 0.85, handY: 0.49, racketAngle: 0.44, racketBehind: false, drawGripOverlay: true },
  runA: { rx: 0.27, ry: 0.01, rw: 0.21, rh: 0.49, handX: 0.87, handY: 0.42, racketAngle: 0.42, drawGripOverlay: true },
  runB: { rx: 0.50, ry: 0.01, rw: 0.21, rh: 0.49, handX: 0.87, handY: 0.43, racketAngle: 0.36, drawGripOverlay: true },
  forehand: { rx: 0.02, ry: 0.50, rw: 0.30, rh: 0.49, handX: 0.94, handY: 0.30, racketAngle: 1.02, racketOrientation: 'angled' as const, drawGripOverlay: true },
  wideLunge: { rx: 0.38, ry: 0.50, rw: 0.28, rh: 0.49, handX: 0.94, handY: 0.24, racketAngle: 0.88, racketOrientation: 'angled' as const, drawGripOverlay: true },
};

const ALEX_FRONT_BASE = {
  idle: { rx: 0.01, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.16, handY: 0.62, racketAngle: -2.45, drawGripOverlay: true },
  celebrate: { rx: 0.76, ry: 0.50, rw: 0.23, rh: 0.49, handX: 0.20, handY: 0.12, racketAngle: -0.25, drawGripOverlay: true },
};

// Strictly REAR / REAR-3/4 cells from alex_backhand_glass_sheet (excludes front-facing cells from live play!)
const ALEX_BG_REAR_CELLS = {
  lowDriveRight: { rx: 0.50, ry: 0.01, rw: 0.25, rh: 0.49, handX: 0.94, handY: 0.38, racketAngle: 1.18, racketOrientation: 'angled' as const, drawGripOverlay: true },
  impactRight: { rx: 0.75, ry: 0.01, rw: 0.24, rh: 0.49, handX: 0.95, handY: 0.26, racketAngle: 0.95, racketOrientation: 'angled' as const, drawGripOverlay: true },
  glassWatchCoil: { rx: 0.27, ry: 0.50, rw: 0.21, rh: 0.49, handX: 0.78, handY: 0.46, racketAngle: -0.38, racketBehind: true, drawGripOverlay: true },
  glassScoopUp: { rx: 0.51, ry: 0.50, rw: 0.23, rh: 0.49, handX: 0.92, handY: 0.12, racketAngle: 0.36, racketOrientation: 'angled' as const, drawGripOverlay: true },
};

// All 8 cells of alex_forehand_strokes_sheet are 100% REAR-FACING right-handed athletic poses!
const ALEX_FS_CELLS = {
  readyRear: { rx: 0.02, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.85, handY: 0.49, racketAngle: 0.44, racketBehind: false, drawGripOverlay: true },
  fhExtend: { rx: 0.26, ry: 0.01, rw: 0.26, rh: 0.49, handX: 0.95, handY: 0.29, racketAngle: 1.04, racketOrientation: 'angled' as const, drawGripOverlay: true },
  fhFollowWrap: { rx: 0.54, ry: 0.01, rw: 0.20, rh: 0.49, handX: 0.26, handY: 0.19, racketAngle: -0.78, drawGripOverlay: true },
  lowServe: { rx: 0.76, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.91, handY: 0.61, racketAngle: 1.52, racketOrientation: 'angled' as const, drawGripOverlay: true },
  fhVolleyImpact: { rx: 0.02, ry: 0.50, rw: 0.24, rh: 0.49, handX: 0.95, handY: 0.30, racketAngle: 0.92, racketOrientation: 'angled' as const, drawGripOverlay: true },
  backswingCoil: { rx: 0.26, ry: 0.50, rw: 0.26, rh: 0.49, handX: 0.95, handY: 0.36, racketAngle: 1.24, racketOrientation: 'angled' as const, drawGripOverlay: true },
  overheadReach: { rx: 0.54, ry: 0.50, rw: 0.24, rh: 0.49, handX: 0.95, handY: 0.08, racketAngle: 0.38, racketOrientation: 'angled' as const, drawGripOverlay: true },
  compactRecover: { rx: 0.78, ry: 0.50, rw: 0.20, rh: 0.49, handX: 0.85, handY: 0.42, racketAngle: 0.36, drawGripOverlay: true },
};

// Mateo: 100% rear-facing right-handed sheets (espresso hair normalized)
const MATEO_BASE = {
  idle: { rx: 0.04, ry: 0.02, rw: 0.23, rh: 0.47, handX: 0.87, handY: 0.54, racketAngle: 0.42, drawGripOverlay: true },
  runA: { rx: 0.29, ry: 0.02, rw: 0.20, rh: 0.47, handX: 0.88, handY: 0.40, racketAngle: 0.40, drawGripOverlay: true },
  runB: { rx: 0.50, ry: 0.02, rw: 0.21, rh: 0.47, handX: 0.88, handY: 0.42, racketAngle: 0.34, drawGripOverlay: true },
  forehand: { rx: 0.05, ry: 0.50, rw: 0.27, rh: 0.49, handX: 0.92, handY: 0.42, racketAngle: 1.05, racketOrientation: 'angled' as const, drawGripOverlay: true },
  backhand: { rx: 0.38, ry: 0.50, rw: 0.26, rh: 0.49, handX: 0.14, handY: 0.34, racketAngle: -1.04, racketOrientation: 'angled' as const, drawGripOverlay: true },
  overhead: { rx: 0.73, ry: 0.26, rw: 0.24, rh: 0.72, handX: 0.86, handY: 0.08, racketAngle: 0.25, racketOrientation: 'angled' as const, heightScale: 1.24, drawGripOverlay: true },
};

const MATEO_NEW_CELLS = {
  ready: { rx: 0.02, ry: 0.01, rw: 0.21, rh: 0.49, handX: 0.86, handY: 0.55, racketAngle: 0.44, drawGripOverlay: true },
  runRight: { rx: 0.25, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.92, handY: 0.35, racketAngle: 0.38, drawGripOverlay: true },
  runLeft: { rx: 0.51, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.81, handY: 0.46, racketAngle: 0.52, drawGripOverlay: true },
  fhImpact: { rx: 0.75, ry: 0.01, rw: 0.24, rh: 0.49, handX: 0.95, handY: 0.34, racketAngle: 1.04, racketOrientation: 'angled' as const, drawGripOverlay: true },
  bhTurnPrep: { rx: 0.00, ry: 0.50, rw: 0.25, rh: 0.49, handX: 0.94, handY: 0.44, racketAngle: 1.18, drawGripOverlay: true },
  volleyPunch: { rx: 0.26, ry: 0.50, rw: 0.27, rh: 0.49, handX: 0.95, handY: 0.30, racketAngle: 0.88, racketOrientation: 'angled' as const, drawGripOverlay: true },
  glassScoop: { rx: 0.54, ry: 0.50, rw: 0.22, rh: 0.49, handX: 0.92, handY: 0.16, racketAngle: 0.40, racketOrientation: 'angled' as const, drawGripOverlay: true },
  celebrate: { rx: 0.78, ry: 0.50, rw: 0.21, rh: 0.49, handX: 0.92, handY: 0.14, racketAngle: 0.18, drawGripOverlay: true },
};

// Far rivals: Mia, Leo, Nora, Sam (front-facing right-handed)
const MIA_BASE = {
  idle: { rx: 0.02, ry: 0.01, rw: 0.22, rh: 0.49, handX: 0.12, handY: 0.62, racketAngle: -2.35, drawGripOverlay: true },
  run: { rx: 0.27, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.20, handY: 0.50, racketAngle: -1.85, drawGripOverlay: true },
  crossReach: { rx: 0.52, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.91, handY: 0.40, racketAngle: 1.05, racketOrientation: 'angled' as const, drawGripOverlay: true },
};

const MIA_NEW = {
  ready: { rx: 0.03, ry: 0.01, rw: 0.20, rh: 0.49, handX: 0.11, handY: 0.62, racketAngle: -2.35, drawGripOverlay: true },
  run: { rx: 0.27, ry: 0.01, rw: 0.22, rh: 0.49, handX: 0.20, handY: 0.51, racketAngle: -1.82, drawGripOverlay: true },
  bhCross: { rx: 0.52, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.92, handY: 0.40, racketAngle: 1.05, racketOrientation: 'angled' as const, drawGripOverlay: true },
  glassTurn: { rx: 0.76, ry: 0.01, rw: 0.22, rh: 0.49, handX: 0.92, handY: 0.12, racketAngle: 0.35, racketOrientation: 'angled' as const, drawGripOverlay: true },
};

const LEO_BASE = {
  idle: { rx: 0.02, ry: 0.50, rw: 0.22, rh: 0.49, handX: 0.12, handY: 0.62, racketAngle: -2.35, drawGripOverlay: true },
  run: { rx: 0.27, ry: 0.50, rw: 0.22, rh: 0.49, handX: 0.18, handY: 0.52, racketAngle: -1.82, drawGripOverlay: true },
  bhCross: { rx: 0.52, ry: 0.50, rw: 0.23, rh: 0.49, handX: 0.92, handY: 0.39, racketAngle: 1.05, racketOrientation: 'angled' as const, drawGripOverlay: true },
  fhLeft: { rx: 0.75, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.09, handY: 0.25, racketAngle: -1.08, racketOrientation: 'angled' as const, drawGripOverlay: true },
  overhead: { rx: 0.76, ry: 0.50, rw: 0.23, rh: 0.49, handX: 0.91, handY: 0.08, racketAngle: 0.48, racketOrientation: 'angled' as const, heightScale: 1.12, drawGripOverlay: true },
};

const LEO_NEW = {
  ready: { rx: 0.03, ry: 0.50, rw: 0.20, rh: 0.49, handX: 0.11, handY: 0.62, racketAngle: -2.35, drawGripOverlay: true },
  run: { rx: 0.27, ry: 0.50, rw: 0.22, rh: 0.49, handX: 0.18, handY: 0.52, racketAngle: -1.82, drawGripOverlay: true },
  bhCross: { rx: 0.52, ry: 0.50, rw: 0.23, rh: 0.49, handX: 0.92, handY: 0.41, racketAngle: 1.02, racketOrientation: 'angled' as const, drawGripOverlay: true },
  glassTurn: { rx: 0.77, ry: 0.50, rw: 0.22, rh: 0.49, handX: 0.94, handY: 0.08, racketAngle: 0.42, racketOrientation: 'angled' as const, drawGripOverlay: true },
};

const NORA_CELLS = {
  ready: { rx: 0.04, ry: 0.01, rw: 0.20, rh: 0.49, handX: 0.11, handY: 0.62, racketAngle: -2.35, drawGripOverlay: true },
  run: { rx: 0.27, ry: 0.01, rw: 0.22, rh: 0.49, handX: 0.21, handY: 0.52, racketAngle: -1.82, drawGripOverlay: true },
  drive: { rx: 0.52, ry: 0.01, rw: 0.23, rh: 0.49, handX: 0.92, handY: 0.41, racketAngle: 1.04, racketOrientation: 'angled' as const, drawGripOverlay: true },
  glassReach: { rx: 0.76, ry: 0.01, rw: 0.22, rh: 0.49, handX: 0.93, handY: 0.49, racketAngle: 1.22, racketOrientation: 'angled' as const, drawGripOverlay: true },
};

const SAM_CELLS = {
  ready: { rx: 0.04, ry: 0.50, rw: 0.20, rh: 0.49, handX: 0.11, handY: 0.63, racketAngle: -2.35, drawGripOverlay: true },
  run: { rx: 0.27, ry: 0.50, rw: 0.22, rh: 0.49, handX: 0.18, handY: 0.53, racketAngle: -1.82, drawGripOverlay: true },
  drive: { rx: 0.52, ry: 0.50, rw: 0.23, rh: 0.49, handX: 0.92, handY: 0.42, racketAngle: 1.02, racketOrientation: 'angled' as const, drawGripOverlay: true },
  overhead: { rx: 0.76, ry: 0.50, rw: 0.22, rh: 0.49, handX: 0.93, handY: 0.09, racketAngle: 0.45, racketOrientation: 'angled' as const, heightScale: 1.12, drawGripOverlay: true },
};

const RACKET_SPECS = {
  northglassUpright: { rx: 0.01, ry: 0.01, rw: 0.23, rh: 0.48, gripX: 0.50, gripY: 0.87, sweetX: 0.50, sweetY: 0.30 },
  northglassAngled: { rx: 0.24, ry: 0.02, rw: 0.25, rh: 0.47, gripX: 0.25, gripY: 0.82, sweetX: 0.62, sweetY: 0.33 },
  backyardUpright: { rx: 0.01, ry: 0.51, rw: 0.23, rh: 0.48, gripX: 0.50, gripY: 0.87, sweetX: 0.50, sweetY: 0.30 },
  backyardAngled: { rx: 0.24, ry: 0.52, rw: 0.25, rh: 0.47, gripX: 0.25, gripY: 0.82, sweetX: 0.62, sweetY: 0.33 },
  graphiteUpright: { rx: 0.01, ry: 0.51, rw: 0.23, rh: 0.48, gripX: 0.50, gripY: 0.87, sweetX: 0.50, sweetY: 0.30 },
  graphiteAngled: { rx: 0.74, ry: 0.51, rw: 0.25, rh: 0.48, gripX: 0.25, gripY: 0.82, sweetX: 0.62, sweetY: 0.33 },
} as const;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load integrated sprite asset: ${src}`));
    img.src = src;
  });
}

interface ExtractOptions {
  handX: number;
  handY: number;
  racketAngle: number;
  racketOrientation?: RacketOrientationKey;
  racketBehind?: boolean;
  drawGripOverlay?: boolean;
  heightScale?: number;
  jerseyTint?: JerseyVisualId;
  wristbandTint?: WristbandVisualId;
  overgripTint?: OvergripVisualId;
  darkenHairToEspresso?: boolean;
  customAnchorX?: number;
  customAnchorY?: number;
  sweetSpotX?: number;
  sweetSpotY?: number;
}

function extractChromaKeyedSprite(
  img: HTMLImageElement,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  options: ExtractOptions,
): ProcessedSprite {
  const sx = Math.floor(rx * img.naturalWidth);
  const sy = Math.floor(ry * img.naturalHeight);
  const sw = Math.max(4, Math.floor(rw * img.naturalWidth));
  const sh = Math.max(4, Math.floor(rh * img.naturalHeight));

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = ctx.getImageData(0, 0, sw, sh);
  const data = imgData.data;
  const alphaMask = new Uint8Array(sw * sh);

  for (let i = 0; i < sw * sh; i++) {
    const idx = i * 4;
    const r = data[idx]!;
    const g = data[idx + 1]!;
    const b = data[idx + 2]!;
    const py = Math.floor(i / sw);
    const normY = py / sh;

    const magentaExcess = Math.min(r, b) - g;
    const isPastelPinkBg = r > 228 && b > 228 && g > 140 && magentaExcess > 40 && Math.abs(r - b) < 28;
    const isMagentaBg = (magentaExcess > 68 && r > 122 && b > 122) || isPastelPinkBg;
    const isSoftMagentaHalo =
      (magentaExcess > 32 && r > 108 && b > 108 && Math.abs(r - b) < 76) ||
      (r > 205 && b > 205 && magentaExcess > 24 && Math.abs(r - b) < 35);

    if (isMagentaBg) {
      data[idx + 3] = 0;
      alphaMask[i] = 0;
    } else if (isSoftMagentaHalo) {
      const keep = Math.max(0, Math.min(1, (66 - magentaExcess) / 36));
      if (keep < 0.4) {
        data[idx + 3] = 0;
        alphaMask[i] = 0;
      } else {
        data[idx] = Math.round(r * 0.25);
        data[idx + 1] = Math.round(g * 0.32);
        data[idx + 2] = Math.round(b * 0.30);
        data[idx + 3] = Math.round(255 * keep);
        alphaMask[i] = data[idx + 3]!;
      }
    } else {
      alphaMask[i] = 255;

      if (options.darkenHairToEspresso && normY < 0.23) {
        if (r > b + 20 && r > 75 && r < 185 && g > 38 && g < 125 && b < 78) {
          data[idx] = Math.round(r * 0.56);
          data[idx + 1] = Math.round(g * 0.52);
          data[idx + 2] = Math.round(b * 0.56);
        }
      }

      if (options.jerseyTint && options.jerseyTint !== 'starter') {
        if (g > r + 14 && b > r + 12 && g > 52 && r < 145 && normY > 0.14 && normY < 0.62) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const norm = Math.max(0.22, Math.min(1.25, lum / 112));
          if (options.jerseyTint === 'backyard') {
            data[idx] = Math.min(255, Math.round(208 * norm));
            data[idx + 1] = Math.min(255, Math.round(98 * norm));
            data[idx + 2] = Math.min(255, Math.round(42 * norm));
          } else if (options.jerseyTint === 'club_slate') {
            data[idx] = Math.min(255, Math.round(78 * norm));
            data[idx + 1] = Math.min(255, Math.round(104 * norm));
            data[idx + 2] = Math.min(255, Math.round(138 * norm));
          }
        }
      }

      if (options.wristbandTint && options.wristbandTint !== 'navy') {
        const px = (i % sw) / sw;
        const distHand = Math.hypot(px - options.handX, normY - options.handY);
        if (distHand < 0.11 && b > r + 8 && b > 48 && r < 72 && g < 86) {
          const lum = (r + g + b) / 3;
          const n = Math.max(0.45, Math.min(1.3, lum / 64));
          if (options.wristbandTint === 'teal') {
            data[idx] = Math.min(255, Math.round(42 * n));
            data[idx + 1] = Math.min(255, Math.round(176 * n));
            data[idx + 2] = Math.min(255, Math.round(196 * n));
          } else if (options.wristbandTint === 'amber') {
            data[idx] = Math.min(255, Math.round(224 * n));
            data[idx + 1] = Math.min(255, Math.round(138 * n));
            data[idx + 2] = Math.min(255, Math.round(52 * n));
          }
        }
      }

      if (options.overgripTint && options.overgripTint !== 'cream' && normY > 0.62) {
        if (r > 135 && g > 125 && b > 95 && Math.abs(r - g) < 35) {
          const lum = (r + g + b) / 3;
          const n = Math.max(0.4, Math.min(1.15, lum / 185));
          if (options.overgripTint === 'teal') {
            data[idx] = Math.min(255, Math.round(62 * n));
            data[idx + 1] = Math.min(255, Math.round(176 * n));
            data[idx + 2] = Math.min(255, Math.round(192 * n));
          } else if (options.overgripTint === 'coral') {
            data[idx] = Math.min(255, Math.round(224 * n));
            data[idx + 1] = Math.min(255, Math.round(108 * n));
            data[idx + 2] = Math.min(255, Math.round(74 * n));
          }
        }
      }
    }
  }

  let minX = sw;
  let minY = sh;
  let maxX = 0;
  let maxY = 0;

  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const i = y * sw + x;
      if (alphaMask[i]! > 140) {
        const neighbors =
          (alphaMask[i - 1]! > 100 ? 1 : 0) +
          (alphaMask[i + 1]! > 100 ? 1 : 0) +
          (alphaMask[i - sw]! > 100 ? 1 : 0) +
          (alphaMask[i + sw]! > 100 ? 1 : 0);
        if (neighbors >= 2) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        } else {
          data[i * 4 + 3] = 0;
        }
      } else if (alphaMask[i]! > 0) {
        const idx = i * 4;
        const g = data[idx + 1]!;
        if (data[idx]! > g + 22 && data[idx + 2]! > g + 22) {
          data[idx] = Math.round(g * 0.65);
          data[idx + 2] = Math.round(g * 0.7);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = sw - 1;
    maxY = sh - 1;
  }

  const pad = 2;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(sw - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(sh - cropY, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(work, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  let footSumX = 0;
  let footCount = 0;
  const footStartY = Math.max(cropY, maxY - Math.max(4, Math.floor((maxY - minY) * 0.12)));
  for (let y = footStartY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (alphaMask[y * sw + x]! > 180) {
        footSumX += x - cropX;
        footCount++;
      }
    }
  }

  const isRacketSprite = options.sweetSpotX !== undefined;

  let anchorX: number;
  let anchorY: number;
  if (isRacketSprite) {
    let gripSumX = 0;
    let gripSumY = 0;
    let gripCount = 0;
    const gripStartY = Math.max(cropY, maxY - Math.max(5, Math.floor((maxY - minY) * 0.18)));
    for (let y = gripStartY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (alphaMask[y * sw + x]! > 180) {
          gripSumX += x - cropX;
          gripSumY += y - cropY;
          gripCount++;
        }
      }
    }
    anchorX =
      gripCount > 0
        ? gripSumX / gripCount
        : options.customAnchorX !== undefined
          ? options.customAnchorX * cropW
          : cropW * 0.5;
    anchorY =
      gripCount > 0
        ? gripSumY / gripCount
        : options.customAnchorY !== undefined
          ? options.customAnchorY * cropH
          : cropH * 0.87;
  } else {
    anchorX =
      options.customAnchorX !== undefined
        ? options.customAnchorX * cropW
        : footCount > 0
          ? footSumX / footCount
          : cropW * 0.5;
    anchorY =
      options.customAnchorY !== undefined ? options.customAnchorY * cropH : cropH - 2;
  }

  let snappedHandX = options.handX * cropW;
  let snappedHandY = options.handY * cropH;
  if (!isRacketSprite) {
    const targetX = cropX + snappedHandX;
    const targetY = cropY + snappedHandY;
    const searchRad = Math.max(12, Math.round(cropW * 0.34));
    const minSX = Math.max(minX, Math.floor(targetX - searchRad));
    const maxSX = Math.min(maxX, Math.ceil(targetX + searchRad));
    const minSY = Math.max(minY, Math.floor(targetY - searchRad));
    const maxSY = Math.min(maxY, Math.ceil(targetY + searchRad));

    let bestSkinDist = Infinity;
    let bestSkinX = targetX;
    let bestSkinY = targetY;
    let bestSolidDist = Infinity;
    let bestSolidX = targetX;
    let bestSolidY = targetY;

    for (let y = minSY; y <= maxSY; y += 2) {
      for (let x = minSX; x <= maxSX; x += 2) {
        const idx = y * sw + x;
        if (alphaMask[idx]! < 200) continue;
        const solidNeighbors =
          (x > 0 && alphaMask[idx - 1]! > 180 ? 1 : 0) +
          (x < sw - 1 && alphaMask[idx + 1]! > 180 ? 1 : 0) +
          (y > 0 && alphaMask[idx - sw]! > 180 ? 1 : 0) +
          (y < sh - 1 && alphaMask[idx + sw]! > 180 ? 1 : 0);
        if (solidNeighbors < 3) continue;

        const d2 = (x - targetX) * (x - targetX) + (y - targetY) * (y - targetY);
        if (d2 < bestSolidDist) {
          bestSolidDist = d2;
          bestSolidX = x;
          bestSolidY = y;
        }

        const p4 = idx * 4;
        const r = data[p4]!;
        const g = data[p4 + 1]!;
        const b = data[p4 + 2]!;
        const isSkin = r > 110 && r > g + 8 && g > b + 4 && r - b > 18 && b < 170;
        if (isSkin && d2 < bestSkinDist) {
          bestSkinDist = d2;
          bestSkinX = x;
          bestSkinY = y;
        }
      }
    }

    if (bestSkinDist < Infinity) {
      snappedHandX = bestSkinX - cropX;
      snappedHandY = bestSkinY - cropY;
    } else if (bestSolidDist < Infinity) {
      snappedHandX = bestSolidX - cropX;
      snappedHandY = bestSolidY - cropY;
    }
  }

  let computedHeightScale = options.heightScale ?? 1.0;
  if (!isRacketSprite && options.heightScale === undefined) {
    const rowCounts: number[] = [];
    for (let y = minY; y <= maxY; y += 2) {
      let c = 0;
      for (let x = minX; x <= maxX; x += 2) {
        if (alphaMask[y * sw + x]! > 180) c++;
      }
      rowCounts.push(c);
    }
    const sorted = [...rowCounts].sort((a, b) => a - b);
    const medianW = sorted[Math.floor(sorted.length * 0.55)] || 1;
    const headThresh = Math.max(2, medianW * 0.34);
    let coreTopRel = 0;
    for (let i = 0; i < rowCounts.length; i++) {
      if (rowCounts[i]! >= headThresh) {
        coreTopRel = i * 2;
        break;
      }
    }
    const totalSpan = Math.max(1, maxY - minY + 1);
    const coreSpan = Math.max(totalSpan * 0.68, totalSpan - coreTopRel);
    computedHeightScale = Math.max(0.96, Math.min(1.26, totalSpan / coreSpan));
  }

  const sweetSpotOffsetX =
    options.sweetSpotX !== undefined ? options.sweetSpotX * cropW - anchorX : 0;
  const sweetSpotOffsetY =
    options.sweetSpotY !== undefined ? options.sweetSpotY * cropH - anchorY : -cropH * 0.58;

  return {
    canvas: cropped,
    width: cropW,
    height: cropH,
    anchorX,
    anchorY,
    handX: snappedHandX,
    handY: snappedHandY,
    racketAngle: options.racketAngle,
    racketOrientation: options.racketOrientation ?? 'upright',
    racketBehind: Boolean(options.racketBehind),
    drawGripOverlay: options.drawGripOverlay ?? true,
    heightScale: computedHeightScale,
    sweetSpotOffsetX,
    sweetSpotOffsetY,
  };
}

function extractSpec(
  img: HTMLImageElement,
  spec: SpriteRegionSpec,
  extra?: Partial<ExtractOptions>,
): ProcessedSprite {
  return extractChromaKeyedSprite(img, spec.rx, spec.ry, spec.rw, spec.rh, {
    handX: spec.handX,
    handY: spec.handY,
    racketAngle: spec.racketAngle,
    racketOrientation: spec.racketOrientation,
    racketBehind: spec.racketBehind,
    drawGripOverlay: spec.drawGripOverlay,
    heightScale: spec.heightScale,
    ...extra,
  });
}

type AuthoredAlexFrames = Record<keyof typeof smashManifest.frames, ProcessedSprite>;

function buildAlexActionBank(
  alexRearImg: HTMLImageElement,
  alexFrontImg: HTMLImageElement,
  alexBgImg: HTMLImageElement,
  alexFsImg: HTMLImageElement,
  jerseyTint: JerseyVisualId,
  wristbandTint: WristbandVisualId,
  authoredAlexFrames?: AuthoredAlexFrames,
): IdentityActionBank {
  const extra: Partial<ExtractOptions> = { jerseyTint, wristbandTint };

  const rearIdle = extractSpec(alexRearImg, ALEX_REAR_BASE.idle, extra);
  const runA = extractSpec(alexRearImg, ALEX_REAR_BASE.runA, extra);
  const runB = extractSpec(alexRearImg, ALEX_REAR_BASE.runB, extra);
  const rearFh = extractSpec(alexRearImg, ALEX_REAR_BASE.forehand, extra);
  const rearWide = extractSpec(alexRearImg, ALEX_REAR_BASE.wideLunge, extra);
  const frontCelebrate = extractSpec(alexFrontImg, ALEX_FRONT_BASE.celebrate, extra);

  const bgLowDrive = extractSpec(alexBgImg, ALEX_BG_REAR_CELLS.lowDriveRight, extra);
  const bgImpactRight = extractSpec(alexBgImg, ALEX_BG_REAR_CELLS.impactRight, extra);
  const bgGlassWatch = extractSpec(alexBgImg, ALEX_BG_REAR_CELLS.glassWatchCoil, extra);
  const bgGlassScoop = extractSpec(alexBgImg, ALEX_BG_REAR_CELLS.glassScoopUp, extra);

  const fsReady = extractSpec(alexFsImg, ALEX_FS_CELLS.readyRear, extra);
  const fsFhExtend = extractSpec(alexFsImg, ALEX_FS_CELLS.fhExtend, extra);
  const fsFhWrap = extractSpec(alexFsImg, ALEX_FS_CELLS.fhFollowWrap, extra);
  const fsLowServe = extractSpec(alexFsImg, ALEX_FS_CELLS.lowServe, extra);
  const fsFhVolley = extractSpec(alexFsImg, ALEX_FS_CELLS.fhVolleyImpact, extra);
  const fsBackswingCoil = extractSpec(alexFsImg, ALEX_FS_CELLS.backswingCoil, extra);
  const fsOverheadReach = extractSpec(alexFsImg, ALEX_FS_CELLS.overheadReach, extra);
  const fsCompactRecover = extractSpec(alexFsImg, ALEX_FS_CELLS.compactRecover, extra);

  return {
    ready: { frames: [rearIdle], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    split_step: { frames: [fsReady, fsCompactRecover], status: 'registered', contactProgress: 0.5, wristArcRad: 0.04 },
    // 4-beat continuous stride cycle with grounded passing stance (eliminates choppy 2-frame pop)
    run_right: { frames: [runA, fsCompactRecover, runB, fsCompactRecover], status: 'registered', contactProgress: 0.5, wristArcRad: 0.06 },
    // Non-mirrored lateral recovery preserving right-handedness (explicitly approximate)
    run_left: { frames: [runB, fsCompactRecover, runA, fsCompactRecover], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.06 },

    // 5-frame 100% rear-facing biomechanical sequences: plant -> coil -> accel/impact -> follow -> recovery
    forehand: {
      frames: [fsReady, fsBackswingCoil, bgLowDrive, bgImpactRight, fsFhWrap],
      status: 'registered',
      contactProgress: 0.46,
      wristArcRad: 0.28,
    },
    backhand: {
      frames: [fsReady, bgGlassWatch, bgGlassWatch, fsCompactRecover],
      status: 'approximate',
      contactProgress: 0.46,
      wristArcRad: 0.25,
    },
    serve: {
      frames: authoredAlexFrames
        ? [fsReady, authoredAlexFrames.serve_drop, authoredAlexFrames.serve_contact_low, authoredAlexFrames.serve_follow, fsCompactRecover]
        : [fsReady, fsLowServe, bgLowDrive, fsFhExtend, fsFhWrap],
      status: 'registered',
      contactProgress: 0.46,
      wristArcRad: 0.26,
    },
    volley_fh: {
      frames: [fsCompactRecover, fsBackswingCoil, fsFhVolley, fsFhExtend, fsCompactRecover],
      status: 'registered',
      contactProgress: 0.46,
      wristArcRad: 0.18,
    },
    volley_bh: {
      frames: [fsCompactRecover, bgGlassWatch, bgGlassWatch, fsCompactRecover],
      status: 'approximate',
      contactProgress: 0.46,
      wristArcRad: 0.18,
    },
    lob: {
      frames: [fsReady, fsLowServe, rearFh, bgGlassScoop, fsCompactRecover],
      status: 'registered',
      contactProgress: 0.46,
      wristArcRad: 0.28,
    },
    // Contact lands on the overhead reach (index 2 at contactProgress 0.45), as in every
    // other identity's bandeja; the wide lunge is the follow-through, not the contact.
    bandeja: {
      frames: [fsCompactRecover, fsOverheadReach, fsOverheadReach, rearWide, fsFhWrap],
      status: 'registered',
      contactProgress: 0.45,
      wristArcRad: 0.24,
    },
    smash: {
      frames: authoredAlexFrames
        ? [fsCompactRecover, authoredAlexFrames.overhead_load, authoredAlexFrames.overhead_contact_extended,
          authoredAlexFrames.overhead_follow, authoredAlexFrames.overhead_land_recover]
        : [fsCompactRecover, bgGlassScoop, fsOverheadReach, fsFhExtend, fsFhWrap],
      status: 'registered',
      contactProgress: 0.46,
      wristArcRad: 0.3,
    },
    glass_watch: {
      frames: [bgGlassWatch],
      status: 'registered',
      contactProgress: 0.5,
      wristArcRad: 0.03,
    },
    glass_recover_fh: {
      frames: [bgGlassWatch, fsLowServe, bgLowDrive, bgGlassScoop, fsCompactRecover],
      status: 'registered',
      contactProgress: 0.46,
      wristArcRad: 0.26,
    },
    glass_recover_bh: {
      frames: [bgGlassWatch, fsCompactRecover, bgGlassWatch, fsCompactRecover],
      status: 'approximate',
      contactProgress: 0.46,
      wristArcRad: 0.24,
    },
    celebrate: {
      frames: [bgGlassScoop, frontCelebrate],
      status: 'registered',
      contactProgress: 0.5,
      wristArcRad: 0.08,
    },
    defeat: {
      frames: [rearIdle],
      status: 'approximate',
      contactProgress: 0.5,
      wristArcRad: 0.02,
    },
  };
}

function buildMateoActionBank(
  mateoRearImg: HTMLImageElement,
  mateoMotionImg: HTMLImageElement,
): IdentityActionBank {
  const darkHair: Partial<ExtractOptions> = { darkenHairToEspresso: true };

  const idle = extractSpec(mateoRearImg, MATEO_BASE.idle);
  const runA = extractSpec(mateoRearImg, MATEO_BASE.runA);
  const runB = extractSpec(mateoRearImg, MATEO_BASE.runB);
  const fh = extractSpec(mateoRearImg, MATEO_BASE.forehand);
  const bh = extractSpec(mateoRearImg, MATEO_BASE.backhand);
  const overhead = extractSpec(mateoRearImg, MATEO_BASE.overhead);

  const mReady = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.ready, darkHair);
  const mRunR = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.runRight, darkHair);
  const mRunL = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.runLeft, darkHair);
  const mFh = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.fhImpact, darkHair);
  const mBhPrep = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.bhTurnPrep, darkHair);
  const mVolley = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.volleyPunch, darkHair);
  const mGlassScoop = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.glassScoop, darkHair);
  const mCelebrate = extractSpec(mateoMotionImg, MATEO_NEW_CELLS.celebrate, darkHair);

  return {
    ready: { frames: [idle], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    split_step: { frames: [idle, mReady], status: 'registered', contactProgress: 0.5, wristArcRad: 0.04 },
    run_right: { frames: [runA, mReady, runB, mReady], status: 'registered', contactProgress: 0.5, wristArcRad: 0.06 },
    run_left: { frames: [mRunL, mReady, mRunR, mReady], status: 'registered', contactProgress: 0.5, wristArcRad: 0.06 },
    forehand: { frames: [mReady, mBhPrep, fh, mFh, mReady], status: 'registered', contactProgress: 0.46, wristArcRad: 0.26 },
    backhand: { frames: [idle, mBhPrep, bh, mReady, idle], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    serve: { frames: [mReady, mBhPrep, fh, mFh, mReady], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    volley_fh: { frames: [mReady, mVolley, mFh, mReady], status: 'registered', contactProgress: 0.44, wristArcRad: 0.18 },
    volley_bh: { frames: [idle, bh, mReady], status: 'approximate', contactProgress: 0.44, wristArcRad: 0.18 },
    lob: { frames: [mReady, fh, mGlassScoop, mReady], status: 'registered', contactProgress: 0.46, wristArcRad: 0.26 },
    bandeja: { frames: [mReady, mGlassScoop, overhead, mVolley, mReady], status: 'registered', contactProgress: 0.45, wristArcRad: 0.24 },
    smash: { frames: [mReady, mGlassScoop, overhead, mCelebrate, mReady], status: 'registered', contactProgress: 0.46, wristArcRad: 0.28 },
    glass_watch: { frames: [mBhPrep], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    glass_recover_fh: { frames: [mBhPrep, fh, mGlassScoop, mReady], status: 'registered', contactProgress: 0.46, wristArcRad: 0.26 },
    glass_recover_bh: { frames: [mBhPrep, bh, mGlassScoop, mReady], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    celebrate: { frames: [mCelebrate], status: 'registered', contactProgress: 0.5, wristArcRad: 0.08 },
    defeat: { frames: [idle], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.02 },
  };
}

function buildMiaActionBank(
  rivalsImg: HTMLImageElement,
  miaLeoMotionImg: HTMLImageElement,
): IdentityActionBank {
  const idle = extractSpec(rivalsImg, MIA_BASE.idle);
  const runA = extractSpec(rivalsImg, MIA_BASE.run);
  const crossBase = extractSpec(rivalsImg, MIA_BASE.crossReach);

  const ready = extractSpec(miaLeoMotionImg, MIA_NEW.ready);
  const runB = extractSpec(miaLeoMotionImg, MIA_NEW.run);
  const bhCross = extractSpec(miaLeoMotionImg, MIA_NEW.bhCross);
  const glassTurn = extractSpec(miaLeoMotionImg, MIA_NEW.glassTurn);

  return {
    ready: { frames: [ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    split_step: { frames: [ready, idle], status: 'registered', contactProgress: 0.5, wristArcRad: 0.04 },
    run_right: { frames: [runB, ready, runA, idle], status: 'registered', contactProgress: 0.5, wristArcRad: 0.06 },
    run_left: { frames: [runA, idle, runB, ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.06 },
    forehand: { frames: [ready, bhCross, crossBase, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    backhand: { frames: [ready, bhCross, crossBase, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.22 },
    serve: { frames: [ready, bhCross, crossBase, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.22 },
    volley_fh: { frames: [ready, crossBase, bhCross, ready], status: 'approximate', contactProgress: 0.44, wristArcRad: 0.16 },
    volley_bh: { frames: [ready, bhCross, ready], status: 'approximate', contactProgress: 0.44, wristArcRad: 0.16 },
    lob: { frames: [ready, bhCross, glassTurn, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    bandeja: { frames: [ready, glassTurn, bhCross, ready], status: 'registered', contactProgress: 0.45, wristArcRad: 0.22 },
    smash: { frames: [ready, glassTurn, bhCross, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.26 },
    glass_watch: { frames: [glassTurn], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    glass_recover_fh: { frames: [glassTurn, bhCross, crossBase, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    glass_recover_bh: { frames: [glassTurn, bhCross, crossBase, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.22 },
    celebrate: { frames: [glassTurn], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.08 },
    defeat: { frames: [ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.02 },
  };
}

function buildLeoActionBank(
  rivalsImg: HTMLImageElement,
  miaLeoMotionImg: HTMLImageElement,
): IdentityActionBank {
  const idle = extractSpec(rivalsImg, LEO_BASE.idle);
  const runA = extractSpec(rivalsImg, LEO_BASE.run);
  const bhBase = extractSpec(rivalsImg, LEO_BASE.bhCross);
  const fhLeft = extractSpec(rivalsImg, LEO_BASE.fhLeft);
  const overhead = extractSpec(rivalsImg, LEO_BASE.overhead);

  const ready = extractSpec(miaLeoMotionImg, LEO_NEW.ready);
  const runB = extractSpec(miaLeoMotionImg, LEO_NEW.run);
  const bhCross = extractSpec(miaLeoMotionImg, LEO_NEW.bhCross);
  const glassTurn = extractSpec(miaLeoMotionImg, LEO_NEW.glassTurn);

  return {
    ready: { frames: [ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    split_step: { frames: [ready, idle], status: 'registered', contactProgress: 0.5, wristArcRad: 0.04 },
    run_right: { frames: [runB, ready, runA, idle], status: 'registered', contactProgress: 0.5, wristArcRad: 0.06 },
    run_left: { frames: [runA, idle, runB, ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.06 },
    forehand: { frames: [idle, fhLeft, fhLeft, idle], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    backhand: { frames: [ready, bhCross, bhBase, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.22 },
    serve: { frames: [idle, fhLeft, fhLeft, idle], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.22 },
    volley_fh: { frames: [idle, fhLeft, idle], status: 'registered', contactProgress: 0.44, wristArcRad: 0.16 },
    volley_bh: { frames: [ready, bhCross, ready], status: 'approximate', contactProgress: 0.44, wristArcRad: 0.16 },
    lob: { frames: [idle, fhLeft, overhead, idle], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.24 },
    bandeja: { frames: [ready, glassTurn, overhead, ready], status: 'registered', contactProgress: 0.45, wristArcRad: 0.22 },
    smash: { frames: [idle, glassTurn, overhead, bhBase], status: 'registered', contactProgress: 0.46, wristArcRad: 0.26 },
    glass_watch: { frames: [glassTurn], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    glass_recover_fh: { frames: [glassTurn, fhLeft, idle], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    glass_recover_bh: { frames: [glassTurn, bhCross, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.22 },
    celebrate: { frames: [overhead], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.08 },
    defeat: { frames: [ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.02 },
  };
}

function buildNoraActionBank(noraSamImg: HTMLImageElement): IdentityActionBank {
  const ready = extractSpec(noraSamImg, NORA_CELLS.ready);
  const run = extractSpec(noraSamImg, NORA_CELLS.run);
  const drive = extractSpec(noraSamImg, NORA_CELLS.drive);
  const glass = extractSpec(noraSamImg, NORA_CELLS.glassReach);

  return {
    ready: { frames: [ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    split_step: { frames: [ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.04 },
    run_right: { frames: [run, ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.06 },
    run_left: { frames: [run, ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.06 },
    forehand: { frames: [ready, drive, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    backhand: { frames: [ready, glass, drive, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.22 },
    serve: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.22 },
    volley_fh: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.44, wristArcRad: 0.16 },
    volley_bh: { frames: [ready, glass, ready], status: 'approximate', contactProgress: 0.44, wristArcRad: 0.16 },
    lob: { frames: [ready, drive, glass, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.24 },
    bandeja: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.45, wristArcRad: 0.22 },
    smash: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.26 },
    glass_watch: { frames: [glass], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    glass_recover_fh: { frames: [glass, drive, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    glass_recover_bh: { frames: [glass, drive, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.22 },
    celebrate: { frames: [drive], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.08 },
    defeat: { frames: [ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.02 },
  };
}

function buildSamActionBank(noraSamImg: HTMLImageElement): IdentityActionBank {
  const ready = extractSpec(noraSamImg, SAM_CELLS.ready);
  const run = extractSpec(noraSamImg, SAM_CELLS.run);
  const drive = extractSpec(noraSamImg, SAM_CELLS.drive);
  const overhead = extractSpec(noraSamImg, SAM_CELLS.overhead);

  return {
    ready: { frames: [ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.03 },
    split_step: { frames: [ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.04 },
    run_right: { frames: [run, ready], status: 'registered', contactProgress: 0.5, wristArcRad: 0.06 },
    run_left: { frames: [run, ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.06 },
    forehand: { frames: [ready, drive, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.24 },
    backhand: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.22 },
    serve: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.22 },
    volley_fh: { frames: [ready, drive, ready], status: 'registered', contactProgress: 0.44, wristArcRad: 0.16 },
    volley_bh: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.44, wristArcRad: 0.16 },
    lob: { frames: [ready, drive, overhead, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.24 },
    bandeja: { frames: [ready, overhead, drive, ready], status: 'registered', contactProgress: 0.45, wristArcRad: 0.22 },
    smash: { frames: [ready, overhead, drive, ready], status: 'registered', contactProgress: 0.46, wristArcRad: 0.26 },
    glass_watch: { frames: [ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.03 },
    glass_recover_fh: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.24 },
    glass_recover_bh: { frames: [ready, drive, ready], status: 'approximate', contactProgress: 0.46, wristArcRad: 0.22 },
    celebrate: { frames: [overhead], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.08 },
    defeat: { frames: [ready], status: 'approximate', contactProgress: 0.5, wristArcRad: 0.02 },
  };
}

function summarizeBankCoverage(
  identity: string,
  label: string,
  bank: IdentityActionBank,
  notes: string,
): IdentityCoverageSummary {
  const registeredActions: AthleteActionKind[] = [];
  const approximateActions: AthleteActionKind[] = [];
  for (const [key, seq] of Object.entries(bank) as Array<[AthleteActionKind, ActionSequence]>) {
    if (seq.status === 'registered') registeredActions.push(key);
    else approximateActions.push(key);
  }
  return { identity, label, registeredActions, approximateActions, notes };
}

function extractRacketPair(
  img: HTMLImageElement,
  uprightSpec: (typeof RACKET_SPECS)[keyof typeof RACKET_SPECS],
  angledSpec: (typeof RACKET_SPECS)[keyof typeof RACKET_SPECS],
  overgripTint: OvergripVisualId,
): ProcessedRacketSet {
  const upright = extractChromaKeyedSprite(
    img,
    uprightSpec.rx,
    uprightSpec.ry,
    uprightSpec.rw,
    uprightSpec.rh,
    {
      handX: uprightSpec.gripX,
      handY: uprightSpec.gripY,
      racketAngle: 0,
      customAnchorX: uprightSpec.gripX,
      customAnchorY: uprightSpec.gripY,
      sweetSpotX: uprightSpec.sweetX,
      sweetSpotY: uprightSpec.sweetY,
      overgripTint,
    },
  );
  const angled = extractChromaKeyedSprite(
    img,
    angledSpec.rx,
    angledSpec.ry,
    angledSpec.rw,
    angledSpec.rh,
    {
      handX: angledSpec.gripX,
      handY: angledSpec.gripY,
      racketAngle: 0,
      customAnchorX: angledSpec.gripX,
      customAnchorY: angledSpec.gripY,
      sweetSpotX: angledSpec.sweetX,
      sweetSpotY: angledSpec.sweetY,
      overgripTint,
    },
  );
  return { upright, angled };
}

export function resolveIdentityActionBank(
  pack: PadelSpritePack,
  identity: AthleteIdentityId,
  team: 'near' | 'far',
  jersey: string,
  wristband: string,
): { bank: IdentityActionBank; supportedIdentity: boolean } {
  if (identity === 'alex') {
    const [j, wb] = normalizedKit(jersey, wristband);
    let bank = pack.alexByJersey[j][wb];
    if (!bank) {
      const source = pack.alexSourceImgs;
      if (!source) throw new Error(`Match kit was not loaded: ${j}/${wb}`);
      bank = buildAlexActionBank(
        source.rear,
        source.front,
        source.bg,
        source.fs,
        j,
        wb,
      );
      pack.alexByJersey[j][wb] = bank;
    }
    return { bank, supportedIdentity: true };
  }
  if (identity === 'mateo') return { bank: pack.mateo, supportedIdentity: true };
  if (identity === 'mia') return { bank: pack.mia, supportedIdentity: true };
  if (identity === 'leo') return { bank: pack.leo, supportedIdentity: true };
  if (identity === 'nora') return { bank: pack.nora, supportedIdentity: true };
  if (identity === 'sam') return { bank: pack.sam, supportedIdentity: true };

  return {
    bank: team === 'near' ? pack.mateo : pack.leo,
    supportedIdentity: false,
  };
}

export function resolveRacketSet(
  pack: PadelSpritePack,
  racketId: string,
  overgripId: string,
  exactModel?:string,
  exactGrip?:string,
): ProcessedRacketSet {
  const rKey: RacketVisualId =
    racketId === 'backyard' || racketId === 'graphite_pro' ? racketId : 'northglass';
  const gKey: OvergripVisualId =
    overgripId === 'teal' || overgripId === 'coral' ? overgripId : 'cream';
  const model=pack.modelRacketArt;
  if(rKey==='graphite_pro'&&model&&model.model===exactModel&&model.grip===gKey)return model.set;
  const literal=ART_TEST_BUILD?pack.literalGripArt:undefined;
  if(literal&&literal.id===exactGrip&&literal.racket===rKey&&literal.grip===gKey)return literal.set;
  return pack.rackets[rKey][gKey];
}

// The authored bank represents only the canonical starter teal/navy kit.
async function loadAuthoredAlexFrames(): Promise<AuthoredAlexFrames> {
  const sprites = await Promise.all(Object.entries(smashManifest.frames).map(async ([id, frame]) => {
    const image = await loadImage(smashUrls[`../../assets/integrated-match/authored-smash/${frame.file}`]!);
    const canvas = document.createElement('canvas');
    canvas.width = frame.w;
    canvas.height = frame.h;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    const sprite: ProcessedSprite = {
      canvas, width: frame.w, height: frame.h, anchorX: frame.foot[0]!, anchorY: frame.foot[1]!,
      handX: frame.hand[0]!, handY: frame.hand[1]!, racketAngle: frame.racketAngleRad,
      racketOrientation: 'angled', racketBehind: frame.racketBehind, drawGripOverlay: true,
      heightScale: frame.h / 290, sweetSpotOffsetX: 0, sweetSpotOffsetY: 0,
    };
    return [id, sprite] as const;
  }));
  return Object.fromEntries(sprites) as AuthoredAlexFrames;
}

async function loadAuthoredRackets(): Promise<Partial<Record<RacketVisualId, ProcessedRacketSet>>> {
  const models = await Promise.all(Object.entries(authoredRackets.models).map(async ([model, faces]) => {
    const draws = await Promise.all((['upright', 'angled'] as const).map(async orientation => {
      const face = faces[orientation];
      const image = await loadImage(racketUrls[`../../assets/integrated-match/authored-rackets/${face.file}`]!);
      if (image.width !== face.width || image.height !== face.height) throw new Error(`Invalid authored face: ${face.file}`);
      const canvas = document.createElement('canvas');
      canvas.width = face.width;
      canvas.height = face.height;
      canvas.getContext('2d')!.drawImage(image, 0, 0);
      const [anchorX, anchorY] = face.anchor;
      return {
        canvas, width: face.width, height: face.height, anchorX: anchorX!, anchorY: anchorY!, handX: anchorX!, handY: anchorY!,
        racketAngle: 0, racketOrientation: orientation, racketBehind: false, drawGripOverlay: false, heightScale: 1,
        sweetSpotOffsetX: face.sweetSpot[0]! - anchorX!, sweetSpotOffsetY: face.sweetSpot[1]! - anchorY!,
      } satisfies ProcessedSprite;
    }));
    return [model, { upright: draws[0]!, angled: draws[1]! }] as const;
  }));
  return Object.fromEntries(models);
}

let cachedPackPromise: Promise<PadelSpritePack> | null = null;

let prebakedPackPromise: Promise<PadelSpritePack> | null = null;
const kitLoads = new WeakMap<PrebakedSpriteSource, Map<string, Promise<void>>>();

function normalizedKit(jersey?: string, band?: string): [JerseyVisualId, WristbandVisualId] {
  return [jersey === 'backyard' || jersey === 'club_slate' ? jersey : 'starter',
    band === 'teal' || band === 'amber' ? band : 'navy'];
}

function requiredAtlasUrl(name: string): string {
  const url = prebakedUrl(name);
  if (!url) throw new Error(`Missing prebaked atlas: ${name}`);
  return url;
}

async function ensurePrebakedKit(pack: PadelSpritePack, jersey: JerseyVisualId, wristband: WristbandVisualId) {
  const src = pack.prebaked!;
  if (pack.alexByJersey[jersey][wristband]) return;
  let loads = kitLoads.get(src);
  if (!loads) { loads = new Map(); kitLoads.set(src, loads); }
  const name = `kit-${jersey}-${wristband}`;
  const existing = loads.get(name);
  if (existing) return existing;
  const loading = loadImage(requiredAtlasUrl(name)).then(image => {
    src.addAtlas(name, image);
    pack.alexByJersey[jersey][wristband] = src.bank(src.manifest.layout.alexByJersey[jersey]![wristband]!);
  }).finally(() => loads.delete(name));
  loads.set(name, loading);
  return loading;
}

async function loadPrebakedPack(): Promise<PadelSpritePack> {
  const [manifest, courtImage, core] = await Promise.all([
    fetchPrebakedManifest(),
    loadImage(requiredAtlasUrl('court')),
    loadImage(requiredAtlasUrl('core')),
  ]);
  if (courtImage.naturalWidth !== manifest.court.w || courtImage.naturalHeight !== manifest.court.h) {
    throw new Error('Invalid prebaked court dimensions');
  }
  const src = new PrebakedSpriteSource(manifest, new Map([['core', core]]));
  const L = manifest.layout;
  const rackets = Object.fromEntries(
    Object.entries(L.rackets).map(([r, byOg]) => [
      r,
      Object.fromEntries(Object.entries(byOg).map(([og, rec]) => [og, src.racketSet(rec)])),
    ]),
  ) as unknown as PadelSpritePack['rackets'];
  return {
    courtImage,
    alexByJersey: { starter: { navy: src.bank(L.alexByJersey.starter!.navy!) }, backyard: {}, club_slate: {} },
    alexFrontHero: src.sprite(L.alexFrontHero),
    mateo: src.bank(L.mateo),
    mia: src.bank(L.mia),
    leo: src.bank(L.leo),
    nora: src.bank(L.nora),
    sam: src.bank(L.sam),
    rackets,
    coverage: L.coverage as IdentityCoverageSummary[],
    ready: true,
    prebaked: src,
  };
}

function withModelRacketArt(pack:PadelSpritePack,kit?:Partial<EquipmentLoadout>):PadelSpritePack {
  const model=ownedCourtArtModel(kit);
  const grip:OvergripVisualId=kit?.overgrip==='coral'||kit?.overgrip==='teal'?kit.overgrip:'cream';
  const appearance=equipmentAppearance(kit);
  if(!model){
    const id=kit?.rawNative?.overgrip,preview=ART_TEST_BUILD?catalogArtTestEntry(id):undefined;
    const wrapLevel=import.meta.env.DEV?equippedVisualLevel(kit,'overgrip'):1;
    const entry=ART_TEST_BUILD?(literalCatalogArtTestEntry(id)??(preview?.origin==='reviewed-mythic-l1-source'||wrapLevel>1||localAlphaArtRoute(typeof location==='undefined'?undefined:location.href)?preview:undefined)):undefined;
    if(id&&entry&&appearance.overgrip?.id===id){
      const racket:RacketVisualId=kit?.racket==='backyard'||kit?.racket==='graphite_pro'?kit.racket:'northglass';
      try{return {...pack,appearance:{...pack.appearance,overgrip:appearance.overgrip},literalGripArt:{id,racket,grip,set:literalGripRacketSet(pack.rackets[racket][grip],entry.body,wrapLevel,id)}};}
      catch{return pack;}
    }
    return pack;
  }
  try{return {...pack,appearance:{...pack.appearance,racket:appearance.racket,overgrip:appearance.overgrip},modelRacketArt:{model,grip,set:authoredModelRacket(pack.rackets.graphite_pro[grip],model,grip,appearance.overgrip?.body,import.meta.env.DEV?equippedVisualLevel(kit,'racket'):1,import.meta.env.DEV?equippedVisualLevel(kit,'overgrip'):1,kit?.rawNative?.overgrip)}};}
  catch{return pack;}
}

// The canonical authored poses exist in the core atlas already. A nonstarter
// loadout reuses them only inside the isolated visual TEST. A failed mask or
// unavailable atlas must preserve the entire working kit, never mix identities.
function withAuthoredKitMotion(pack:PadelSpritePack,j:JerseyVisualId,b:WristbandVisualId,wear?:(s:ProcessedSprite,id:string)=>ProcessedSprite):PadelSpritePack {
  if ((j==='starter'&&b==='navy')||!pack.prebaked||typeof location==='undefined'||
      !authoredKitMotionEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)))return pack;
  const target=pack.alexByJersey[j][b],src=pack.prebaked;
  if(!target)return pack;
  try {
    const rec=src.manifest.layout.alexByJersey.starter!.navy!;
    const original=src.bank(rec);
    const frameIds=new Map<ProcessedSprite,string>();
    for (const key of ['serve','smash'] as const) original[key].frames.forEach((frame,i)=>frameIds.set(frame,rec[key].frames[i]!));
    const enhanced=composeAuthoredKitMotion(target,original,(sprite,pose)=>{
      const coloured=paintAuthoredKitFrame(sprite,pose,j,b);
      return wear ? wear(coloured,frameIds.get(sprite)!) : coloured;
    });
    return {...pack,alexByJersey:{...pack.alexByJersey,[j]:{...pack.alexByJersey[j],[b]:enhanced}}};
  }catch{return pack;}
}

/**
 * Loads the match sprite pack. Build-time atlases are used when present (opt out: ?runtimeSprites=1);
 * the optional kit hint makes the returned promise also wait for the hero's non-default kit atlas.
 */
export async function loadPadelSpritePack(kit?: Partial<EquipmentLoadout>): Promise<PadelSpritePack> {
  const [jersey, wristband] = normalizedKit(kit?.jersey, kit?.wristband);
  if (prebakedEnabled()) {
    const loading = prebakedPackPromise ??= loadPrebakedPack();
    try {
      const pack = await loading;
      await ensurePrebakedKit(pack, jersey, wristband);
      const tiers=wornTiers(kit),appearance=equipmentAppearance(kit);
      const literal:LiteralGarmentSlots=ART_TEST_BUILD?literalGarmentSlots(kit):{};
      const literalActive=ART_TEST_BUILD&&Boolean(literal.jersey||literal.shorts||literal.shoes);
      const finishLevels=import.meta.env.DEV?wardrobeFinishLevels(kit):{};const finishActive=Object.keys(finishLevels).length>0;
      if(tiers.shoes||tiers.shorts||tiers.jersey||appearance.wristband||literalActive||finishActive){
        // Isolate this dressed bank from cached original and all other loadouts.
        // A failure preserves the regular bank rather than falling into extraction.
        try {
          const atlas=await loadWornMaskAtlas();
          const src=pack.prebaked!;
          const dressedCache=new Map<string,ProcessedSprite>();
          const dress=(sprite:ProcessedSprite,id:string)=>{
            if((literalActive||finishActive)&&dressedCache.has(id))return dressedCache.get(id)!;
            const base=tiers.jersey||appearance.wristband||literalActive||finishActive?wornBaseFrame(id):undefined;
            const original=base?src.sprite(base):undefined;
            const painted=wornSprite(sprite,id,atlas,tiers,original,appearance);
            let result=painted;
            if(ART_TEST_BUILD&&literalActive&&base&&original){
              try{result=dressLiteralWardrobe(painted,id,atlas,literal,original,base);}
              catch(error){console.warn('[spriteAtlas] retaining ordinary kit for literal pose',error);}
            }
            if(import.meta.env.DEV&&finishActive&&original&&kit)result=finishWardrobeSprite(result,id,atlas,original,kit,finishLevels);
            if(literalActive||finishActive)dressedCache.set(id,result);return result;
          };
          const dressed=src.bank(src.manifest.layout.alexByJersey[jersey]![wristband]!,dress);
          const fitted={...pack,worn:tiers,appearance:{jersey:appearance.jersey,shorts:appearance.shorts,shoes:appearance.shoes,wristband:appearance.wristband},alexByJersey:{...pack.alexByJersey,[jersey]:{...pack.alexByJersey[jersey],[wristband]:dressed}}};
          return withModelRacketArt(withAuthoredKitMotion(fitted,jersey,wristband,dress),kit);
        }catch(error){console.warn('[spriteAtlas] retaining original shorts/shoes',error);return withModelRacketArt(pack,kit);}
      }
      return withModelRacketArt(withAuthoredKitMotion(pack,jersey,wristband),kit);
    } catch (error) {
      if (prebakedPackPromise === loading) prebakedPackPromise = null;
      console.warn('[spriteAtlas] using runtime extraction for requested kit', error);
    }
  }
  const runtime = await loadRuntimeSpritePack();
  resolveIdentityActionBank(runtime, 'alex', 'near', jersey, wristband);
  return kit?.rawNative?.racket && ownedCourtArtModel(kit,false) ? withModelRacketArt(runtime,kit) : runtime;
}

function loadRuntimeSpritePack(): Promise<PadelSpritePack> {
  if (cachedPackPromise) return cachedPackPromise;

  cachedPackPromise = Promise.all([
    loadImage(INTEGRATED_ASSET_PATHS.court),
    loadImage(INTEGRATED_ASSET_PATHS.alexRear),
    loadImage(INTEGRATED_ASSET_PATHS.alexFront),
    loadImage(INTEGRATED_ASSET_PATHS.mateoRear),
    loadImage(INTEGRATED_ASSET_PATHS.rivalsFront),
    loadImage(INTEGRATED_ASSET_PATHS.racketsBase),
    loadImage(INTEGRATED_ASSET_PATHS.alexBackhandGlass),
    loadImage(INTEGRATED_ASSET_PATHS.alexForehandStrokes),
    loadImage(INTEGRATED_ASSET_PATHS.mateoMotion),
    loadImage(INTEGRATED_ASSET_PATHS.miaLeoMotion),
    loadImage(INTEGRATED_ASSET_PATHS.noraSamRivals),
    loadImage(INTEGRATED_ASSET_PATHS.racketsPro),
    loadAuthoredAlexFrames().catch(() => undefined),
    loadAuthoredRackets().catch(() => undefined),
  ])
    .then(
      ([
        courtImage,
        alexRearImg,
        alexFrontImg,
        mateoRearImg,
        rivalsImg,
        racketsBaseImg,
        alexBgImg,
        alexFsImg,
        mateoMotionImg,
        miaLeoMotionImg,
        noraSamImg,
        racketsProImg,
        authoredAlexFrames,
        authoredFaces,
      ]) => {
        const alexByJersey: Record<JerseyVisualId, Partial<Record<WristbandVisualId, IdentityActionBank>>> = {
          starter: {},
          backyard: {},
          club_slate: {},
        };
        const defaultAlexBank = buildAlexActionBank(
          alexRearImg,
          alexFrontImg,
          alexBgImg,
          alexFsImg,
          'starter',
          'navy',
          authoredAlexFrames,
        );
        alexByJersey.starter.navy = defaultAlexBank;

        const alexFrontHero = extractSpec(alexFrontImg, ALEX_FRONT_BASE.idle);
        const mateo = buildMateoActionBank(mateoRearImg, mateoMotionImg);
        const mia = buildMiaActionBank(rivalsImg, miaLeoMotionImg);
        const leo = buildLeoActionBank(rivalsImg, miaLeoMotionImg);
        const nora = buildNoraActionBank(noraSamImg);
        const sam = buildSamActionBank(noraSamImg);

        const overgrips: OvergripVisualId[] = ['cream', 'teal', 'coral'];
        const rackets = {
          northglass: {} as Record<OvergripVisualId, ProcessedRacketSet>,
          backyard: {} as Record<OvergripVisualId, ProcessedRacketSet>,
          graphite_pro: {} as Record<OvergripVisualId, ProcessedRacketSet>,
        };

        for (const og of overgrips) {
          rackets.northglass[og] = extractRacketPair(
            racketsBaseImg,
            RACKET_SPECS.northglassUpright,
            RACKET_SPECS.northglassAngled,
            og,
          );
          rackets.backyard[og] = extractRacketPair(
            racketsBaseImg,
            RACKET_SPECS.backyardUpright,
            RACKET_SPECS.backyardAngled,
            og,
          );
          rackets.graphite_pro[og] = extractRacketPair(
            racketsProImg,
            RACKET_SPECS.graphiteUpright,
            RACKET_SPECS.graphiteAngled,
            og,
          );
        }

        if (authoredFaces?.northglass) rackets.northglass.cream = authoredFaces.northglass;
        if (authoredFaces?.backyard) rackets.backyard.cream = authoredFaces.backyard;

        const coverage: IdentityCoverageSummary[] = [
          summarizeBankCoverage(
            'alex',
            'Alex (YOU · Near)',
            defaultAlexBank,
            '5-frame 100% rear-facing right-handed sequences across FH/BH/serve/volley/lob/bandeja/smash/off-glass',
          ),
          summarizeBankCoverage(
            'mateo',
            'Mateo (Partner · Near)',
            mateo,
            'Espresso hair normalized across 14 rear-facing right-handed poses',
          ),
          summarizeBankCoverage(
            'mia',
            'Mia (Rival · Far)',
            mia,
            'Front-facing right-handed kit + rear-3/4 far-glass recovery',
          ),
          summarizeBankCoverage(
            'leo',
            'Leo (Rival · Far)',
            leo,
            'Front-facing right-handed FH/BH/overhead + rear-3/4 far-glass recovery',
          ),
          summarizeBankCoverage(
            'nora',
            'Nora (Rival · Far)',
            nora,
            'Distinct sand/olive identity (4 authored poses; overhead/volleys approximate)',
          ),
          summarizeBankCoverage(
            'sam',
            'Sam (Rival · Far)',
            sam,
            'Distinct sage/slate identity (4 authored poses; glass recovery approximate)',
          ),
        ];

        return {
          courtImage,
          alexByJersey,
          alexSourceImgs: {
            rear: alexRearImg,
            front: alexFrontImg,
            bg: alexBgImg,
            fs: alexFsImg,
          },
          alexFrontHero,
          mateo,
          mia,
          leo,
          nora,
          sam,
          rackets,
          coverage,
          ready: true,
        };
      },
    )
    .catch((err) => {
      cachedPackPromise = null;
      throw err;
    });

  return cachedPackPromise;
}
