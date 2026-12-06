export type StyleId = 'control' | 'dir_a' | 'dir_b' | 'dir_c';
export type FinalistId = 'dir_a' | 'dir_b';
export type SceneId = 'home' | 'workshop' | 'court_solo' | 'court_4p' | 'poses';
export type PoseId = 'base' | 'victory' | 'defeat';
export type ViewportFrameId = 'responsive' | '393x852' | '430x932';
export type WorkspaceTab = 'compare' | 'scenes' | 'equipment' | 'evaluation';

export interface StyleDefinition {
  id: StyleId;
  shortLabel: string;
  title: string;
  tier: 'Control' | 'Finalist' | 'Initial Concept';
  pixelated?: boolean;
  summary: string;
  harmonyNote: string;
  mobileScaleNote: string;
  productionComplexity: 'Low (Existing)' | 'Medium' | 'Medium-Low' | 'High';
  animationPipeline: string;
  sprites: {
    base: string;
    portrait: string;
    prokit?: string;
    victory?: string;
    defeat?: string;
    partner?: string;
    partnerPortrait?: string;
    layers?: {
      outfitPro: string;
      racketPro: string;
      shoesPro: string;
      accessoryPro: string;
    };
  };
}

export const ART_STYLES: Record<StyleId, StyleDefinition> = {
  control: {
    id: 'control',
    shortLabel: 'Control',
    title: 'Existing V8.C Sprite',
    tier: 'Control',
    pixelated: true,
    summary:
      'Current 48x52 blocky sprite from w08/athletes.png. Serves as the baseline benchmark against existing environments.',
    harmonyNote:
      'Noticeable resolution clash against high-detail brick, wood, and glass textures in Home and Court rooms.',
    mobileScaleNote:
      'Readable silhouette at court scale, but facial identity, racket shape, and kit upgrades flatten into coarse blocks.',
    productionComplexity: 'Low (Existing)',
    animationPipeline: '26-frame horizontal sprite sheet (48x52 nearest-neighbor).',
    sprites: {
      base: '/assets/art-lab/control_alex_base.png',
      portrait: '/assets/w08/hero-portrait.png',
      prokit: '/assets/art-lab/control_alex_prokit.png',
      victory: '/assets/art-lab/control_alex_victory.png',
      defeat: '/assets/art-lab/control_alex_defeat.png',
      partner: '/assets/art-lab/control_sofia.png',
      partnerPortrait: '/assets/w08/sofia-portrait.png',
    },
  },
  dir_a: {
    id: 'dir_a',
    shortLabel: 'A · Refined Pixel',
    title: 'Direction A — Refined 64-Bit Pixel Art',
    tier: 'Finalist',
    pixelated: false,
    summary:
      'High-craft 64-bit pixel art with natural athletic proportions, expressive face, crisp dark silhouettes, and warm golden-hour shading.',
    harmonyNote:
      'Bridges retro pixel-RPG warmth with the rich brick-and-wood fidelity of Home, Gym, and Court backdrops.',
    mobileScaleNote:
      'Very crisp outer outline holds together at 68–84px match scale; fine pixel dithering softens slightly when scaled down.',
    productionComplexity: 'Medium',
    animationPipeline:
      '8–12 frame hand-cleaned pixel key poses per action, or segmented pixel-part rotation with pixel-snapped render pass.',
    sprites: {
      base: '/assets/art-lab/dir_a_alex_base.png',
      portrait: '/assets/art-lab/dir_a_alex_portrait.png',
      prokit: '/assets/art-lab/dir_a_alex_prokit.png',
      victory: '/assets/art-lab/dir_a_alex_victory.png',
      defeat: '/assets/art-lab/dir_a_alex_defeat.png',
      partner: '/assets/art-lab/dir_a_sofia.png',
      partnerPortrait: '/assets/art-lab/dir_a_sofia_portrait.png',
      layers: {
        outfitPro: '/assets/art-lab/dir_a_layer_outfit_pro.png',
        racketPro: '/assets/art-lab/dir_a_layer_racket_pro.png',
        shoesPro: '/assets/art-lab/dir_a_layer_shoes_pro.png',
        accessoryPro: '/assets/art-lab/dir_a_layer_accessory_pro.png',
      },
    },
  },
  dir_b: {
    id: 'dir_b',
    shortLabel: 'B · Stylized 2D',
    title: 'Direction B — Stylized 2D Illustrated',
    tier: 'Finalist',
    pixelated: false,
    summary:
      'Clean hand-drawn illustrated sports RPG character with confident ink linework, warm cel-shading, charismatic expression, and iconic padel silhouette.',
    harmonyNote:
      'Seamless visual unity with the illustrated Home loft, indoor cobalt Court, and story portrait warmth—zero resolution friction.',
    mobileScaleNote:
      'Clean ink contours and broad value blocks stay razor-sharp from 58px far-court doubles all the way to full-screen victory cards.',
    productionComplexity: 'Medium-Low',
    animationPipeline:
      '2D skeletal / cutout rig (Spine, Rive, or Phaser multi-part containers) supporting reusable swings and instant equipment socket swaps.',
    sprites: {
      base: '/assets/art-lab/dir_b_alex_base.png',
      portrait: '/assets/art-lab/dir_b_alex_portrait.png',
      prokit: '/assets/art-lab/dir_b_alex_prokit.png',
      victory: '/assets/art-lab/dir_b_alex_victory.png',
      defeat: '/assets/art-lab/dir_b_alex_defeat.png',
      partner: '/assets/art-lab/dir_b_sofia.png',
      partnerPortrait: '/assets/art-lab/dir_b_sofia_portrait.png',
      layers: {
        outfitPro: '/assets/art-lab/dir_b_layer_outfit_pro.png',
        racketPro: '/assets/art-lab/dir_b_layer_racket_pro.png',
        shoesPro: '/assets/art-lab/dir_b_layer_shoes_pro.png',
        accessoryPro: '/assets/art-lab/dir_b_layer_accessory_pro.png',
      },
    },
  },
  dir_c: {
    id: 'dir_c',
    shortLabel: 'C · Stylized 2.5D',
    title: 'Direction C — Stylized 2.5D Sculpted',
    tier: 'Initial Concept',
    pixelated: false,
    summary:
      'Soft sculpted 2.5D painted figure with subsurface warmth and subtle rim lighting. Evaluated in initial screening and not advanced to refinement.',
    harmonyNote:
      'Feels slightly plastic and detached against flat painterly brick walls and pixel-bevel UI surfaces.',
    mobileScaleNote:
      'Without dark ink outlines, limbs and racket edges lose crispness against busy blue court glass at 64px mobile scale.',
    productionComplexity: 'High',
    animationPipeline:
      'Requires 3D/2.5D mesh rigging or heavy multi-angle baked renders; per-item kit swaps multiply lighting and skinning overhead.',
    sprites: {
      base: '/assets/art-lab/dir_c_alex_base.png',
      portrait: '/assets/art-lab/dir_c_alex_portrait.png',
    },
  },
};

export const STYLE_ORDER: StyleId[] = ['control', 'dir_a', 'dir_b', 'dir_c'];

export interface SceneBackdropConfig {
  id: 'home' | 'workshop_gym' | 'workshop_proshop' | 'court';
  label: string;
  image: string;
  provenance: string;
  objectPosition: string;
  athleteLeftPct: number;
  athleteBottomPct: number;
  athleteHeightPct: number;
}

export const SCENE_BACKDROPS: Record<SceneBackdropConfig['id'], SceneBackdropConfig> = {
  home: {
    id: 'home',
    label: 'Home Loft',
    image: '/assets/w07/home.webp',
    provenance: 'Authorized V8.C asset (/assets/w07/home.webp)',
    objectPosition: 'center 52%',
    athleteLeftPct: 50,
    athleteBottomPct: 12,
    athleteHeightPct: 48,
  },
  workshop_gym: {
    id: 'workshop_gym',
    label: 'Club Workshop Studio',
    image: '/assets/w08/gym.webp',
    provenance: 'Authorized V8.C Gym backdrop (/assets/w08/gym.webp) used as Workshop lighting stand-in',
    objectPosition: 'center 56%',
    athleteLeftPct: 50,
    athleteBottomPct: 11,
    athleteHeightPct: 50,
  },
  workshop_proshop: {
    id: 'workshop_proshop',
    label: 'Pro-Shop Counter',
    image: '/assets/w13/pro-shop.png',
    provenance: 'Authorized V8.C Pro-Shop backdrop (/assets/w13/pro-shop.png)',
    objectPosition: 'center 55%',
    athleteLeftPct: 50,
    athleteBottomPct: 10,
    athleteHeightPct: 50,
  },
  court: {
    id: 'court',
    label: 'Indoor Padel Court',
    image: '/assets/w07/court.webp',
    provenance: 'Authorized V8.C Court backdrop (/assets/w07/court.webp)',
    objectPosition: 'center 54%',
    athleteLeftPct: 50,
    athleteBottomPct: 13,
    athleteHeightPct: 44,
  },
};

export interface EvaluationRow {
  criterion: string;
  control: string;
  dirA: string;
  dirB: string;
  dirC: string;
  leader: 'A' | 'B' | 'A / B';
}

export const EVALUATION_MATRIX: EvaluationRow[] = [
  {
    criterion: 'Visual fit with Home, Workshop & Court',
    control: 'Weak — coarse 48x52 sprite clashes with detailed rooms',
    dirA: 'Strong — bridges retro charm with warm brick/wood detail',
    dirB: 'Best — painterly ink & cel tones match room fidelity natively',
    dirC: 'Mixed — sculpted 3D shading feels pasted onto 2D rooms',
    leader: 'B',
  },
  {
    criterion: 'Readability at actual mobile scale (393x852)',
    control: 'Fair silhouette, unreadable facial & gear detail',
    dirA: 'Strong — crisp dark contour, slight micro-pixel softening at 68px',
    dirB: 'Best — clean vector-weight ink lines hold clarity down to 56px',
    dirC: 'Moderate — soft rimless edges blend into cobalt glass at 64px',
    leader: 'B',
  },
  {
    criterion: 'Facial clarity & personality',
    control: 'Minimal — 4-pixel eyes lack warmth or progression pride',
    dirA: 'Strong — charming, expressive classic sports-RPG face',
    dirB: 'Best — immediately likable athlete identity & story warmth',
    dirC: 'Good — warm expression, slightly generic animated-film feel',
    leader: 'B',
  },
  {
    criterion: 'Equipment & outfit readability',
    control: 'Poor — racket head & shoes barely shift between tiers',
    dirA: 'Strong — clear color-blocked kits, perforated padel face reads well',
    dirB: 'Best — diamond vs teardrop rackets, collars, stripes & shoes pop',
    dirC: 'Good — strong material sheen, expensive to match per item',
    leader: 'B',
  },
  {
    criterion: 'Four-player court readability',
    control: 'Fair — distinct jersey colors, low visual appeal',
    dirA: 'Strong — unmistakable Alex vs Sofia silhouette & clear ball contrast',
    dirB: 'Best — sharpest partner/rival separation at both near & far depth',
    dirC: 'Weakest — soft shading muddies depth layers in 4-player clusters',
    leader: 'B',
  },
  {
    criterion: 'Emotional & career progression feel',
    control: 'Flat — Victory/Defeat look nearly identical at phone scale',
    dirA: 'Strong — joyful fist pump & gritty defeat land with nostalgic charm',
    dirB: 'Best — expressive brows, posture, sweat & smile carry career arc',
    dirC: 'Not refined — projected high cost per emotional expression rig',
    leader: 'B',
  },
  {
    criterion: 'Cozy yet aspirational sports tone',
    control: 'Cozy retro, low aspiration',
    dirA: 'High cozy nostalgia + crisp athletic energy',
    dirB: 'Ideal balance — warm neighborhood club rising to pro tour',
    dirC: 'More glossy mobile-arcade than cozy indie sports RPG',
    leader: 'A / B',
  },
  {
    criterion: 'Distinctiveness & memorability',
    control: 'Generic indie sprite template',
    dirA: 'High — modern 64-bit padel aesthetic is rare on mobile',
    dirB: 'High — distinctive Mediterranean golden-hour sports graphic novel look',
    dirC: 'Low — resembles common 3D casual sports mobile titles',
    leader: 'A / B',
  },
  {
    criterion: 'Animation feasibility (solo/small team)',
    control: 'Already wired (26 coarse frames)',
    dirA: 'Medium — pixel art requires hand-cleanup per swing/kit angle',
    dirB: 'Best — 2D cutout/Spine rig shares animations across every kit & rival',
    dirC: 'Hardest — 3D modeling, weighting, lighting & bake pipeline per asset',
    leader: 'B',
  },
  {
    criterion: 'Long-term modular production practicality',
    control: 'Brittle — each new outfit redraws full 26-frame row',
    dirA: 'Moderate — modular sprites work best with strict pose/palette locks',
    dirB: 'Best — true paper-doll slots (N rackets + M outfits, never N x M)',
    dirC: 'High cost — mesh deformation & lighting consistency per item',
    leader: 'B',
  },
];

export const MODULAR_LAYERS_SPEC = [
  {
    z: 'Z-01',
    slot: 'Ground Contact Shadow',
    assetType: 'Procedural soft ellipse',
    swapCost: '0 assets (shared)',
    note: 'Anchors feet onto Home rug, Workshop floor, and blue Court turf with matching perspective.',
  },
  {
    z: 'Z-02',
    slot: 'Base Athlete Body Rig',
    assetType: '1 Neutral Athlete Mesh / Sprite Set per Character',
    swapCost: '1x per Athlete / Partner / Rival',
    note: 'Head, facial expression overlays (Neutral, Victory, Gritty Defeat), arms, legs, and hand grip socket.',
  },
  {
    z: 'Z-03',
    slot: 'Apparel / Kit Slot',
    assetType: 'Overlay PNG / Rig Skin (Top + Shorts/Skort)',
    swapCost: '+1 asset per Kit (supports palette tinting)',
    note: 'Swaps Club Teal Polo to Championship Terracotta Kit without regenerating face, hair, or racket.',
  },
  {
    z: 'Z-04',
    slot: 'Footwear Slot',
    assetType: 'Left + Right Foot Socket PNGs',
    swapCost: '+1 pair per Shoe Tier',
    note: 'Bound to ankle sockets; cleanly upgrades Court White shoes to Obsidian-Gold Pro shoes.',
  },
  {
    z: 'Z-05',
    slot: 'Held Padel Racket Socket',
    assetType: '1 Upright Racket Sprite attached to Hand Pivot',
    swapCost: '+1 asset per Racket Model',
    note: 'Rotates automatically with every swing, volley, lob, and celebration—zero full-body redraws.',
  },
  {
    z: 'Z-06',
    slot: 'Head & Wrist Accessories',
    assetType: 'Forehead + Wrist Socket Overlays',
    swapCost: '+1 tiny PNG per Headband / Wristband',
    note: 'Visible milestones (club wristband -> tour headband) layered cleanly on top of hair/wrist.',
  },
];

export const ANIMATION_FEASIBILITY = [
  {
    direction: 'Direction A · Refined Pixel',
    coreStates: 'Idle breath (3f), Ready bounce (3f), Forehand/Backhand (4f), Volley/Overhead (4f), Victory (3f), Defeat (2f)',
    rigStrategy: 'Compact 18–20 frame pixel pose sheet + separate hand-socketed racket overlay to avoid redrawing every racket.',
    relativeCost: '1.6x vs Direction B for new outfits; 1.0x for palette swaps',
    risk: 'Rotating pixel limbs smoothly breaks pixel grid unless rendered through a low-res offscreen snap pass.',
  },
  {
    direction: 'Direction B · Stylized 2D',
    coreStates: 'Idle breath, Ready stance, Split-step, Forehand/Backhand swing, Lob/Smash, Victory fist-pump, Defeat reset',
    rigStrategy: 'Lightweight 11-part 2D cutout/skeletal rig (Spine/Rive or Phaser nested containers) with 3 swappable face plates.',
    relativeCost: '1.0x baseline — fastest path for ongoing rackets, outfits, partners, and rivals',
    risk: 'Requires strict line-weight discipline (consistent 2–3px stroke scale) so swapped parts feel drawn by one hand.',
  },
  {
    direction: 'Direction C · Stylized 2.5D',
    coreStates: 'Same core states via 3D skeleton baked to sprite atlases or real-time WebGL',
    rigStrategy: '3D character modeling + rigging + shader lighting + outfit re-topology per item.',
    relativeCost: '3.2x–4.0x vs Direction B; high bundle size and style mismatch with 2D rooms',
    risk: 'Eliminated after initial screening—over-engineered for a cozy mobile incremental RPG.',
  },
];
