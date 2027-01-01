import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import { pizzaCatalogArtTestEntry } from '../waveX2/catalogArtTest';
import { equippedHeadwear, headwearHidden } from '../heroLook/headwearTest';
import { courtRole } from './racketRoleShape';
import type { WornTiers } from './wornEquipment';
import type { MatchScoreState } from '../../core/match/contracts';
import type { ArchiveLoadout } from '../bplus/archive';
import type { CourtFramingMode } from './courtProjection';

/**
 * Read-only presentation contract separating the 2.5D match renderer from the native
 * sporting engine (`PracticeMatch` / `rallyTrace`) and immutable PR77 reference fixtures.
 *
 * Guarantees:
 * - The renderer NEVER mutates any frame or native match object.
 * - The renderer NEVER invokes independent physics or alters sporting outcomes.
 * - Unknown native identities, unsupported equipment slots, and missing trace fields
 *   remain explicitly disclosed rather than fabricated.
 */

export type CoordinateMode = 'world-3d' | 'native-300x330';

export type AthleteIdentityId = 'alex' | 'mateo' | 'mia' | 'leo' | 'nora' | 'sam' | 'unknown';

export type EquipmentChannel = 'racket' | 'shoes' | 'jersey' | 'shorts' | 'overgrip' | 'wristband';

export type RacketVisualId = 'northglass' | 'backyard' | 'graphite_pro';
export type JerseyVisualId = 'starter' | 'backyard' | 'club_slate';
export type OvergripVisualId = 'cream' | 'teal' | 'coral';
export type WristbandVisualId = 'navy' | 'teal' | 'amber';

import { frozenVisualLevels,type FrozenArtPiece,type ArtLevel } from '../waveX2/gearLevelArtTest';

export interface EquipmentLoadout {
  readonly racket: RacketVisualId | string;
  readonly jersey: JerseyVisualId | string;
  readonly overgrip: OvergripVisualId | string;
  readonly wristband: WristbandVisualId | string;
  readonly shoes?: string;
  readonly shorts?: string;
  /** Original native archive IDs preserved for honest coverage reporting */
  readonly rawNative?: Readonly<Partial<Record<EquipmentChannel, string>>>;
  /** Local DEV presentation only, projected from the exact frozen equipped kit. */
  readonly visualLevels?: Readonly<Partial<Record<EquipmentChannel,ArtLevel>>>;
}

export type SlotRenderMode = 'authored_geometry' | 'palette_layer' | 'fallback_base' | 'unsupported';

export interface EquipmentSlotReport {
  readonly channel: EquipmentChannel;
  readonly equippedId: string;
  readonly visualId: string;
  readonly renderMode: SlotRenderMode;
  readonly honestNote: string;
}

export type PoseCoverageStatus = 'registered' | 'approximate' | 'unsupported';

export type AthleteActionKind =
  | 'ready'
  | 'split_step'
  | 'run_right'
  | 'run_left'
  | 'forehand'
  | 'backhand'
  | 'serve'
  | 'volley_fh'
  | 'volley_bh'
  | 'lob'
  | 'bandeja'
  | 'smash'
  | 'glass_watch'
  | 'glass_recover_fh'
  | 'glass_recover_bh'
  | 'celebrate'
  | 'defeat';

export type ServeSubPhase = 'none' | 'ready_hold' | 'drop' | 'bounce_rise' | 'strike_flight';

export type World3DPosition = {
  readonly mode: 'world-3d';
  readonly x: number;
  readonly z: number;
  readonly jumpY: number;
};

export type NativeLogicalPosition = {
  readonly mode: 'native-300x330';
  readonly feetX: number;
  readonly feetY: number;
};

export type HeroKitColor = 'original' | 'tide' | 'sunset';

/** A foot moved on the court, in metres: sideways, in depth and off the ground. */
export interface FootOffset { readonly x: number; readonly z: number; readonly lift: number }
/** Named by the side of the screen. */
export interface ActorLegs { readonly left: FootOffset; readonly right: FootOffset }

export interface PresentationActorState {
  readonly id: string;
  readonly identity: AthleteIdentityId;
  readonly identitySupported: boolean;
  /** Generic authored sprite banks dressed by actual generated sporting style, never a named likeness. */
  readonly generatedCast?:Readonly<{style:'power'|'agility'|'control'}>;
  readonly isHero: boolean;
  /** Cosmetic only. The earned equipment and authored motion bank do not change. */
  readonly customizedHeroName?: true;
  readonly heroKitColor?: Exclude<HeroKitColor, 'original'>;
  /** Cosmetic only: the player's own hair and skin. */
  readonly heroLook?: import('../heroLook/heroLook').HeroLook;
  readonly displayName: string;
  readonly team: 'near' | 'far';
  readonly handedness: 'right';
  readonly position: World3DPosition | NativeLogicalPosition;
  /** Subtle grounded athletic body kinematics (never limb stretching or teleportation) */
  readonly kinematics?: {
    readonly leanRad: number; // subtle grounded torso lean around foot anchor (-0.08..+0.08 rad)
    readonly shufflePx?: number;
    readonly shuffleStep?: -2 | -1 | 1 | 2; // negative lifts the screen-left shoe
    /** Career World: each foot's place relative to the stance. The body stays where it is. */
    readonly legs?: ActorLegs;
    /** Career World: the body turns before the stroke, meets the ball and turns back. Changes the drawn pose only. */
    /** How full the stroke is that the player holds, 0..1: the arm with the racket rises with it. */
    readonly raise?: number;
    /** The side of the screen the ball will be met on. */
    readonly side?: -1 | 1;
    /** The ball this player is about to hit, from its flight, and where the player will be by then. */
    readonly coming?: { readonly x: number; readonly y: number; readonly z: number; readonly ticksToImpact: number; readonly fromX: number; readonly fromZ: number };
    readonly pose?: 'turned' | 'contact' | 'rest';
    readonly readyCompression?: number; // fraction of body height loaded around the foot pivot
    readonly crouchPx: number; // grounded knee-bend dip during split-step/plant (0..3.5px)
    readonly isPlanted: boolean;
  };
  readonly action: AthleteActionKind;
  readonly actionProgress: number; // 0..1 normalized progress through stroke/motion
  readonly stridePhase: number;
  readonly equipment: Readonly<EquipmentLoadout>;
  /**
   * Presentation-only strike target for a scheduled stroke, in world metres.
   * Before impact it is a read-only forecast of the kernel ball at the scheduled
   * impact tick; after a real contact it is the recorded kernel contact. Absent
   * when no stroke is scheduled or the kernel recorded no contact.
   */
  readonly strike?: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    /** Ticks until the scheduled impact (negative after it). */
    readonly ticksToImpact: number;
    readonly madeContact: boolean;
  };
}

export type PresentationBallPosition =
  | { readonly mode: 'world-3d'; readonly x: number; readonly y: number; readonly z: number }
  | {
      readonly mode: 'native-300x330';
      readonly x: number;
      readonly y: number;
      readonly height?: number;
      readonly shadowX?: number;
      readonly shadowY?: number;
    };

export interface PresentationBallState {
  readonly position: PresentationBallPosition;
  readonly visible: boolean;
  readonly opacity?: number;
  readonly squash: number;
  readonly trailColor: string;
  readonly trail: ReadonlyArray<
    | { readonly mode: 'world-3d'; readonly x: number; readonly y: number; readonly z: number }
    | { readonly mode: 'native-300x330'; readonly x: number; readonly y: number }
  >;
  readonly serveSubPhase?: ServeSubPhase;
}

export type ContactMeasurementOrigin =
  | 'live-kernel-tick'
  | 'presentation-derived'
  | 'pr77-probe-unmodified'
  | 'pr77-sample-sparse'
  | 'pr77-event-replay';

export interface ContactEventMarker {
  readonly actorId: string;
  readonly shot: string;
  readonly status: PoseCoverageStatus;
  /** True ONLY at the presentation strike window of an active stroke (never reset, idle, or holding). */
  readonly isStrikeEvent: boolean;
  /** Always false when native engine only records discrete stroke events without sub-stroke physical impact timestamps. */
  readonly nativeImpactTimestampRecorded: boolean;
  /** Explicit provenance distinguishing reconstructed presentation contacts from recorded native timestamps. */
  readonly measurementOrigin: ContactMeasurementOrigin;
  readonly exactImpactMeasured: boolean;
  readonly contactPhase: number;
  readonly kernelContact?: { readonly tick: number; readonly renderTick: number; readonly x: number; readonly y: number; readonly z: number };
  readonly note?: string;
}

export interface GlassEventMarker {
  readonly active: boolean;
  readonly plane: 'rear_near' | 'rear_far' | 'side_left' | 'side_right';
  readonly position:
    | { readonly mode: 'world-3d'; readonly x: number; readonly y: number; readonly z: number }
    | { readonly mode: 'native-300x330'; readonly x: number; readonly y: number };
  readonly intensity: number;
}

export interface FloorBounceMarker {
  readonly x: number;
  readonly z: number;
  readonly progress: number; // 0..1 ripple age
  readonly color: string;
  /** Optional visual distinction between an actual floor bounce, a predicted landing, and an aim target. */
  readonly kind?: 'bounce' | 'landing' | 'aim';
}

export interface PointOutcomeMarker {
  readonly winningPair: 'player_pair' | 'opponent_pair';
  readonly finish?: string;
  readonly scoreLabel?: string;
}

export interface IntegratedMatchFrame {
  readonly source:
    | 'native-live-match'
    | 'native-pr77-point2'
    | 'native-pr77-samples'
    | 'native-pr77-probes';
  readonly coordinateMode: CoordinateMode;
  readonly framing: CourtFramingMode;
  readonly phase: number;
  readonly pointIndex: number;
  readonly strokeIndex: number;
  readonly shot: string;
  readonly activeActorId: string | null;
  readonly isHoldingPoint: boolean;
  readonly actors: ReadonlyArray<PresentationActorState>;
  readonly ball: PresentationBallState;
  readonly contact?: ContactEventMarker;
  readonly glass?: GlassEventMarker;
  readonly floorBounces?: ReadonlyArray<FloorBounceMarker>;
  readonly impactBurst?: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly progress: number;
    readonly color: string;
    /** Optional 0..1 contact intensity derived from real stroke speed/resolution. */
    readonly strength?: number;
  };
  /** Optional read-only presentation authority cue (auto vs manual control of Alex). */
  readonly authority?: 'auto' | 'manual';
  /** Optional opt-in presentation mode (absent = PR94 baseline renderer parity). */
  readonly visualMode?: 'feedback-v1' | 'premium-v1';
  /** Optional read-only deterministic aiming preview during manual right-stick aim (never guarantees execution outcome). */
  readonly aimPreview?: {
    readonly origin: { readonly x: number; readonly y: number; readonly z: number };
    readonly target: { readonly x: number; readonly z: number };
    readonly gesture: 'pressure' | 'finesse' | 'placed';
    readonly color: string;
    readonly apexY: number;
    /** Serve target: no schematic lob/drive arc before the service bounce. */
    readonly targetOnly?: true;
    readonly careerServiceTarget?: true;
    readonly rangeOnly?: true;
    readonly rangeOpacity?: number;
    /** Career World: half sides of the area the ball can really come down in, in metres, and the chance that it stays in play. */
    readonly spread?: { readonly x: number; readonly z: number; readonly chance: number; readonly open?: boolean };
  };
  /** Truthful chronological score visible at this moment (never reveals scoreAfter prematurely!) */
  readonly visibleScore?: MatchScoreState;
  /** Revealed ONLY after the rally resolves (never during mid-rally playback) */
  readonly outcome?: PointOutcomeMarker;
  readonly diagnostics: {
    readonly interpolatedBetweenSamples: boolean;
    readonly missingFields: ReadonlyArray<string>;
    readonly glassScope: 'native-rear-only';
    readonly label: string;
  };
}

export interface RenderedContactTelemetry {
  readonly pointIndex: number;
  readonly strokeIndex: number;
  readonly shot: string;
  readonly actorId: string;
  readonly identity: AthleteIdentityId;
  readonly identitySupported: boolean;
  /** Generic authored sprite banks dressed by actual generated sporting style, never a named likeness. */
  readonly generatedCast?:Readonly<{style:'power'|'agility'|'control'}>;
  readonly action: AthleteActionKind;
  readonly poseStatus: PoseCoverageStatus;
  readonly measurementOrigin: ContactMeasurementOrigin;
  readonly nativeImpactTimestampRecorded: boolean;
  readonly gripStageX?: number;
  readonly gripStageY?: number;
  readonly frameIndex?: number;
  readonly kernelContact?: ContactEventMarker['kernelContact'];
  readonly sweetSpotStageX: number;
  readonly sweetSpotStageY: number;
  readonly ballStageX: number;
  readonly ballStageY: number;
  readonly separationStagePx: number;
  readonly stageWidthPx: number;
  readonly stageHeightPx: number;
  readonly isStrikeEvent: boolean;
  /** True only when measured at a recorded native impact timestamp (false for presentation-derived live contacts). */
  readonly exactImpact: boolean;
}

export const DEFAULT_HERO_EQUIPMENT: EquipmentLoadout = {
  racket: 'northglass',
  jersey: 'starter',
  overgrip: 'cream',
  wristband: 'navy',
  shoes: 'starter:shoes',
  shorts: 'starter:shorts',
};

export const DEFAULT_PARTNER_EQUIPMENT: EquipmentLoadout = {
  racket: 'northglass',
  jersey: 'starter',
  overgrip: 'cream',
  wristband: 'navy',
};

export const DEFAULT_RIVAL_EQUIPMENT: EquipmentLoadout = {
  racket: 'backyard',
  jersey: 'backyard',
  overgrip: 'cream',
  wristband: 'navy',
};

/**
 * Resolves a native athlete display name + role into a supported authored sprite identity
 * or an explicitly flagged `'unknown'` fallback. Never fabricates authored identity for
 * unauthored roster members.
 */
export function resolveNativeActorIdentity(
  name: string,
  isHero: boolean,
  team: 'near' | 'far',
): { identity: AthleteIdentityId; supported: boolean } {
  if (isHero) return { identity: 'alex', supported: true };
  const clean = name.trim().toLowerCase();
  if (team === 'near') {
    if (clean === 'mateo' || clean.startsWith('mateo ')) {
      return { identity: 'mateo', supported: true };
    }
    return { identity: 'unknown', supported: false };
  }
  if (clean === 'mia' || clean.startsWith('mia ')) return { identity: 'mia', supported: true };
  if (clean === 'leo' || clean.startsWith('leo ')) return { identity: 'leo', supported: true };
  if (clean === 'nora' || clean.startsWith('nora ')) return { identity: 'nora', supported: true };
  if (clean === 'sam' || clean.startsWith('sam ')) return { identity: 'sam', supported: true };
  return { identity: 'unknown', supported: false };
}

/**
 * Maps real native `ArchiveLoadout` (6 slots) to the renderer's visual equipment channels
 * while preserving exact raw IDs so unsupported slots/models are disclosed honestly.
 */
export function mapNativeArchiveToEquipmentLoadout(
  archiveLoadout?: ArchiveLoadout,
  frozenKit?:readonly FrozenArtPiece[],
): EquipmentLoadout {
  const raw = archiveLoadout ?? {};

  // Racket: 3 independent authored pixel-art geometries (northglass, backyard, graphite_pro)
  let racket: RacketVisualId | string = 'northglass';
  if (raw.racket === '1:racket:common' || raw.racket === '1:racket:rare') {
    racket = 'backyard';
  } else if (raw.racket === '2:racket:common' || raw.racket === '2:racket:rare') {
    racket = 'northglass';
  } else if (raw.racket) {
    // Tier 1 epic/legendary or Tier 3-4 carbon frames use Graphite Pro authored carbon geometry
    racket = 'graphite_pro';
  }

  // Jersey: 3 honest palette layers (starter teal, backyard terracotta, club_slate)
  let jersey: JerseyVisualId | string = 'starter';
  if (raw.jersey?.startsWith('1:')) {
    jersey = 'backyard';
  } else if (raw.jersey) {
    jersey = 'club_slate';
  }

  // Overgrip: 3 honest handle-wrap palette layers (cream, coral, teal)
  let overgrip: OvergripVisualId | string = 'cream';
  if (raw.overgrip?.startsWith('1:')) {
    overgrip = 'coral';
  } else if (raw.overgrip) {
    overgrip = 'teal';
  }

  if(ART_TEST_BUILD&&raw.overgrip==='r:overgrip:legendary:hybrid'&&pizzaCatalogArtTestEntry(raw.overgrip))overgrip='cream'; // cloth wrap also on an ordinary starter racket

  // Wristband: 3 honest right-wrist palette layers (navy, amber, teal)
  let wristband: WristbandVisualId | string = 'navy';
  if (raw.wristband?.startsWith('1:')) {
    wristband = 'amber';
  } else if (raw.wristband) {
    wristband = 'teal';
  }

  const levels=import.meta.env.DEV?frozenVisualLevels(raw,frozenKit):undefined;
  if(equippedHeadwear(raw.wristband))wristband='navy'; // visual neutral base; exact sixth ID retained below
  return {
    racket,
    jersey,
    overgrip,
    wristband,
    shoes: raw.shoes ?? 'starter:shoes',
    shorts: raw.shorts ?? 'starter:shorts',
    ...(levels?{visualLevels:levels}:{}),
    rawNative: {
      racket: raw.racket ?? 'starter:racket',
      jersey: raw.jersey ?? 'starter:jersey',
      overgrip: raw.overgrip ?? 'starter:overgrip',
      wristband: raw.wristband ?? 'starter:wristband',
      shoes: raw.shoes ?? 'starter:shoes',
      shorts: raw.shorts ?? 'starter:shorts',
    },
  };
}

/**
 * Honest 6-channel equipment coverage report for any native or presentation loadout.
 * Never claims palette separation is unique geometry, and explicitly discloses unsupported slots.
 */
export function buildEquipmentCoverageReport(loadout: EquipmentLoadout, renderedWorn: WornTiers={}): EquipmentSlotReport[] {
  const raw = loadout.rawNative ?? {};
  const knownRackets = new Set(['northglass', 'backyard', 'graphite_pro']);
  const knownJerseys = new Set(['starter', 'backyard', 'club_slate']);
  const knownOvergrips = new Set(['cream', 'teal', 'coral']);
  const knownWristbands = new Set(['navy', 'teal', 'amber']);

  const racketSupported = knownRackets.has(loadout.racket);
  const jerseySupported = knownJerseys.has(loadout.jersey);
  const overgripSupported = knownOvergrips.has(loadout.overgrip);
  const wristbandSupported = knownWristbands.has(loadout.wristband);
  const headwear=equippedHeadwear(raw.wristband), hiddenHeadwear=headwear&&headwearHidden();

  const role = raw.racket && loadout.racket==='graphite_pro' && courtRole(raw.racket);
  const exactRacketMapped =
    !raw.racket ||
    raw.racket === 'starter:racket' ||
    raw.racket === '1:racket:common' ||
    raw.racket === '2:racket:common' ||
    raw.racket === '1:racket:epic' ||
    Boolean(role);

  return [
    {
      channel: 'racket',
      equippedId: raw.racket ?? loadout.racket,
      visualId: role ? 'role:'+role : loadout.racket,
      renderMode: racketSupported ? (exactRacketMapped ? 'authored_geometry' : 'fallback_base') : 'fallback_base',
      honestNote: !racketSupported
        ? 'Unknown racket ID — falling back to Northglass base sprite'
        : exactRacketMapped
          ? raw.racket?.startsWith('r:') ? 'Role-specific court silhouette and simplified model coloration; not the full item illustration' : 'Independent authored pixel-art racket geometry'
          : 'Higher-tier frame mapped to authored Graphite Pro carbon fallback',
    },
    {
      channel: 'jersey',
      equippedId: raw.jersey ?? loadout.jersey,
      visualId: loadout.jersey,
      renderMode: jerseySupported ? 'palette_layer' : 'fallback_base',
      honestNote: jerseySupported
        ? 'Jersey fabric palette separation preserving skin, hair, and shorts'
        : 'Unknown jersey ID — falling back to Starter Teal polo',
    },
    {
      channel: 'overgrip',
      equippedId: raw.overgrip ?? loadout.overgrip,
      visualId: loadout.overgrip,
      renderMode: overgripSupported ? 'palette_layer' : 'fallback_base',
      honestNote: overgripSupported
        ? 'Independent handle-wrap color shift on racket grip pixels'
        : 'Unknown overgrip ID — falling back to cream grip wrap',
    },
    {
      channel: 'wristband',
      equippedId: raw.wristband ?? loadout.wristband,
      visualId: headwear?'headwear:'+headwear.kind:loadout.wristband,
      renderMode: headwear?(hiddenHeadwear?'fallback_base':'authored_geometry'):wristbandSupported?'palette_layer':'fallback_base',
      honestNote: headwear?hiddenHeadwear?'Headwear hidden by visual preference; equipped ID and bonuses unchanged':'TEST headwear prototype in active court and Home; legacy previews not verified':wristbandSupported
        ? 'Right-wrist accessory band layer on Alex'
        : 'Unknown wristband ID — falling back to navy wristband',
    },
    {
      channel: 'shorts',
      equippedId: raw.shorts ?? loadout.shorts ?? 'starter:shorts',
      visualId: renderedWorn.shorts ?? 'base_shorts',
      renderMode: renderedWorn.shorts ? 'palette_layer' : 'unsupported',
      honestNote: renderedWorn.shorts ? 'Independently traced garment tier palette; original geometry, not unique rarity art' : 'Retains original navy shorts sprite',
    },
    {
      channel: 'shoes',
      equippedId: raw.shoes ?? loadout.shoes ?? 'starter:shoes',
      visualId: renderedWorn.shoes ?? 'base_shoes',
      renderMode: renderedWorn.shoes ? 'palette_layer' : 'unsupported',
      honestNote: renderedWorn.shoes ? 'Independently traced garment tier palette; original geometry, not unique rarity art' : 'Retains original court sneakers sprite',
    },
  ];
}
