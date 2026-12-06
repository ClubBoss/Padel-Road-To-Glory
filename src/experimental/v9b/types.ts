import type { RacketSpecs } from '../../core/types';
import type { AthleteArt, AthletePose } from '../../game/assets/livingAthleteArt';

export type V9bVisualMode = 'unified_a' | 'unified_b' | 'match_lod_c' | 'control';
export type V9bRenderContext = 'location' | 'court' | 'result' | 'story';

export type SemanticOutfitId = 'club_teal' | 'pro_terracotta';
export type SemanticRacketId = 'obsidian_teardrop' | 'crimson_diamond';
export type SemanticFootwearId = 'club_white_teal' | 'pro_obsidian_gold';
export type UnifiedPoseState = 'idle' | 'ready' | 'swing' | 'victory' | 'defeat';

export interface SemanticEquipmentAppearance {
  outfit: SemanticOutfitId;
  racket: SemanticRacketId;
  footwear: SemanticFootwearId;
  wristband: boolean;
  headband: boolean;
  /** Explicitly distinguishes live career equipped state from illustrative preview overrides. */
  source: 'live_equipped' | 'illustrative_preview';
}

export interface V9bAppearanceInput {
  kitStage?: number;
  racketStyle?: RacketSpecs['visualStyle'];
  championShirt?: boolean;
  workshopEdition?: 'original' | 'placement' | 'overhead';
  gearLevel?: number;
}

export interface V9bRigSocket {
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  rotationDeg: number;
  zIndex: number;
}

export const V9B_CANVAS = {
  width: 512,
  height: 640,
  groundPivotX: 256,
  groundPivotY: 616,
} as const;

export const V9B_SOCKETS: Record<
  'torso_hip' | 'right_hand_grip' | 'right_wrist' | 'forehead_band' | 'feet_pair',
  V9bRigSocket
> = {
  torso_hip: { x: 248, y: 287, width: 183, height: 298, anchorX: 0.5, anchorY: 0.5, rotationDeg: 0, zIndex: 4 },
  right_hand_grip: { x: 268, y: 312, width: 162, height: 214, anchorX: 0.16, anchorY: 0.87, rotationDeg: 26, zIndex: 6 },
  right_wrist: { x: 229, y: 296, width: 34, height: 36, anchorX: 0.5, anchorY: 0.5, rotationDeg: 112, zIndex: 8 },
  forehead_band: { x: 268, y: 78, width: 62, height: 22, anchorX: 0.5, anchorY: 0.5, rotationDeg: 5, zIndex: 8 },
  feet_pair: { x: 261, y: 616, width: 512, height: 640, anchorX: 0.5, anchorY: 0.9625, rotationDeg: 0, zIndex: 3 },
};

export const V9B_ASSETS = {
  baseBody: '/assets/v9b/b_base_body.png',
  frontArm: '/assets/v9b/b_base_front_arm.png',
  gripFingers: '/assets/v9b/b_base_grip_fingers.png',
  outfits: {
    club_teal: '/assets/v9b/b_outfit_club.png',
    pro_terracotta: '/assets/v9b/b_outfit_pro.png',
  },
  rackets: {
    obsidian_teardrop: '/assets/v9b/b_racket_obsidian.png',
    crimson_diamond: '/assets/v9b/b_racket_crimson.png',
  },
  footwear: {
    club_white_teal: '/assets/v9b/b_footwear_club_layer.png',
    pro_obsidian_gold: '/assets/v9b/b_footwear_pro_layer.png',
  },
  accessories: {
    wristband: '/assets/v9b/b_acc_wristband.png',
    headband: '/assets/v9b/b_acc_headband.png',
  },
  poses: {
    idle: '/assets/v9b/b_state_idle.png',
    ready: '/assets/v9b/dir_b_alex_base.png',
    swing: '/assets/v9b/b_state_swing.png',
    victory: '/assets/v9b/dir_b_alex_victory.png',
    defeat: '/assets/v9b/dir_b_alex_defeat.png',
  },
  cast: {
    sofiaDetailed: '/assets/v9b/dir_b_sofia.png',
    rivalDario: '/assets/v9b/b_match_rival_dario.png',
    rivalValeria: '/assets/v9b/b_match_rival_valeria.png',
  },
  technicalControlC: {
    alexMatchLod: '/assets/v9b/b_match_alex.png',
    sofiaMatchLod: '/assets/v9b/b_match_sofia.png',
  },
} as const;

/**
 * Maps V8.D's actual equipped state (without modifying game logic, attributes, or saves)
 * into clean semantic appearance identifiers consumed by the unified renderer.
 */
export function resolveLiveSemanticAppearance(input: V9bAppearanceInput): SemanticEquipmentAppearance {
  const kitStage = input.kitStage ?? 1;
  const gearLevel = input.gearLevel ?? 0;

  const isProRacket =
    input.racketStyle === 'heavy_power' ||
    input.racketStyle === 'balanced_hybrid' ||
    input.workshopEdition === 'overhead' ||
    gearLevel >= 15;

  const isProOutfit = Boolean(input.championShirt) || kitStage >= 3;
  const isProFootwear = kitStage >= 2 || gearLevel >= 15;

  return {
    outfit: isProOutfit ? 'pro_terracotta' : 'club_teal',
    racket: isProRacket ? 'crimson_diamond' : 'obsidian_teardrop',
    footwear: isProFootwear ? 'pro_obsidian_gold' : 'club_white_teal',
    wristband: true,
    headband: Boolean(input.championShirt) || kitStage >= 2,
    source: 'live_equipped',
  };
}

export function mapAthletePoseToUnifiedState(pose: AthletePose): UnifiedPoseState {
  if (pose === 'celebrate' || pose === 'wave' || pose === 'stretch' || pose === 'lift_high') {
    return 'victory';
  }
  if (pose === 'reset' || pose === 'rest' || pose === 'rest_breathe') {
    return 'defeat';
  }
  if (pose === 'swing' || pose === 'volley' || pose === 'overhead' || pose === 'glass' || pose === 'serve') {
    return 'swing';
  }
  if (pose === 'idle' || pose === 'breathe' || pose === 'study' || pose === 'work_reach' || pose === 'barista' || pose === 'lift') {
    return 'idle';
  }
  return 'ready';
}

export type V9bCourtRole = 'hero' | 'partner' | 'rival_left' | 'rival_right';

export function isHeroAthleteArt(athlete: AthleteArt): boolean {
  return athlete === 'hero' || athlete === 'hero_club' || athlete === 'hero_pro';
}

export function isRivalAthleteArt(athlete: AthleteArt): boolean {
  return athlete === 'rival_a' || athlete === 'rival_b' || athlete === 'mara' || athlete === 'rafi';
}
