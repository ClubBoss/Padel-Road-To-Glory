export type LodTier = 'detailed' | 'match';
export type AthleteAnimState = 'idle' | 'ready' | 'swing' | 'victory' | 'defeat';
export type OutfitId = 'none' | 'club_teal' | 'pro_terracotta';
export type RacketId = 'none' | 'obsidian_teardrop' | 'crimson_diamond';
export type FootwearId = 'none' | 'club_white_teal' | 'pro_obsidian_gold';

export interface RigSocket {
  id: string;
  label: string;
  /** Pixel X inside canonical 512x640 canvas */
  x: number;
  /** Pixel Y inside canonical 512x640 canvas */
  y: number;
  /** Target width in 512x640 canvas units */
  width: number;
  /** Target height in 512x640 canvas units */
  height: number;
  /** Normalized pivot (0..1) inside the attached layer */
  anchorX: number;
  anchorY: number;
  rotationDeg: number;
  zIndex: number;
}

export interface RigLayerSpec {
  zIndex: number;
  id: string;
  label: string;
  source: string;
  pivotX: number;
  pivotY: number;
  purpose: string;
}

export interface AnimationStateSpec {
  id: AthleteAnimState;
  label: string;
  context: string;
  asset: string;
  loop: boolean;
  cycleMs: number;
  breathAmpPx: number;
  racketPivotDeg: number;
  notes: string;
}

/**
 * Resolves static assets reliably in BOTH:
 * - Standard dev/preview build (BASE_URL = '/') -> '/assets/...'
 * - Standalone exported ZIP build (BASE_URL = './') -> './assets/...'
 */
export function assetUrl(relativeAssetPath: string): string {
  const clean = relativeAssetPath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
}

export const RIG_CANVAS = {
  width: 512,
  height: 640,
  groundPivotX: 256,
  groundPivotY: 616,
  detailedThresholdPx: 110,
  targetHeightsPx: [160, 64, 40] as const,
};

export const RIG_SOCKETS: Record<string, RigSocket> = {
  torso_hip: {
    id: 'torso_hip',
    label: 'Torso & Shorts Socket',
    x: 248,
    y: 287,
    width: 183,
    height: 298,
    anchorX: 0.5,
    anchorY: 0.5,
    rotationDeg: 0,
    zIndex: 4,
  },
  right_hand_grip: {
    id: 'right_hand_grip',
    label: 'Right Hand Grip Pivot',
    x: 268,
    y: 312,
    width: 162,
    height: 214,
    anchorX: 0.16,
    anchorY: 0.87,
    rotationDeg: 26,
    zIndex: 6,
  },
  right_wrist: {
    id: 'right_wrist',
    label: 'Right Wristband Socket',
    x: 229,
    y: 296,
    width: 34,
    height: 36,
    anchorX: 0.5,
    anchorY: 0.5,
    rotationDeg: 112,
    zIndex: 8,
  },
  forehead_band: {
    id: 'forehead_band',
    label: 'Forehead Headband Socket',
    x: 268,
    y: 78,
    width: 62,
    height: 22,
    anchorX: 0.5,
    anchorY: 0.5,
    rotationDeg: 5,
    zIndex: 8,
  },
  feet_pair: {
    id: 'feet_pair',
    label: 'Ankle Footwear Sockets',
    x: 261,
    y: 616,
    width: 512,
    height: 640,
    anchorX: 0.5,
    anchorY: 0.9625,
    rotationDeg: 0,
    zIndex: 3,
  },
};

export const RIG_LAYER_STACK: RigLayerSpec[] = [
  {
    zIndex: 1,
    id: 'ground_shadow',
    label: 'Ground Contact Shadow',
    source: 'Procedural ellipse anchored at (256, 616)',
    pivotX: 256,
    pivotY: 616,
    purpose: 'Grounds athlete cleanly on Home wood, Workshop floor, and blue Court turf.',
  },
  {
    zIndex: 2,
    id: 'base_body',
    label: 'Base Body Rig (Neutral Undersuit)',
    source: 'assets/art-lab/v2/b_base_body.png',
    pivotX: 256,
    pivotY: 616,
    purpose: 'Clean empty-hand athlete body in slate compression basewear with white socks.',
  },
  {
    zIndex: 3,
    id: 'footwear',
    label: 'Footwear Layer',
    source: 'assets/art-lab/v2/b_footwear_{club|pro}_layer.png',
    pivotX: 256,
    pivotY: 616,
    purpose: 'Independent court sneakers fitted cleanly over ankle sockets.',
  },
  {
    zIndex: 4,
    id: 'outfit',
    label: 'Independent Apparel / Kit',
    source: 'assets/art-lab/v2/b_outfit_{club|pro}.png',
    pivotX: 248,
    pivotY: 287,
    purpose: 'Hollow body-free polo & shorts garment anchored to torso socket.',
  },
  {
    zIndex: 5,
    id: 'front_arm',
    label: 'Foreground Right Arm',
    source: 'assets/art-lab/v2/b_base_front_arm.png',
    pivotX: 256,
    pivotY: 616,
    purpose: 'Keeps right forearm naturally in front of any swapped jersey or polo.',
  },
  {
    zIndex: 6,
    id: 'racket',
    label: 'Socketed Padel Racket',
    source: 'assets/art-lab/v2/b_racket_{obsidian|crimson}.png',
    pivotX: 268,
    pivotY: 312,
    purpose: 'Standalone perforated padel racket pivoting from the handle grip point.',
  },
  {
    zIndex: 7,
    id: 'grip_fingers',
    label: 'Hand Grip Fingers Closure',
    source: 'assets/art-lab/v2/b_base_grip_fingers.png',
    pivotX: 256,
    pivotY: 616,
    purpose: 'Wraps fingers physically over the racket handle so gear never looks pasted on.',
  },
  {
    zIndex: 8,
    id: 'accessories',
    label: 'Wristband & Headband Sockets',
    source: 'assets/art-lab/v2/b_acc_{wristband|headband}.png',
    pivotX: 268,
    pivotY: 78,
    purpose: 'Independent cosmetic progression items anchored to wrist & forehead sockets.',
  },
];

export const ANIMATION_STATES: AnimationStateSpec[] = [
  {
    id: 'idle',
    label: 'Idle',
    context: 'Home Loft, Athlete Locker & Workshop',
    asset: 'assets/art-lab/v2/b_state_idle.png',
    loop: true,
    cycleMs: 2200,
    breathAmpPx: 2.5,
    racketPivotDeg: -5,
    notes: 'Relaxed upright stance with subtle chest breath and warm friendly expression.',
  },
  {
    id: 'ready',
    label: 'Ready',
    context: 'Court Waiting & Serve Receive',
    asset: 'assets/art-lab/dir_b_alex_base.png',
    loop: true,
    cycleMs: 900,
    breathAmpPx: 4,
    racketPivotDeg: 4,
    notes: 'Balanced 3/4 padel split-step stance with racket poised at chest height.',
  },
  {
    id: 'swing',
    label: 'Swing',
    context: 'Forehand Drive & Rally Contact',
    asset: 'assets/art-lab/v2/b_state_swing.png',
    loop: false,
    cycleMs: 420,
    breathAmpPx: 0,
    racketPivotDeg: 46,
    notes: 'Forward lunge with hip rotation and crisp racket follow-through at contact.',
  },
  {
    id: 'victory',
    label: 'Victory',
    context: 'Point Won & Match Celebration',
    asset: 'assets/art-lab/dir_b_alex_victory.png',
    loop: true,
    cycleMs: 1100,
    breathAmpPx: 5,
    racketPivotDeg: -36,
    notes: 'Raised racket & fist-pump silhouette legible even at 64px court scale.',
  },
  {
    id: 'defeat',
    label: 'Defeat',
    context: 'Point Lost / Post-Match Reset',
    asset: 'assets/art-lab/dir_b_alex_defeat.png',
    loop: true,
    cycleMs: 2400,
    breathAmpPx: 1.5,
    racketPivotDeg: 22,
    notes: 'Hands-on-knee determined recovery pose that motivates rematch rather than frustration.',
  },
];

export const INDEPENDENT_ASSETS = {
  baseBody: 'assets/art-lab/v2/b_base_body.png',
  frontArm: 'assets/art-lab/v2/b_base_front_arm.png',
  gripFingers: 'assets/art-lab/v2/b_base_grip_fingers.png',
  outfits: {
    club_teal: 'assets/art-lab/v2/b_outfit_club.png',
    pro_terracotta: 'assets/art-lab/v2/b_outfit_pro.png',
  },
  rackets: {
    obsidian_teardrop: 'assets/art-lab/v2/b_racket_obsidian.png',
    crimson_diamond: 'assets/art-lab/v2/b_racket_crimson.png',
  },
  footwearRig: {
    club_white_teal: 'assets/art-lab/v2/b_footwear_club_layer.png',
    pro_obsidian_gold: 'assets/art-lab/v2/b_footwear_pro_layer.png',
  },
  footwearCatalog: {
    club_white_teal: 'assets/art-lab/v2/b_shoes_club_catalog.png',
    pro_obsidian_gold: 'assets/art-lab/v2/b_shoes_pro_catalog.png',
  },
  accessories: {
    wristband: 'assets/art-lab/v2/b_acc_wristband.png',
    headband: 'assets/art-lab/v2/b_acc_headband.png',
  },
  matchLod: {
    alex: 'assets/art-lab/v2/b_match_alex.png',
    sofia: 'assets/art-lab/v2/b_match_sofia.png',
    rivalDario: 'assets/art-lab/v2/b_match_rival_dario.png',
    rivalValeria: 'assets/art-lab/v2/b_match_rival_valeria.png',
    padelBall: 'assets/art-lab/v2/b_padel_ball.png',
  },
};
