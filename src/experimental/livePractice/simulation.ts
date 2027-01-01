import {courtHooks} from '../skillWeb/courtHooks';
import {ownedTechniques,validFrozenSkillWeb,type FrozenSkillWebV1} from '../skillWeb/careerPlan';
import { CHARGE_TICKS, chargeMobility, chargePace } from './chargeLaw';
import { assertNoSkillTestReplay, readContextualTestTechniques, type SkillTestHooks } from './skillTestHooks';
import { brakeGrip, followMobility, STROKE_MOBILITY } from './stepLaw';
import { passingRoom, placeBite } from './placeLaw';
import type { Ground } from './ground';
import { missChance, shotRow, smashNerve, type ShotId } from './shotSkill';
import { validTechniqueLoadoutV1, type TechniqueIdV1, type TechniqueLoadoutV1 } from '../athleteMastery9/techniqueRegistryV1';
import { manualServiceTarget } from './manualServicePractice';
import { isMirroredServiceRules, serviceSideSign } from './serviceSideV3';
import { rehearsalAngleDispersion } from './rehearsalAngleDispersion';
import { highCourtUnitV1,highPowerTimeCutV1,bodyEnduranceCostFactorV1,type HighCourtBuild } from './highCourtV1';
import { gearEnduranceCostFactorV6 } from '../bplus/integerRarityPoolV6';
import { gearEnduranceCostFactor } from '../bplus/integerRarityPoolV5';
import { advanceStamina, recoverStamina, staminaFatigue, staminaFatigueV2, fullStamina, type StaminaV1 } from './unifiedStamina';
import { readOpponentPolicyV1, type OpponentPolicyV1 } from './opponentPolicyV1';
import { selectD23HeroTendency, selectD23RivalAlternative, type D23RivalAlternative, type D23RivalIntent, type HeroMasteryTier, type HeroTendency } from './d23RivalAdapter';
import { harderNominalReturn, preferSoftAngleA1 } from './softAngleA1';
import { selectD23AthleteMastery } from './d23AthleteMastery';
import { contextualContact, type ContextualBuild, type ContextualContact } from './contextualV1';
import type { AthleteActionKind } from '../integratedMatch/contract';
import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { advanceBall, advanceDead, stopAtNet, driveTo, driveToCapped, otherTeam, sideOf, type Ball, type Contact, type PointResult, type Team } from './ball';

export const STEP = 1 / 60;
export const RULES_VERSION = 1;
export const DEFAULT_SEED = 16;
export const SCENARIOS = ['reach', 'glass', 'coverage'] as const;
/** Kernel mechanics, individually switchable so benchmarks can ablate them. All on is the shipped behaviour. */
export const KERNEL = {
  /** Athletes misread a fresh shot and correct as it nears, instead of knowing the exact trajectory. */
  perception: true,
  /** Auto keeps its aim inside the side glass by the scatter its own execution will have. */
  riskAwareAim: true,
  /** Glass recoveries are harder to execute accurately. */
  glassDifficulty: true,
  /** Auto attacks open space with flat fast shots when the contact allows it. */
  openSpaceAttack: true,
  /** High balls struck from a forward position are smashed flat into open space. */
  overhead: true,
  /** Resting depth follows the opponents: step in when they are pushed back, drop back when they crowd the net. */
  adaptiveDepth: true,
  /** Stretched, running contacts cost accuracy (including depth) and recovery time. */
  contactCost: true,
  /** Receivers need a human reaction time (0.37 s, less with Agility) before committing to a fresh shot. */
  reaction: true,
  /** Reaction is individual and graded: each receiver starts reading the shot at contact and commits fully after their own reaction time. */
  anticipation: true,
  /** Distance covered inside a point builds exertion: long rallies slow athletes and widen their scatter (Agility resists). */
  fatigue: true,
  /** Shot pace and stretch cost execution: scatter grows with the speed a shot needs and a rushed or fast shot can be netted. */
  paceError: true,
  /** Initiative: a deep lob or a fast attack takes it; the team holding it advances to the net, the other retreats, and retreating from a ball played over the head costs a turn (Agility shortens it). */
  initiative: true,
  /** Auto also keeps its depth aim inside the back glass by its expected depth scatter. Off by default: it cuts rear-wall endings but hands Net Pressure the game (see docs). */
  depthAwareAim: false,
};
export type Scenario = typeof SCENARIOS[number];
/** Start states that are never shown in the UI: used only to check that tuning on the visible scenarios generalizes. */
export const HOLDOUT_SCENARIOS = ['wide', 'short', 'high'] as const;
export type HoldoutScenario = typeof HOLDOUT_SCENARIOS[number];
/** 'serve' starts the point with an underhand serve (see ServeSpec) instead of a fed ball. */
export type ScenarioId = Scenario | HoldoutScenario | 'serve' | 'prep_attack' | 'prep_volley';
/** Tactical identities reuse the career taxonomy: Balanced, Net Pressure (attacking) and Patient Defense (defensive). */
export const STYLES = ['balanced', 'attacking', 'defensive'] as const;
export type Style = typeof STYLES[number];
export type Styles = Record<Team, Style>;
interface StyleProfile {
  /** Resting depth behind the net (m) when the ball is low / high. */
  restLow: number; restHigh: number;
  /** Net occupation: a ball struck from closer than this is treated as an attacking chance. */
  attackDepth: number;
  /** Willingness to attack a ball above this height. */
  attackHeight: number;
  /** Flat drive arc when attacking / defending; lower = flatter and riskier. */
  attackArc: number; safeArc: number;
  /** Aim scatter multiplier: risk tolerance. */
  risk: number;
  /** Depth (m) beyond which a low ball is lobbed; defenders lob earlier. */
  lobDepth: number;
  /** Whether attacking shots may target the short corners. */
  shortCorners: boolean;
  /** Partner coverage: how far the cover player sits off the chaser, in meters of lateral width. */
  coverWidth: number;
  /** Lateral aim margin (m from the centreline) for corner targets; wider is riskier near the side glass. */
  margin: number;
  /** Extra metres Auto keeps between its aim and the side glass beyond its expected scatter. */
  safety: number;
  /** Distance (m) from the nearest rival at which a corner counts as open enough to attack with a flat shot. */
  openSpace: number;
  /** How strongly resting depth follows the opponents' depth (Balanced adapts most; the specialists stay closer to type). */
  adapt: number;
}
export const STYLE_PROFILES: Record<Style, StyleProfile> = {
  balanced: { restLow: 5.0, restHigh: 6.5, attackDepth: 4.75, attackHeight: 1.05, attackArc: 0.57, safeArc: 0.86, risk: 1, lobDepth: 7.4, shortCorners: true, coverWidth: 2.35, margin: 4.18, safety: 0.25, openSpace: 2.8, adapt: 1.0 },
  attacking: { restLow: 3.2, restHigh: 5.6, attackDepth: 5.4, attackHeight: 0.95, attackArc: 0.62, safeArc: 0.86, risk: 1, lobDepth: 8.6, shortCorners: false, coverWidth: 2.1, margin: 4.22, safety: 0.1, openSpace: 2.2, adapt: 0.35 },
  defensive: { restLow: 5.2, restHigh: 6.9, attackDepth: 4.75, attackHeight: 1.05, attackArc: 0.57, safeArc: 0.95, risk: 0.9, lobDepth: 6.4, shortCorners: true, coverWidth: 2.5, margin: 4.1, safety: 0.4, openSpace: 3.6, adapt: 0.35 },
};
export type ActorId = 'alex' | 'mateo' | 'mia' | 'leo';

export interface Direction { x: number; z: number }
export type Authority = 'auto' | 'manual';
/** Actual aimed practice contact, in court metres. Bounds describe the sampled
 * target, not the ball's observed landing, return odds, or a future shot. */
/** One stroke of Alex and the draw that decided it. */
export type OwnLuck = Readonly<{ tick: number; x: number; y: number; z: number; draw: number; missed: boolean; action: AthleteActionKind; technique?: TechniqueIdV1; /** Distance to the ball as a share of the reach. */ stretch: number; build: Build }>;
export type RehearsalAimRisk = Readonly<{
  tick: number;
  aim: Readonly<Direction>;
  lateralHalfSpan: number;
  depthHalfSpan: number;
  overlapsSideWall: boolean;
  overlapsRearWall: boolean;
  /** Chance of the shot rule to put this contact into the net or long. Absent where a set has no such rule. */
  miss?: number;
  /** Metres between this drive and the nearest rival it passes, under place law 1. */
  room?: number;
}>;
/** Optional shot intent. x: lateral placement (-1 left .. 1 right). y: gesture, up (-1) requests pressure, down (+1) a softer, higher shot. */
export interface Aim { x: number; y: number }
/** `kept`: the thumb was lifted before the ball came. The aim and the strength reached so far stay until the stroke. */
export interface RacketInput { held: boolean; kept?: true; swing?: Aim | null }
export const RACKET_V1 = 'racket-release-v1' as const;
export const RACKET_HELD_V1 = 'racket-held-v1' as const;
export const RACKET_PREP_B = 'racket-prep-b-v1' as const;
export const RACKET_PREP_C = 'racket-prep-c-v1' as const;
export const RACKET_CAPABILITY_V1 = 'racket-capability-v1' as const;
/** Wave IV.A2: capability-v1 plus doubles coordination (best-opportunity fallback in interception planning). */
export const RACKET_COORDINATION_V1 = 'racket-coordination-v1' as const;
/** A633 opt-in, non-serving, unscored laboratory: no career or record alias. */
export const RACKET_A633_LAB_V1 = 'racket-a633-preparation-risk-v1' as const;
/** Geometry-corrected A633 laboratory. Keep the original pilot replay exact. */
export const RACKET_A633_LAB_V2 = 'racket-a633-preparation-risk-v2' as const;
export const RACKET_POWER_V1 = 'racket-power-v1' as const;
/** Local unrewarded H62 experiment; not registered with career settlement. */
export const RACKET_UNIFIED_STAMINA_V1 = 'racket-unified-stamina-v1' as const;
export const RACKET_UNIFIED_STAMINA_V2 = 'racket-unified-stamina-v2' as const;
/** Non-recording short-set lab only; no career or settlement registry alias. */
export const RACKET_MANUAL_SERVICE_LAB_V1 = 'racket-manual-service-lab-v1' as const;
/** Only in explicitly versioned ordinary-career setups; all non-service A633 v2 laws unchanged. */
export const RACKET_MANUAL_SERVICE_CAREER_V1 = 'racket-d23-rpg-stamina-a633-techniques-manual-service-1' as const;
/** Isolated no-save court law TEST only. Never selected by career/competition settlement. */
export const RACKET_SERVICE_FENCE_LAB_V2 = 'racket-manual-service-fence-lab-v2' as const;
export const RACKET_SERVICE_FENCE_CAREER_V2 = 'racket-d23-rpg-stamina-a633-techniques-service-fence-2' as const;
export const RACKET_SERVICE_RULES_LAB_V3 = 'racket-manual-service-rules-lab-v3' as const;
export const RACKET_SERVICE_RULES_CAREER_V3 = 'racket-d23-rpg-stamina-a633-techniques-service-rules-3' as const;
export const RACKET_MANUAL_GLASS_CAREER_V1 = 'racket-d23-rpg-stamina-a633-techniques-manual-glass-1' as const;
export const RACKET_MANUAL_CATALOGUE_CAREER_V1 = 'racket-d23-rpg-stamina-a633-techniques-manual-catalogue-1' as const;
// Isolated Sporting Choice TEST: distinct from every earlier archived contact law.
export const RACKET_SPORTING_CHOICE_CAREER_V1 = 'racket-d23-rpg-stamina-a633-techniques-sporting-choice-1' as const;
const isManualCatalogue = (v: unknown) => v === RACKET_MANUAL_CATALOGUE_CAREER_V1 || v === RACKET_SPORTING_CHOICE_CAREER_V1;
export const isManualServiceCareerExecution=(v:unknown)=>v===RACKET_MANUAL_SERVICE_CAREER_V1||v===RACKET_SERVICE_FENCE_CAREER_V2||v===RACKET_SERVICE_RULES_CAREER_V3||v===RACKET_MANUAL_GLASS_CAREER_V1||isManualCatalogue(v);
const isServiceLab=(v?:unknown)=>v===RACKET_MANUAL_SERVICE_LAB_V1||v===RACKET_SERVICE_FENCE_LAB_V2||v===RACKET_SERVICE_RULES_LAB_V3;
export const isManualService=(v?:unknown)=>isServiceLab(v)||isManualServiceCareerExecution(v);
const isA633V2=(v?:unknown)=>v===RACKET_D23_STAMINA_A633_TECHNIQUES_V2||isManualServiceCareerExecution(v);
export const RACKET_D23_STAMINA_CAREER = 'racket-d23-rpg-stamina-1' as const;
// Isolated local A633 ordinary Live only. Archived Stamina and lab identities are immutable.
export const RACKET_D23_STAMINA_A633_CAREER = 'racket-d23-rpg-stamina-a633-1' as const;
export const RACKET_D23_STAMINA_FLAT_DRIVE = 'racket-d23-rpg-stamina-flat-drive-1' as const;
export const RACKET_D23_STAMINA_TECHNIQUES = 'racket-d23-rpg-stamina-techniques-1' as const;
export const RACKET_D23_STAMINA_A633_TECHNIQUES = 'racket-d23-rpg-stamina-a633-techniques-1' as const;
export const RACKET_D23_STAMINA_A633_TECHNIQUES_V2 = 'racket-d23-rpg-stamina-a633-techniques-2' as const;
export const isTechniqueCareer = (v?: unknown) => v === RACKET_D23_STAMINA_TECHNIQUES || v === RACKET_D23_STAMINA_A633_TECHNIQUES || isA633V2(v);
const isA633Career = (v?: RacketVersion) => v === RACKET_D23_STAMINA_A633_CAREER || v === RACKET_D23_STAMINA_A633_TECHNIQUES || isA633V2(v);
const isStaminaCareer = (v?: RacketVersion) => v === RACKET_D23_STAMINA_CAREER || v === RACKET_D23_STAMINA_A633_CAREER || v === RACKET_D23_STAMINA_FLAT_DRIVE || isTechniqueCareer(v);
const v5Features = (v?: RacketVersion) => v === RACKET_D23_RPG_V5 || isStaminaCareer(v);
const isUnifiedStamina = (v?: RacketVersion) => v === RACKET_UNIFIED_STAMINA_V1 || v === RACKET_UNIFIED_STAMINA_V2 || isServiceLab(v) || isStaminaCareer(v);
export const RACKET_CONVERGENCE_V1 = 'racket-convergence-v1' as const;
/** Unrewarded practice only; never assign this version to a career or Cup recorder. */
export const RACKET_SOFT_ANGLE_A1 = 'racket-soft-angle-a1' as const;
/** D23 hero-only ordinary Live; adding opponent policy requires a different identity. */
export const RACKET_D23_HERO_SOFT_ANGLE_V1 = 'racket-d23-hero-soft-angle-v1' as const;
// D23 bounded rival placement only. Later action-family selection requires a new replay identity.
export const RACKET_D23_RIVAL_PLACEMENT_V1 = 'racket-d23-rival-placement-v1' as const;
/** D23 Integrated Sporting RPG v1: ordinary-first hero mastery (Soft Angle, Bandeja Bite), Endurance reserve,
 * optional frozen rival placement policy, and the recorded effective racket vector. New replay identity;
 * every earlier version above stays byte-identical. Ordinary career Live only. */
export const RACKET_D23_RPG_V1 = 'racket-d23-rpg-v1' as const;
export const RACKET_D23_RPG_V2 = 'racket-d23-rpg-v2' as const;
/** v2 plus technique mastery tiers from permanent ranks and the Earth late-point window. */
export const RACKET_D23_RPG_V4 = 'racket-d23-rpg-v4' as const;
export const RACKET_D23_RPG_V5 = 'racket-d23-rpg-v5' as const;
export const RACKET_D23_RPG_V3 = 'racket-d23-rpg-v3' as const;
export const RACKET_D23_RIVAL_PROFILES_V1 = 'racket-d23-rival-profiles-v1' as const;
export type RacketVersion = typeof RACKET_SPORTING_CHOICE_CAREER_V1 | typeof RACKET_MANUAL_CATALOGUE_CAREER_V1 | typeof RACKET_MANUAL_GLASS_CAREER_V1 | typeof RACKET_SERVICE_RULES_LAB_V3 | typeof RACKET_SERVICE_RULES_CAREER_V3 | typeof RACKET_SERVICE_FENCE_CAREER_V2 | typeof RACKET_SERVICE_FENCE_LAB_V2 | typeof RACKET_MANUAL_SERVICE_CAREER_V1 | typeof RACKET_MANUAL_SERVICE_LAB_V1 | typeof RACKET_D23_STAMINA_A633_TECHNIQUES_V2 | typeof RACKET_D23_STAMINA_A633_TECHNIQUES | typeof RACKET_D23_STAMINA_TECHNIQUES | typeof RACKET_D23_STAMINA_FLAT_DRIVE | typeof RACKET_A633_LAB_V2 | typeof RACKET_A633_LAB_V1 | typeof RACKET_D23_STAMINA_A633_CAREER | typeof RACKET_D23_STAMINA_CAREER | typeof RACKET_UNIFIED_STAMINA_V2 | typeof RACKET_UNIFIED_STAMINA_V1 | typeof RACKET_D23_RPG_V5 | typeof RACKET_D23_RPG_V4 | typeof RACKET_D23_RPG_V3 | typeof RACKET_D23_RPG_V2 | typeof RACKET_D23_RIVAL_PROFILES_V1 | typeof RACKET_D23_RPG_V1 | typeof RACKET_D23_RIVAL_PLACEMENT_V1 | typeof RACKET_D23_HERO_SOFT_ANGLE_V1 | typeof RACKET_SOFT_ANGLE_A1 | typeof RACKET_CONVERGENCE_V1 | typeof RACKET_POWER_V1 | typeof RACKET_V1 | typeof RACKET_HELD_V1 | typeof RACKET_PREP_B | typeof RACKET_PREP_C | typeof RACKET_CAPABILITY_V1 | typeof RACKET_COORDINATION_V1;
export const isCapability = (v?: RacketVersion) => v === RACKET_CAPABILITY_V1 || isCoordination(v);
const isA633Lab = (v?: RacketVersion) => v === RACKET_A633_LAB_V1 || v === RACKET_A633_LAB_V2;
export const isCoordination = (v?: RacketVersion) => isA633Lab(v) || isUnifiedStamina(v) || v === RACKET_D23_RPG_V5 || v === RACKET_D23_RPG_V4 || v === RACKET_D23_RPG_V3 || v === RACKET_D23_RPG_V2 || v === RACKET_D23_RIVAL_PROFILES_V1 || v === RACKET_D23_RPG_V1 || v === RACKET_D23_RIVAL_PLACEMENT_V1 || v === RACKET_D23_HERO_SOFT_ANGLE_V1 || v === RACKET_SOFT_ANGLE_A1 || v === RACKET_CONVERGENCE_V1 || v === RACKET_COORDINATION_V1 || v === RACKET_POWER_V1;
export const isPreparation = (v?: RacketVersion) => v === RACKET_PREP_B || v === RACKET_PREP_C || isCapability(v);
export const PREP_TICKS = 24;
const AIM_HYSTERESIS = 46 / 256;
/** Preserve the selected hemisphere in the small horizontal transition band. */
export function hemisphereAim(aim: Aim, previous: Aim | null): Aim {
  const y = Math.abs(aim.y) >= AIM_HYSTERESIS ? aim.y : (previous && previous.y > 0 ? 1 : -1) * AIM_HYSTERESIS;
  return { x: aim.x, y };
}
export const preparationMobility = (p: number) => 1 - 0.28 * Math.max(0, Math.min(1, (p - 0.55) / 0.45));

export interface TickInput { tick: number; move: Direction | null; aim?: Aim | null; racket?: RacketInput }
export type Gesture = 'pressure' | 'finesse' | 'placed';
/** Practice-only athlete expression on the existing three axes (1-10, 5 is neutral). It acts through mechanics, never win probability. */
/** Match axes on the kernel scale (1-10, 5 neutral). `sync` is the partner's pair chemistry (0-100), read only for the second athlete of a pair. */
/** Integrated RPG v3 only. Tier 1 is absent; each tier is frozen at preparation from permanent ranks. */
export type RpgMasteryV3 = { readonly angle?: 2 | 3; readonly rush?: 2 | 3 };
export interface Build extends HighCourtBuild { gearEnduranceV1?:number; gearEnduranceV2?:number; /** Rally law 1: share of the usual appetite for a risky smash (rallyLaw.ts). */ wait?: number; /** The club court of the set, on the athlete's build like the other laws of a set (ground.ts). */ ground?: Ground; /** Step law 1: only the thumb moves the player while it is down (stepLaw.ts). */ step?: 1; /** Where a hand-aimed drive goes decides how late the rivals reach it (placeLaw.ts). */ place?: 1; /** Depth law 1: `read` counts in parts of a tick. */ fine?: 1; /** Depth law 1: learned techniques look for their moment on more balls. */ wide?: 1; /** Share of a hard shot's surprise this player sees coming. */ read?: number; /** Shots follow the common difficulty table (shotSkill.ts). */ shotSkill?: 1; /** A held stroke charges slowly and costs speed from the start (chargeLaw.ts). */ charge?: 1; /** Shots this player does better than their stats say (playerFormula.ts). */ perk?: Readonly<Partial<Record<ShotId, number>>>; /** Partner only: whose shots they choose, instead of the pair's plan. */ manner?: Style; /** Developer TEST hooks (skillTestHooks.ts); no setup or record can carry them. */ skillTest?: SkillTestHooks; skillWebV1?:FrozenSkillWebV1; techniqueLoadoutV1?: TechniqueLoadoutV1; racketProfileV2?: 'power' | 'control'; courtSideV1?: 'left' | 'right'; progression?: { endurance:number; angle:boolean; tendency?: HeroTendency; mastery?: RpgMasteryV3; flatDrive?: 1 | 2 | 3 }; power: number; agility: number; control: number; sync?: number; contextual?: ContextualBuild }
export const NEUTRAL_BUILD: Build = { power: 5, agility: 5, control: 5 };
export const BUILD_PRESETS = {
  balanced: { power: 5, agility: 5, control: 5 },
  power: { power: 8, agility: 4, control: 3 },
  agility: { power: 3, agility: 8, control: 4 },
  control: { power: 4, agility: 3, control: 8 },
} as const satisfies Record<string, Build>;
export type Builds = Partial<Record<ActorId, Build>>;
/** Existing Angle and Rush execution remains the same; the shared tape may not disagree. */
export function matchesLegacyTechniqueBindings(progression:Build['progression'],loadout:TechniqueLoadoutV1):boolean {
  if (!progression || Object.hasOwn(progression,'flatDrive')) return false;
  const angle = loadout.active.find(x=>x.id==='soft_angle');
  const rush = loadout.active.find(x=>x.id==='net_rush');
  return (angle?.tier ?? 0) === (progression.angle ? progression.mastery?.angle ?? 1 : 0) &&
    (rush?.tier ?? 0) === (progression.tendency === 'net_attacker' ? progression.mastery?.rush ?? 1 : 0);
}

/** Kernel attribute scale: practice builds use 1-10 (5 neutral); career-derived builds may extend to -2.5..12.5 so late-career gaps are not clamped away. */
/** Builds of earlier laws never leave -2.5..12.5, so the wider bound changes nothing for them; court law 1 uses it. */
const BUILD_MIN = -7.5, BUILD_MAX = 20;
/** Depth law 1: seconds a soft angle has to take from the rivals; a short ball that gains less only invites them forward. */
const ANGLE_GAIN = .3;
export const axis = (v: number) => (Math.max(BUILD_MIN, Math.min(BUILD_MAX, v)) - 5) / 5;
export const physicalAxis=(build:Build,key:'power'|'agility'|'control'):number=>build.highAxesV1?highCourtUnitV1(build.highAxesV1[key],key):axis(build[key]);
const gearCost=(b:Build)=>b.gearEnduranceV2===undefined?gearEnduranceCostFactor(b.gearEnduranceV1??0):gearEnduranceCostFactorV6(b.gearEnduranceV2);
/** Older builds keep the exact previous arithmetic order. */
export function spendCourtStamina(value:number,build:Build,cost:number):number {
 const rank=build.progression?.endurance??0,gear=gearCost(build);
 return build.highAxesV1&&rank>4?Math.max(0,Math.min(1,value-cost*gear*bodyEnduranceCostFactorV1(rank))):advanceStamina(value,rank,cost*gear);
}
/** Exertion in a point, 0..1: metres run over FATIGUE_METERS, softened by Agility. */
export const FATIGUE_METERS = 80;
const exertion = (a: { build: Build; travel?: number }) => KERNEL.fatigue ? Math.min(1, (a.travel ?? 0) / FATIGUE_METERS) * (1 - 0.25 * physicalAxis(a.build,'agility')) : 0;
type ExecutionAthlete = { build: Build; travel?: number; staminaV1?: number; staminaV2?: true };
// Use the larger load, never stack it with the existing point-local travel term.
const activeLoad = (a: ExecutionAthlete) => a.staminaV1 === undefined ? exertion(a) : Math.max(exertion(a), staminaFatigue(a.staminaV1));
const v2Load = (a: ExecutionAthlete) => a.staminaV2 ? staminaFatigueV2(a.staminaV1 ?? 1) : 0;
export const speedOf = (a: ExecutionAthlete) => SPEED * (1 + 0.08 * physicalAxis(a.build,'agility')) * (1 - (a.staminaV2 ? Math.max(.14 * exertion(a), .24 * v2Load(a)) : .14 * activeLoad(a)));
const accelOf = (a: ExecutionAthlete) => ACCELERATION * (1 + 0.12 * physicalAxis(a.build,'agility')) * (1 - (a.staminaV2 ? Math.max(.10 * exertion(a), .20 * v2Load(a)) : .10 * activeLoad(a)));
/** Chemistry shortens (above 60) or lengthens (below 60) a partner's reading of the shot by up to a tick or two. */
const syncTicks = (a: { build: Build }) => a.build.sync === undefined ? 0 : Math.max(-2, Math.min(2, Math.round((a.build.sync - 60) / 25)));
export const reachOf = (a: ExecutionAthlete) => REACH * (1 + 0.05 * physicalAxis(a.build,'agility')) * (a.staminaV2 ? 1 - .16 * v2Load(a) : 1);
/** How much Control narrows the sideways scatter of every shot. */
export const controlSpread = (control: number) => 1 - 0.22 * control;
export const AIM_BUFFER_TICKS = 120;
export const PRESSURE_ARC = 0.46;
const PRESSURE_DEPTH = 7.0;
/** Reset Lob and Patient Bandeja by tier: share of the ordinary scatter left. */
const STEADY = [0.8, 0.7, 0.6] as const;
/** v3: how far the Earth reserve (at most 0.8) extends a learned technique's stretch window. */
const EARTH_WINDOW = 0.12;
const MASTERED_MARGIN = 0.25;
/** The ordinary-first probe with a wider required gain, for contacts only a higher tier may try. */
const masteredPreference = (ordinary: number | undefined, alternative: number | undefined) =>
  ordinary !== undefined && alternative !== undefined && Number.isFinite(ordinary) && Number.isFinite(alternative) &&
  alternative + MASTERED_MARGIN < ordinary;
/** Pressure target depth from the drag: a short drag into the feet of the net players up to the deep corner. */
export const pressureDepth = (y: number) => 4.0 + 4.2 * Math.max(0, Math.min(1, (-y - GESTURE_THRESHOLD) / (1 - GESTURE_THRESHOLD)));
export const GESTURE_THRESHOLD = 0.45;
type Stroke = {
  readonly action: AthleteActionKind;
  readonly start: number;
  readonly impact: number;
  end: number;
  madeContact: boolean;
  explicit?: true;
  preparation?: number;
};
export interface Athlete extends Direction {
  readonly id: ActorId;
  readonly team: Team;
  readonly lane: -1 | 1;
  readonly build: Build;
  vx: number;
  vz: number;
  facing: number;
  stride: number;
  /** Metres run in this point; drives exertion. */
  travel: number;
  intent: Direction;
  stroke: Stroke | null;
  preparation?: number;
  staminaV1?: number;
  staminaV2?: true;
  preparationAction?: AthleteActionKind;
  preparationMobility?: number;
}
/**
 * How a point ended, per athlete and pair, for objective readers (cups) and records. Event contract (stable, v1):
 *  - `winner`: the last stroke was not returned (second bounce); `actor` made it and `action` is its real stroke family.
 *  - `unforced_error` / `forced_error`: the last stroke went wrong (wall first, net, out, own floor or mesh). Forced means the striker was
 *    stretched (stretch >= 0.7 of reach) or the incoming ball was fast (>= 20 m/s); otherwise unforced.
 *  - `service_fault`: the serve was not legal (a first fault only; the point event of a double fault is the second fault).
 * Not distinguished by this kernel: vibora (never played), lob quality beyond the stroke family. Objectives needing them are unavailable.
 */
export interface Terminal { kind: 'winner' | 'unforced_error' | 'forced_error' | 'service_fault'; actor: ActorId; team: Team; action: AthleteActionKind }
export type PracticeEvent =
  | ({ kind: 'surface'; tick: number } & Contact)
  | { kind: 'stroke'; tick: number; actor: ActorId; action: AthleteActionKind; x: number; y: number; z: number; reach: number; offGlass: boolean; speed: number; stretch: number; incoming: number; clubRivalLift?: true; requested?: Gesture; resolved?: Gesture | 'auto'; contextual?: ContextualContact; target?: Direction; preparation?: number; recoveryTicks?: number; reserve?: number; softAngle?: { fromDepth:number;toDepth:number }; tendency?: HeroTendency; rivalDecision?: D23RivalIntent; powerAttack?: { availablePace: number; timeSaved: number }; masteryWindow?: 'tier' | 'earth'; technique?: TechniqueIdV1 }
  | ({ kind: 'point'; tick: number; terminal?: Terminal } & PointResult)
  | { kind: 'serve'; tick: number; actor: ActorId; attempt: 1 | 2; deuce: boolean; x: number; y: number; z: number; speed: number; requested?: Gesture }
  | { kind: 'authority'; tick: number; authority: Authority; x: number; z: number; vx: number; vz: number }
  | { kind: 'whiff'; tick: number; actor: ActorId; reason: 'unreachable' | 'illegal_contact' }
  | { kind: 'coverage'; tick: number; chaser: ActorId; cover: ActorId; target: Direction };

const SPEED = 5.65;
const ACCELERATION = 20;
const MIN_Z = 0.42;
/** Rivals this close to the net (m) are being pressed; a lob is the padel answer. */
const NET_ZONE = 3.9;
/** Shape of anticipation: 1 reads linearly from contact; higher waits for more of the preparation. */
const COMFORT_SMASH = 0.06;
const COMFORT_PRESSURE = 0.08;
/** Fraction of a fresh shot's speed that receivers misjudge at first (peak, before fading). */
const PERCEPTION_ERROR = 0.35;
const REACTION_TICKS = 22;
const DEPTH_SCATTER = 3.5;
/** Ball speed (m/s) up to which a shot costs no extra accuracy, and the caps of the two high-ball families. */
const PACE_FREE = 18;
const PACE_CAP_SMASH = 34;
const PACE_CAP_BANDEJA = 22;
/** Bandeja Bite (integrated RPG v1 only): flatter by this much arc, to this depth. */
const NET_MARGIN = 0.22;
/** Extra metres Auto keeps between its depth aim and the back glass beyond its expected depth scatter. */
const DEPTH_SAFETY = 0.0;
const DEPTH_RISK = 0.35;
/** Initiative: metres the holder advances, the other side retreats, ball speed (m/s) that takes it, and the turn cost of retreating. */
const INITIATIVE_ADVANCE = 2.0;
const INITIATIVE_RETREAT = 1.6;
const INITIATIVE_PACE = 17;
const TURN_BASE = 10;
const TURN_SPEED = 0.4;
const MAX_Z = 9.6;
const MAX_X = 4.63;
const REACH = 0.98;
const MIN_HEIGHT = 0.19;
const MAX_HEIGHT = 2.42;
const WINDUP = 5;
const FOLLOW_THROUGH = 15;
const READY_TICKS = 72;
const IDLE: Direction = { x: 0, z: 0 };

const SCENARIO_START: Record<Exclude<ScenarioId, 'serve'>, { ball: Omit<Ball, 'hitter' | 'bounced' | 'offGlass'>; alex: Direction; mateo: Direction }> = {
  reach: { ball: { x: -2.5, y: 1.48, z: 1.2, vx: -0.85, vy: -1.25, vz: 10.6 },
    alex: { x: -0.85, z: 6.55 }, mateo: { x: 2.85, z: 5.2 } },
  glass: { ball: { x: -2.6, y: 1.85, z: 2.1, vx: -0.15, vy: -0.7, vz: 12.55 },
    alex: { x: -0.3, z: 7.95 }, mateo: { x: 2.55, z: 5.4 } },
  coverage: { ball: { x: -0.7, y: 1.59, z: 1.3, vx: 0.15, vy: -0.75, vz: 9.2 },
    alex: { x: -1.8, z: 6.5 }, mateo: { x: 1.0, z: 6.45 } },
  wide: { ball: { x: 3.4, y: 1.5, z: 1.2, vx: 1.1, vy: -1.1, vz: 10.2 },
    alex: { x: -1.2, z: 6.0 }, mateo: { x: 2.4, z: 5.8 } },
  short: { ball: { x: 0.6, y: 1.05, z: 1.0, vx: -0.3, vy: -0.4, vz: 6.8 },
    alex: { x: -1.6, z: 5.0 }, mateo: { x: 1.9, z: 5.4 } },
  prep_attack: { ball: { x: -1.4, y: 3.3, z: -2.4, vx: 0.1, vy: 3.2, vz: 5.4 },
    alex: { x: -1.3, z: 3.8 }, mateo: { x: 2.3, z: 4.1 } },
  prep_volley: { ball: { x: -1.5, y: 1.3, z: 0.8, vx: 0.1, vy: 0.2, vz: 12 },
    alex: { x: -1.5, z: 2.8 }, mateo: { x: 2.3, z: 3.3 } },
  high: { ball: { x: -1.0, y: 2.6, z: 1.4, vx: 0.2, vy: 0.4, vz: 8.4 },
    alex: { x: -1.3, z: 5.6 }, mateo: { x: 2.0, z: 5.0 } },
};

/**
 * One serve attempt. The server drops the ball, lets it bounce behind the service line, strikes it below the waist and
 * must land it, on its first bounce, in the diagonal service box. Anything else is a fault.
 * Earlier kernels use camera-relative +x deuce. V3 service rules use the server-relative right half.
 */
export interface ServeSpec { server: ActorId; attempt: 1 | 2; deuce: boolean }
export const SERVICE_LINE = 6.95;
const SERVE_BASE_DEPTH = 8.4;
const SERVE_HAND = 1.05;
const SERVE_RADIUS = COURT_WORLD.BALL_RADIUS;
const SERVE_CONTACT_MAX = 0.9;
const TEAM_OF: Record<ActorId, Team> = { alex: 'near', mateo: 'near', mia: 'far', leo: 'far' };

function athlete(id: ActorId, team: Team, lane: -1 | 1, position: Direction, build: Build = NEUTRAL_BUILD): Athlete {
  return { id, team, lane, build, ...position, vx: 0, vz: 0, stride: 0, travel: 0,
    facing: team === 'near' ? Math.PI : 0, intent: IDLE, stroke: null };
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const sideSign = (team: Team) => team === 'near' ? 1 : -1;
const distance = (a: Direction, b: Direction) => Math.hypot(a.x - b.x, a.z - b.z);

function arrive(actor: Athlete, target: Direction): Direction {
  const scale = Math.max(0.9, distance(actor, target));
  return { x: (target.x - actor.x) / scale, z: (target.z - actor.z) / scale };
}

function bounds(team: Team, target: Direction): Direction {
  return { x: clamp(target.x, -MAX_X, MAX_X),
    z: sideSign(team) * clamp(sideSign(team) * target.z, MIN_Z, MAX_Z) };
}

function moveAthlete(actor: Athlete, direction: Direction, ball: Ball, strokeMobility = STROKE_MOBILITY, led = false): void {
  const magnitude = Math.max(1, Math.hypot(direction.x, direction.z));
  const mobility = actor.preparationMobility ?? 1;
  const speed = speedOf(actor) * (actor.stroke ? strokeMobility : mobility);
  const dx = direction.x * speed / magnitude - actor.vx;
  const dz = direction.z * speed / magnitude - actor.vz;
  const grip = led && (!actor.stroke || actor.stroke.madeContact) ? brakeGrip(direction.x * actor.vx + direction.z * actor.vz) : 1;
  const fraction = Math.min(1, grip * accelOf(actor) * (actor.stroke ? 1 : mobility) * STEP / Math.max(1e-9, Math.hypot(dx, dz)));
  actor.vx += dx * fraction;
  actor.vz += dz * fraction;
  const x = actor.x + actor.vx * STEP;
  const z = actor.z + actor.vz * STEP;
  const position = bounds(actor.team, { x, z });
  if (position.x !== x) actor.vx = 0;
  if (position.z !== z) actor.vz = 0;
  actor.x = position.x;
  actor.z = position.z;
  actor.travel += Math.hypot(actor.vx, actor.vz) * STEP;
  if (actor.staminaV1 !== undefined) {
    const velocity = Math.hypot(actor.vx, actor.vz);
    actor.staminaV1 = velocity > 2.5
      ? spendCourtStamina(actor.staminaV1,actor.build,(velocity - 2.5) * STEP * .016 * (actor.build.skillTest?.movementDrain(actor.staminaV1) ?? 1))
      : recoverStamina(actor.staminaV1, STEP * (1 - velocity / 2.5));
  }
  actor.stride = (actor.stride + Math.hypot(actor.vx, actor.vz) * STEP / 0.95) % 1;
  if (!actor.stroke) actor.facing = Math.atan2(ball.x - actor.x, ball.z - actor.z);
}

function playable(ball: Ball, team: Team, serveLive = false): boolean {
  // A serve must bounce in the box before it may be returned.
  if (serveLive && !ball.bounced) return false;
  return ball.hitter !== team && sideOf(ball.z) === team
    && Math.abs(ball.z) >= MIN_Z && ball.y >= MIN_HEIGHT && ball.y <= MAX_HEIGHT;
}

/** A shot that never lands in the court: into the net, or past the line to the back glass. */
function missedShot(ball: Ball, x: number, depth: number, hitter: Team, miss: 'net' | 'long'): void {
  ball.hitter = hitter; ball.bounced = ball.offGlass = false;
  const z = miss === 'net' ? 0 : depth * (COURT_WORLD.HALF_L + 0.6), y = miss === 'net' ? 0.45 : 1.3;
  const time = Math.max(0.16, Math.abs(z - ball.z) / (miss === 'net' ? 15 : 17));
  ball.vx = (clamp(x, -4, 4) - ball.x) * (miss === 'net' ? 0.4 : 0.8) / time; ball.vz = (z - ball.z) / time; ball.vy = (y - ball.y) / time + 9.81 * time / 2;
}

function chooseStroke(actor: Athlete, ball: Ball, lobDepth: number, rivalsAtNet: boolean): AthleteActionKind {
  const right = (ball.x - actor.x) * sideSign(actor.team) < 0;
  if (ball.offGlass) return right ? 'glass_recover_fh' : 'glass_recover_bh';
  // High balls by contact context: a smash needs a ball well above the head struck from a forward position;
  // otherwise it is a controlled bandeja (or a defensive high ball when the athlete is deep or stretched).
  if (ball.y > 1.65) return ball.y >= 2.0 && Math.abs(actor.z) < 5.8 ? 'smash' : 'bandeja';
  // Both opponents crowding the net: play over them instead of into them.
  if (rivalsAtNet && ball.y < 1.5) return 'lob';
  if (!ball.bounced && Math.abs(actor.z) < 4) return right ? 'volley_fh' : 'volley_bh';
  if (Math.abs(actor.z) > lobDepth && ball.y < 0.76) return 'lob';
  return right ? 'forehand' : 'backhand';
}

/** Meters of extra reach slack the partner must have before the chaser role changes hands (coordination v1). */
const ROLE_HYSTERESIS = 0.1;
interface Intercept { ball: Ball; chaser: Athlete }
export function stance(team: Team, ball: Ball): Direction {
  return bounds(team, { x: ball.x, z: ball.z + sideSign(team) * (ball.offGlass ? -0.48 : 0.52) });
}

// V2 separates athletic movement from anticipation. Partnership sync remains a distinct earned benefit.
export const a633ReactionTicks = (build: Build, version?: RacketVersion) =>
  KERNEL.reaction ? REACTION_TICKS - (isA633V2(version) ? 0 : Math.round(2 * physicalAxis(build,'agility'))) - syncTicks({build}) : 12;
const tauOf = (a: Athlete, version?: RacketVersion) => a633ReactionTicks(a.build, version);

function interceptDistance(actor: Athlete, target: Direction): number {
  const dx = target.x - actor.x;
  const dz = target.z - actor.z;
  const meters = Math.hypot(dx, dz);
  const closingSpeed = (dx * actor.vx + dz * actor.vz) / Math.max(0.1, meters);
  return meters - closingSpeed * 0.14;
}

/** Compare the two nominal return envelopes on the actual court, including the
 * bounce and glass. The estimate only selects a flight; it never resolves contact. */
function returnOpportunity(ball: Ball, rivals: readonly Athlete[], tick: number, version?: RacketVersion): number {
  const receiving = otherTeam(ball.hitter);
  let best = -Infinity;
  for (let ticks = 3; ticks <= 144; ticks += 3) {
    if (advanceBall(ball, STEP * 3)) break;
    if (!playable(ball, receiving)) continue;
    const time = ticks * STEP;
    const target = stance(receiving, ball);
    for (const rival of rivals) {
      const ready = Math.max(tauOf(rival, version) * STEP, ((rival.stroke?.end ?? tick) - tick) * STEP);
      const slack = reachOf(rival) + speedOf(rival) * Math.max(0, time - ready) - interceptDistance(rival, target);
      best = Math.max(best, slack);
    }
  }
  return best;
}

/** A capped velocity alone does not prove the ball clears the net and lands legally. */
function clearFirstBounce(ball: Ball): boolean {
  const sample = { ...ball };
  for (let elapsed = 0; elapsed < 144; elapsed += 3) {
    let first: Contact | undefined;
    const ended = advanceBall(sample, STEP * 3, contact => { first ??= contact; });
    if (first) return first.surface === 'floor' && first.team === otherTeam(ball.hitter);
    if (ended) return false;
  }
  return false;
}

function protectedAutoTarget(aim: Direction, depth: number, spread: number, paceFactor: number, safety: number, depthSpread: number): Direction {
  // Preserve the ordinary scatter margin at the side glass and, when enabled, at the rear wall.
  const xMax = Math.max(1.5, 4.93 - spread * paceFactor / 2 - safety);
  const zMax = KERNEL.depthAwareAim ? Math.max(4.5, 9.85 - depthSpread * paceFactor * DEPTH_RISK - DEPTH_SAFETY) : Infinity;
  return { x: clamp(aim.x, -xMax, xMax), z: depth * Math.min(Math.abs(aim.z), zMax) };
}

// Reuse R7's forward flight probe, interceptor selection and deliberate deep glass recovery pattern.
// Reach remains a separate check against the actual live ball and actual athlete on the impact tick.
function findIntercept(ball: Ball, pair: Athlete[], serveLive = false, coordinated = false, incumbent?: Athlete): Intercept | undefined {
  const probe = { ...ball };
  let nearest: Intercept | undefined;
  let best: Intercept | undefined;
  let bestMargin = -Infinity;
  let beforeGlass: Intercept | undefined;
  let deepBounce = ball.bounced && Math.abs(ball.z) >= 7.1 && ball.z * ball.vz > 0;
  for (let ticks = 3; ticks <= 144; ticks += 3) {
    const ended = advanceBall(probe, STEP * 3, contact => {
      if (contact.surface === 'floor' && Math.abs(contact.z) >= 7.1) deepBounce = true;
    });
    if (ended) break;
    if (!playable(probe, pair[0].team, serveLive)) continue;
    const target = stance(pair[0].team, probe);
    const arrival = (a: Athlete) => interceptDistance(a, target);
    const time = ticks * STEP;
    const reachSlack = (a: Athlete) => 0.61 + speedOf(a) * Math.max(0, time - 0.13) - arrival(a);
    let chaser = arrival(pair[0]) <= arrival(pair[1]) ? pair[0] : pair[1];
    // Coordination: the athlete already working this flight keeps the role unless the partner is clearly closer.
    const held = coordinated && incumbent && pair.includes(incumbent) ? incumbent : undefined;
    if (held && chaser !== held && reachSlack(held) + ROLE_HYSTERESIS >= reachSlack(chaser)) chaser = held;
    const candidate = { ball: { ...probe }, chaser };
    nearest = candidate;
    if (coordinated) {
      // Remember the most reachable opportunity for either partner (largest reach slack), so that when nothing is
      // clearly reachable the pair keeps working the closest-to-reachable ball instead of the last probe sample.
      const slack = reachSlack;
      const margin = Math.max(slack(pair[0]), slack(pair[1]));
      if (margin > bestMargin + 1e-9) { bestMargin = margin; const other = pair[0] === (held ?? pair[0]) ? pair[1] : pair[0], keep = held ?? pair[0];
        best = { ball: { ...probe }, chaser: slack(keep) + (held ? ROLE_HYSTERESIS : 0) >= slack(other) ? keep : other }; }
    }
    if (arrival(chaser) > 0.61 + speedOf(chaser) * Math.max(0, time - 0.13)) continue;
    beforeGlass ??= candidate;
    if (!deepBounce && !probe.bounced && Math.abs(probe.z) > 7.1 && probe.z * probe.vz > 0) continue;
    if (!deepBounce || probe.offGlass || probe.z * probe.vz < 0) return candidate;
  }
  return beforeGlass ?? (coordinated ? best : undefined) ?? nearest;
}

function coverageTarget(cover: Athlete, partner: Athlete, chase: Direction, width: number): Direction {
  const openSide = chase.x < -0.7 ? 1 : chase.x > 0.7 ? -1 : cover.lane;
  // The covering player responds to both the intercept and their partner's actual displacement.
  const offset = clamp(-partner.x * 0.28, -0.85, 0.85);
  return bounds(cover.team, { x: openSide * width + offset,
    z: sideSign(cover.team) * clamp(Math.abs(chase.z) - 1.6, 3.3, 7.5) });
}

export class PracticePoint {
  readonly athletes: Athlete[];
  readonly events: PracticeEvent[] = [];
  private aimedRehearsalRisk?: RehearsalAimRisk;
  private ownLuck?: OwnLuck;
  /** Only on the copy `foreseeAim` plays ahead: every rule set answers there, not only those with a readout of their own. */
  declare private foreseeing?: true;
  readonly inputs: TickInput[] = [];
  readonly ball: Ball;
  tick = 0;
  authority: Authority = 'auto';
  result: PointResult | undefined;
  hits = 0;
  private rng: number;
  private plan: Intercept | undefined;
  private lastMove: Direction | null = null;
  private lastAim: Aim | null = null;
  private racketHeld = false;
  private racketKept = false;
  private heldConsumed = false;
  private heldTicks = 0;
  private selectedAim: Aim | null = null;
  private aimIntent: Aim | null = null;
  private aimUntil = -1;
  private misread = { x: 0, z: 0 };
  private perceptionRng = 0x9e3779b9;
  private coverage: { chaser: ActorId; target: Direction } | undefined;
  private lastHit = -60;
  private initiative: Team | undefined;
  private usedContextualSignature = false;
  private readonly contextualTestTechniques?: TechniqueLoadoutV1['active'];
  /** Set by `hit` only for a build with TEST hooks: what this contact costs instead. */
  private contactEnergy: { scale: number; speed?: number } | undefined;
  private serveState: { spec: ServeSpec; phase: 'ready' | 'drop' | 'flight'; impact: number; settled: boolean; returnTeam: Team } | undefined;

  declare readonly unifiedStaminaV1?: StaminaV1;
  declare readonly opponentPolicyV1?: OpponentPolicyV1;

  constructor(readonly scenario: ScenarioId, readonly seed = DEFAULT_SEED, readonly styles: Styles = { near: 'balanced', far: 'balanced' }, readonly builds: Builds = {}, readonly receiver: Team = 'near', readonly serve?: ServeSpec, readonly racketVersion?: RacketVersion, readonly clubRivalReply?: 'lift', opponentPolicy?: OpponentPolicyV1, stamina?: StaminaV1) {
    const frozen=builds.alex?.skillWebV1;
    if(Object.hasOwn(builds.alex??{},'skillWebV1')&&(!validFrozenSkillWeb(frozen)||racketVersion!==RACKET_SPORTING_CHOICE_CAREER_V1||Object.hasOwn(builds.alex??{},'skillTest')))throw new Error('Invalid frozen skill web TEST');
    if(Object.entries(builds).some(([id,b])=>id!=='alex'&&Object.hasOwn(b,'skillWebV1')))throw new Error('Skill web TEST belongs to hero');
    this.contextualTestTechniques = frozen?ownedTechniques(frozen):readContextualTestTechniques(builds.alex?.skillTest, builds.alex?.techniqueLoadoutV1);
    if (isServiceLab(racketVersion) && (scenario !== 'serve' || !serve || !stamina || opponentPolicy || clubRivalReply)) throw new Error('Manual service requires an unsaved served practice point');
    if (isA633Lab(racketVersion) &&
        ((scenario !== 'glass' && scenario !== 'prep_attack') || serve || clubRivalReply || opponentPolicy || stamina))
      throw new Error('A633 supports unscored glass and overhead rehearsals only');
    // A633 combined practice can use only the existing unscored rehearsal
    // feeds (including the lateral reach challenge). The career recorder independently admits served points only.
    const combinedWarmup = (racketVersion === RACKET_D23_STAMINA_A633_TECHNIQUES || isA633V2(racketVersion)) &&
      (scenario === 'glass' || scenario === 'prep_attack' || scenario === 'reach' || scenario === 'prep_volley') && !serve && receiver === 'near';
    const ordinaryServe = scenario === 'serve' && Boolean(serve);
    if ((racketVersion === RACKET_SERVICE_FENCE_CAREER_V2 || racketVersion === RACKET_SERVICE_RULES_CAREER_V3 || racketVersion === RACKET_MANUAL_GLASS_CAREER_V1 || isManualCatalogue(racketVersion)) && !ordinaryServe) throw new Error('Service fence career TEST requires an ordinary served setup');
    if (isTechniqueCareer(racketVersion) &&
        ((!ordinaryServe && !combinedWarmup) || !stamina || !opponentPolicy || clubRivalReply ||
         !validTechniqueLoadoutV1(builds.alex?.techniqueLoadoutV1) ||
         !matchesLegacyTechniqueBindings(builds.alex?.progression,builds.alex.techniqueLoadoutV1)))
      throw new Error('Ordinary techniques need a bound hero loadout, served point, Unified Stamina and frozen opponents');
    if (racketVersion === RACKET_D23_STAMINA_FLAT_DRIVE &&
        (scenario !== 'serve' || !serve || !stamina || !opponentPolicy || clubRivalReply))
      throw new Error('Flat Drive pilot needs a served point with Unified Stamina and a frozen opponent policy');
    for (const [id, build] of Object.entries(builds)) {
      if (Object.hasOwn(build, 'techniqueLoadoutV1') && (!isTechniqueCareer(racketVersion) || id !== 'alex'))
        throw new Error('Ordinary techniques need a bound hero pilot setup');
      if (build.skillTest && (!isTechniqueCareer(racketVersion) || id !== 'alex'))
        throw new Error('Skill web TEST hooks need the ordinary technique kernel and the hero');
      const progression = build.progression;
      if (progression && Object.hasOwn(progression, 'flatDrive') &&
          (racketVersion !== RACKET_D23_STAMINA_FLAT_DRIVE || id !== 'alex' ||
           (progression.flatDrive !== 1 && progression.flatDrive !== 2 && progression.flatDrive !== 3)))
        throw new Error('Flat Drive needs a bound hero pilot setup');
    }
    if (isA633Career(racketVersion) &&
        ((!ordinaryServe && !combinedWarmup) || !stamina || !opponentPolicy || clubRivalReply))
      throw new Error('A633 career needs a served point with Unified Stamina and a frozen opponent policy');
    if (racketVersion === RACKET_D23_RIVAL_PLACEMENT_V1 || racketVersion === RACKET_D23_RIVAL_PROFILES_V1 || racketVersion === RACKET_D23_RPG_V2 || racketVersion === RACKET_D23_RPG_V3 || racketVersion === RACKET_D23_RPG_V4 || v5Features(racketVersion) || (racketVersion === RACKET_D23_RPG_V1 && opponentPolicy !== undefined)) {
      const frozen = readOpponentPolicyV1(opponentPolicy);
      if (!frozen || clubRivalReply) throw new Error('Unsupported opponent policy point');
      this.opponentPolicyV1 = frozen;
    } else if (opponentPolicy !== undefined) throw new Error('Opponent policy kernel mismatch');
    if (racketVersion !== RACKET_D23_RPG_V1 && racketVersion !== RACKET_D23_RPG_V2 && racketVersion !== RACKET_D23_RPG_V3 && racketVersion !== RACKET_D23_RPG_V4 && !v5Features(racketVersion) && builds.alex?.progression?.tendency !== undefined) throw new Error('A hero tendency needs the integrated RPG kernel');
    if (racketVersion !== RACKET_D23_RPG_V3 && racketVersion !== RACKET_D23_RPG_V4 && !v5Features(racketVersion) && builds.alex?.progression?.mastery !== undefined) throw new Error('Technique mastery needs a mastery-compatible integrated RPG kernel');
    const start = SCENARIO_START[scenario === 'serve' ? 'reach' : scenario];
    // A far-side reception is the same start rotated half a turn: the near pair feeds, the far pair receives.
    const flip = receiver === 'far' ? -1 : 1;
    const rot = (d: Direction): Direction => ({ x: d.x * flip, z: d.z * flip });
    this.ball = { ...start.ball, x: start.ball.x * flip, z: start.ball.z * flip, vx: start.ball.vx * flip, vz: start.ball.vz * flip,
      hitter: receiver === 'far' ? 'near' : 'far', bounced: false, offGlass: false, ...(builds.alex?.ground === undefined ? {} : { ground: builds.alex.ground }) };
    const liveHeroBuild=frozen?{...builds.alex!,skillTest:courtHooks(frozen.ranks)}:builds.alex;
    this.athletes = receiver === 'far' ? [
      athlete('alex', 'near', -1, { x: -2.4, z: 5.4 }, liveHeroBuild),
      athlete('mateo', 'near', 1, { x: 2.55, z: 5.2 }, builds.mateo),
      athlete('mia', 'far', -1, rot(start.mateo), builds.mia),
      athlete('leo', 'far', 1, rot(start.alex), builds.leo),
    ] : [
      athlete('alex', 'near', -1, start.alex, liveHeroBuild),
      athlete('mateo', 'near', 1, start.mateo, builds.mateo),
      athlete('mia', 'far', -1, { x: -2.4, z: -5.4 }, builds.mia),
      athlete('leo', 'far', 1, { x: 2.55, z: -5.2 }, builds.leo),
    ];
    if ((this.builds.alex?.courtSideV1 ?? this.builds.alex?.contextual?.side) === 'right') {
      for (const a of this.athletes.filter(a => a.team === 'near')) Object.assign(a, { x: -a.x, lane: -a.lane });
    }
    if (isUnifiedStamina(racketVersion) !== (stamina !== undefined)) throw new Error('Unified Stamina practice identity mismatch');
    if (stamina !== undefined) {
      if (!isUnifiedStamina(racketVersion) || (opponentPolicy && !isStaminaCareer(racketVersion)) || clubRivalReply ||
        !Object.keys(fullStamina()).every(id => Number.isFinite(stamina[id as ActorId]) && stamina[id as ActorId] >= 0 && stamina[id as ActorId] <= 1))
        throw new Error('Unsupported Unified Stamina practice replay');
      this.unifiedStaminaV1 = Object.freeze({...stamina});
      for (const actor of this.athletes) {
        actor.staminaV1 = stamina[actor.id];
        if (racketVersion !== RACKET_UNIFIED_STAMINA_V1) actor.staminaV2 = true;
      }
    }
    if (serve) this.setUpServe(serve);
    this.rng = seed >>> 0 || 1;
  }

  /** Legal serving positions: server behind the service line, partner at the net, diagonal receivers. */
  private setUpServe(serve: ServeSpec): void {
    const team = TEAM_OF[serve.server];
    const mirrored = isMirroredServiceRules(this.racketVersion);
    const s = serviceSideSign(serve.server, serve.deuce, mirrored);
    const sg = sideSign(team);
    const place = (a: Athlete, x: number, z: number, lane: -1 | 1) => Object.assign(a, { x, z, lane, facing: sg > 0 ? Math.PI : 0 });
    const returnTeam = otherTeam(team);
    for (const a of this.athletes) {
      if (a.team === team) {
        if (a.id === serve.server) place(a, s * 1.6, sg * SERVE_BASE_DEPTH, s as -1 | 1);
        else place(a, -s * 2.3, sg * 2.4, -s as -1 | 1);
      } else if (a.lane === -s) place(a, -s * 2.4, -sg * 8.0, a.lane);
      else place(a, s * 2.4, -sg * 2.6, a.lane);
    }
    const server = this.athletes.find(a => a.id === serve.server)!;
    Object.assign(this.ball, { x: server.x + (mirrored ? sg * 0.32 : 0.32), y: SERVE_HAND, z: server.z - sg * 0.18, vx: 0, vy: 0, vz: 0, hitter: team, bounced: false, offGlass: false });
    this.serveState = { spec: serve, phase: 'ready', impact: 0, settled: false, returnTeam };
  }

  get ready() { return this.tick < READY_TICKS; }

  /** Read-only current near-pair interception assignment for court presentation.
   * The plan may change or be overridden by Manual; this never asserts a hit,
   * exposes the target, or computes a new anticipation.  A serve must first
   * legally bounce; discarded plans and outgoing balls have no role. */
  nearPairChaser(): 'alex' | 'mateo' | undefined {
    if (this.ready || this.result || this.serveUnsettled() || this.ball.hitter !== 'far' || !this.plan) return;
    const id = this.plan.chaser.id;
    return id === 'alex' || id === 'mateo' ? id : undefined;
  }

  /** Presentation-only: the current legal return plan assigns Alex a glass
   * recovery and the uncommitted held aim is still waiting for that rebound.
   * A plan may change; this says nothing about eventual reach or contact. */
  waitingForOwnGlassReturn(): boolean {
    return this.nearPairChaser() === 'alex' && this.aimCommand?.phase === 'holding' &&
      Boolean(this.plan?.ball.offGlass && !this.ball.offGlass);
  }

  /**
   * Wave VI.A scheduling guard, read-only: the player still owns movement, holds the racket, has an explicit swing
   * in flight or a buffered aim that has not been used. Fast-forward is refused while this is true.
   */
  get manualCommitment(): boolean {
    return this.authority === 'manual' || this.racketCommitment;
  }

  /** Distinguish the right-zone obligation from simultaneous left-zone steering. */
  get racketCommitment(): boolean {
    const stroke = this.athletes[0]?.stroke;
    return this.racketHeld || Boolean(stroke?.explicit && this.tick < stroke.end)
      || Boolean(this.aimIntent && this.tick <= this.aimUntil);
  }

  step(manual: Direction | null, aimInput: Aim | null = null, racket?: RacketInput): void {
    if (this.result) return;
    this.tick += 1;
    const input = manual && {
      x: Math.round(clamp(manual.x, -1, 1) * 1024) / 1024,
      z: Math.round(clamp(manual.z, -1, 1) * 1024) / 1024,
    };
    let aim = aimInput && {
      x: Math.round(clamp(aimInput.x, -1, 1) * 256) / 256,
      y: Math.round(clamp(aimInput.y, -1, 1) * 256) / 256,
    };
    const preparing = isPreparation(this.racketVersion);
    const heldNow = Boolean(this.racketVersion && racket?.held);
    if (preparing) {
      if (!heldNow) this.selectedAim = null;
      else if (aim && Math.hypot(aim.x, aim.y) > 0) this.selectedAim = hemisphereAim(aim, this.selectedAim);
      if (heldNow && aim && Math.hypot(aim.x, aim.y) > 0) aim = this.selectedAim;
    }
    const moveChanged = input?.x !== this.lastMove?.x || input?.z !== this.lastMove?.z;
    const aimChanged = aim?.x !== this.lastAim?.x || aim?.y !== this.lastAim?.y;
    const held = Boolean(this.racketVersion && racket?.held);
    const rawSwing = this.racketVersion ? racket?.swing : undefined;
    const swing = rawSwing && {
      x: Math.round(clamp(rawSwing.x, -1, 1) * 256) / 256,
      y: Math.round(clamp(rawSwing.y, -1, 1) * 256) / 256,
    };
    const kept = held && Boolean(racket?.kept);
    const racketChanged = held !== this.racketHeld || kept !== this.racketKept || swing !== undefined;
    if (moveChanged || aimChanged || racketChanged) {
      const record: TickInput = { tick: this.tick, move: input };
      if (aim || this.lastAim) record.aim = aim;
      if (racketChanged) record.racket = { held, ...(kept ? { kept: true as const } : {}), ...(swing === undefined ? {} : { swing }) };
      this.inputs.push(record);
      this.lastMove = input;
      this.lastAim = aim;
    }
    // A consumed held gesture owns exactly one stroke. Its release cannot commit another.
    const released = this.racketHeld && !held;
    const consumedRelease = released && this.heldConsumed;
    if (held !== this.racketHeld) this.heldConsumed = false;
    this.racketHeld = held;
    this.racketKept = kept;
    this.heldTicks = held ? this.heldTicks + 1 : 0;
    if (!this.racketVersion) {
      // Legacy buffered aim is unchanged.
      if (aim) { this.aimIntent = aim; this.aimUntil = Infinity; }
      else if (this.aimUntil === Infinity) this.aimUntil = this.tick + AIM_BUFFER_TICKS;
    }
    const alex = this.athletes[0];
    const authority = input ? 'manual' : 'auto';
    if (authority !== this.authority) {
      this.authority = authority;
      const { x, z, vx, vz } = alex;
      this.events.push({ kind: 'authority', tick: this.tick, authority, x, z, vx, vz });
    }
    // Step law 1: whoever does not serve may choose a place before the serve.
    const early = alex.build.step === 1 && this.serveState?.spec.server !== 'alex' ? input : null;
    if (this.tick <= READY_TICKS) {
      if (early || alex.build.step === 1 && (alex.vx || alex.vz)) moveAthlete(alex, early ?? IDLE, this.ball, undefined, true);
      return;
    }
    if (this.serveState && this.serveState.phase !== 'flight') { this.serveStep(early); return; }

    const receiving = otherTeam(this.ball.hitter);
    const pair = this.athletes.filter(a => a.team === receiving);
    const quickest = isA633V2(this.racketVersion) ? 0 : Math.max(...pair.map(a => physicalAxis(a.build,'agility')));
    const age = this.tick - this.lastHit;
    const reacting = age < Math.min(...pair.map(a => this.lateness(a)));
    if ((KERNEL.anticipation || !reacting) && (!this.plan || this.tick % 4 === 0)) this.plan = findIntercept(this.perceived(pair, quickest), pair, this.serveUnsettled(), isCoordination(this.racketVersion), this.plan?.chaser);
    const plan = this.plan;
    const chaser = plan?.chaser ?? pair[0];
    const cover = pair.find(a => a !== chaser)!;
    const chaseTarget = plan ? stance(receiving, plan.ball) : chaser;
    const coverTarget = coverageTarget(cover, chaser, chaseTarget, STYLE_PROFILES[this.styles[receiving]].coverWidth);
    if (plan && (!this.coverage || this.coverage.chaser !== chaser.id || distance(this.coverage.target, coverTarget) >= 0.35)) {
      this.events.push({ kind: 'coverage', tick: this.tick, chaser: chaser.id, cover: cover.id, target: coverTarget });
      this.coverage = { chaser: chaser.id, target: coverTarget };
    }

    for (const actor of this.athletes) {
      if (actor.stroke && this.tick >= actor.stroke.end) actor.stroke = null;
      const profile = STYLE_PROFILES[this.styles[actor.team]];
      const rest = {
        x: actor.lane * 2.25 + this.ball.x * 0.16,
        z: sideSign(actor.team) * this.restDepth(actor.team, profile),
      };
      let target = plan && actor === chaser ? chaseTarget : plan && actor === cover ? coverTarget : rest;
      if (plan && actor.team === receiving && age < this.lateness(actor)) {
        // Graded anticipation: awareness of the shot grows continuously from contact to this athlete's own reaction time.
        const aware = KERNEL.anticipation ? ((t) => t * Math.sqrt(t))(age / this.lateness(actor)) : 0;
        target = { x: rest.x + (target.x - rest.x) * aware, z: rest.z + (target.z - rest.z) * aware };
      }
      actor.intent = actor === alex && input ? input : arrive(actor, target);
      if (KERNEL.initiative && plan && actor === chaser && actor.team === receiving && !(actor === alex && input)
        && Math.abs(target.z) - Math.abs(actor.z) > 2.2 && age < this.lateness(actor) + TURN_BASE - (isA633V2(this.racketVersion) ? 0 : Math.round(3 * physicalAxis(actor.build,'agility')))) {
        // Retreating from a ball played over the head: the athlete first has to turn and gather speed.
        actor.intent = { x: actor.intent.x * TURN_SPEED, z: actor.intent.z * TURN_SPEED };
      }
      if (preparing) {
        const userOwns = actor === alex && held;
        // Auto uses the same finite preparation state; it commits only when its
        // predicted stance is close, not while sprinting to the interception.
        const autoPrepare = !userOwns && actor === chaser && plan && actor.team === receiving
          && !reacting && distance(actor, chaseTarget) < 1.15 && (!plan.ball.offGlass || this.ball.offGlass);
        const wants = !actor.stroke && (userOwns ? !this.heldConsumed : autoPrepare);
        // Same law for each athlete, whether a player or Auto requests preparation.
        const prepRate = isA633Lab(this.racketVersion)
          ? 1 + 0.24 * clamp((actor.build.power - 1) / 9, 0, 1)
          : isA633Career(this.racketVersion)
            ? 1 + 0.24 * clamp((actor.build.power - 1) / 9 - 0.25 * staminaFatigue(actor.staminaV1 ?? 1), 0, 1)
            : 1;
        // Charge law 1: only a stroke the player holds. It starts from nothing, fills evenly and slows the player as it fills.
        const charging = userOwns && actor.build.charge === 1;
        const before = charging && this.heldTicks === 1 ? 0 : actor.preparation ?? 0;
        // A stroke kept after the thumb was lifted neither fills nor empties, and goes on slowing the player as much as it is full.
        const gain = userOwns && kept ? 0 : prepRate / (charging ? CHARGE_TICKS : PREP_TICKS);
        actor.preparation = wants && !(actor === alex && released) ? Math.min(1, before + gain) : 0;
        actor.preparationMobility = charging ? chargeMobility(actor.preparation) : (this.racketVersion === RACKET_PREP_C || isCapability(this.racketVersion)) ? preparationMobility(actor.preparation) : 1;
        actor.preparationAction = wants ? this.intentStroke(actor, plan?.ball ?? this.ball, userOwns ? aim : null) : undefined;
      }
      const led = actor === alex && input !== null && actor.build.step === 1;
      moveAthlete(actor, actor.intent, this.ball, led && actor.stroke?.madeContact ? followMobility(this.tick - actor.stroke.impact, FOLLOW_THROUGH) : undefined, led);
    }

    let first: Contact | undefined;
    let result = advanceBall(this.ball, STEP, contact => {
      this.events.push({ kind: 'surface', tick: this.tick, ...contact });
      first ??= contact;
    }, (this.racketVersion === RACKET_SERVICE_FENCE_LAB_V2 || this.racketVersion === RACKET_SERVICE_FENCE_CAREER_V2 || isMirroredServiceRules(this.racketVersion)) && this.hits === 1 ? this.serveState?.returnTeam : undefined);
    const serving = this.serveState;
    if (serving && !serving.settled && first) {
      // The first surface the served ball meets decides it: it must be the diagonal box on its first bounce.
      const sign = serviceSideSign(serving.spec.server, serving.spec.deuce, isMirroredServiceRules(this.racketVersion));
      const ok = first.surface === 'floor' && first.team === serving.returnTeam && Math.abs(first.z) <= SERVICE_LINE + 0.04
        && first.x * -sign >= -0.04 && Math.abs(first.x) <= 5.04;
      if (ok) {
        serving.settled = true;
        // Service position is compulsory. Recover the formation only once the serve is legal.
        const formation = this.builds.alex?.courtSideV1 ?? this.builds.alex?.contextual?.side;
        if (formation && serving.returnTeam === 'far') {
          const lane = formation === 'left' ? -1 : 1;
          Object.assign(this.athletes[0]!, { lane });
          Object.assign(this.athletes[1]!, { lane: -lane });
        }
      }
      else result = { winner: serving.returnTeam, reason: 'service_fault' };
    }
    if (result) {
      this.result = result;
      const terminal = this.terminalOf(result);
      this.events.push({ kind: 'point', tick: this.tick, ...result, ...(terminal ? { terminal } : {}) });
      return;
    }

    // A release commits one real windup. No proximity check here: contact can honestly miss.
    // Do not override an existing automatic or explicit stroke, including its recovery.
    if (this.racketVersion && swing !== undefined && !consumedRelease && !alex.stroke && (!preparing || swing === null)) {
      const probe = { ...this.ball };
      advanceBall(probe, STEP * WINDUP);
      alex.stroke = { action: swing && swing.y >= GESTURE_THRESHOLD && !probe.offGlass && probe.y <= 1.65 ? 'lob' : chooseStroke(alex, probe, STYLE_PROFILES[this.styles.near].lobDepth, this.rivalsAtNet('near')),
        start: this.tick, impact: this.tick + WINDUP, end: this.tick + WINDUP + FOLLOW_THROUGH, madeContact: false, explicit: true, ...(preparing ? { preparation: 0 } : {}) };
      if (preparing) { alex.preparation = 0; alex.preparationMobility = 1; alex.preparationAction = undefined; }
      this.aimIntent = swing;
      this.aimUntil = alex.stroke.impact;
    }

    // A committed swing is observable even if the incoming ball belongs to the other team.
    const explicit = alex.stroke;
    if (explicit?.explicit && explicit.impact === this.tick) {
      const legal = playable(this.ball, alex.team, this.serveUnsettled());
      if (!legal || distance(alex, this.ball) > reachOf(alex)) {
        this.events.push({ kind: 'whiff', tick: this.tick, actor: 'alex', reason: legal ? 'unreachable' : 'illegal_contact' });
        this.aimIntent = null;
      }
    }
    for (const actor of pair) {
      let stroke = actor.stroke;
      if (stroke?.impact !== this.tick || !playable(this.ball, actor.team, this.serveUnsettled())) continue;
      const reach = distance(actor, this.ball);
      if (reach > reachOf(actor)) continue;
      if (this.racketVersion && stroke.action === 'smash' && (this.ball.y < 2 || Math.abs(actor.z) >= 5.8)) {
        stroke = { ...stroke, action: this.strokeOf(actor, this.ball) };
        actor.stroke = stroke;
      }
      let clubRivalLift = false;
      // Exhibition-only: choose a lob from the same actual low, legal ground
      // contact. A prediction cannot override a now-mandatory glass, high,
      // net or volley choice; use the normal contact law and actual ball.
      if (this.clubRivalReply === 'lift' && actor.team === 'far' && this.ball.y < 0.76 &&
          (stroke.action === 'forehand' || stroke.action === 'backhand') && !this.ball.offGlass) {
        // Same eligible ground window as the ordinary stroke; use the team's
        // real style, not a new profile or invented opponent position.
        const actual = chooseStroke(actor, this.ball, STYLE_PROFILES[this.styles.far].lobDepth, this.rivalsAtNet('far'));
        if (actual === 'forehand' || actual === 'backhand') {
          stroke = { ...stroke, action: 'lob' };
          actor.stroke = stroke;
          clubRivalLift = true;
        }
      }
      if (preparing && actor === alex && stroke.explicit && this.aimIntent) {
        stroke = { ...stroke, action: this.intentStroke(actor, this.ball, this.aimIntent) };
        actor.stroke = stroke;
      }
      const { x, y, z, offGlass } = this.ball;
      const incoming = Math.hypot(this.ball.vx, this.ball.vy, this.ball.vz);
      const shot = this.hit(actor, stroke);
      if (actor.staminaV1 !== undefined) {
        const intensity = clamp(((this.contactEnergy?.speed ?? Math.hypot(this.ball.vx, this.ball.vz)) - 11) / 15, 0, 1);
        actor.staminaV1 = spendCourtStamina(actor.staminaV1,actor.build,(.016 + .060 * intensity) * (this.contactEnergy?.scale ?? 1));
      }
      if (shot.action && shot.action !== stroke.action) {
        stroke = { ...stroke, action: shot.action };
        actor.stroke = stroke;
      }
      this.events.push({ kind: 'stroke', tick: this.tick, actor: actor.id, action: stroke.action, x, y, z, reach, offGlass,
        speed: Math.hypot(this.ball.vx, this.ball.vy, this.ball.vz), stretch: reach / reachOf(actor), incoming, ...shot, ...(clubRivalLift ? { clubRivalLift: true as const } : {}), ...(preparing ? { preparation: stroke.preparation ?? 0, recoveryTicks: stroke.end - stroke.impact } : {}) });
      stroke.madeContact = true;
      this.hits += 1;
      return;
    }

    const waitingForGlass = plan?.ball.offGlass && !this.ball.offGlass;
    if (reacting || waitingForGlass || pair.some(a => a.stroke && a.stroke.impact > this.tick)) return;
    const probe = { ...this.ball };
    if (advanceBall(probe, STEP * WINDUP) || !playable(probe, receiving, this.serveUnsettled())) return;
    const heldAim = (this.racketVersion === RACKET_HELD_V1 || preparing) && held && !this.heldConsumed && aim && Math.hypot(aim.x, aim.y) > 0 ? aim : null;
    const heldReady = Boolean(heldAim || (preparing && held && !this.heldConsumed && this.heldTicks >= 9));
    const striker = pair.filter(a => !a.stroke && !(this.racketVersion && a === alex && held && !heldReady))
      .map(actor => {
        const stroke = { action: this.strokeOf(actor, probe), start: this.tick,
          impact: this.tick + WINDUP, end: this.tick + WINDUP + FOLLOW_THROUGH, madeContact: false, ...(preparing ? { preparation: actor.preparation ?? 0 } : {}) };
        const projected = { ...actor, stroke };
        for (let i = 0; i < WINDUP; i += 1) moveAthlete(projected, actor.intent, probe);
        return { actor, stroke, meters: distance(projected, probe) };
      })
      .sort((a, b) => a.meters - b.meters)[0];
    if (!striker || striker.meters > reachOf(striker.actor)) return;
    if (striker.actor === alex && heldReady) {
      striker.actor.stroke = { ...striker.stroke, action: preparing ? this.intentStroke(alex, probe, heldAim) : heldAim && heldAim.y >= GESTURE_THRESHOLD && !probe.offGlass && probe.y <= 1.65 ? 'lob' : striker.stroke.action, explicit: true };
      this.heldConsumed = true;
      this.aimIntent = heldAim;
      this.aimUntil = striker.stroke.impact;
    } else striker.actor.stroke = striker.stroke;
    if (preparing) {
      striker.actor.preparation = 0;
      striker.actor.preparationMobility = 1;
      striker.actor.preparationAction = undefined;
    }
  }

  private intentStroke(actor: Athlete, ball: Ball, aim: Aim | null): AthleteActionKind {
    const contextual = this.strokeOf(actor, ball);
    if (!aim || ball.offGlass || ball.y > 1.65) return contextual;
    if (aim.y > 0) return 'lob';
    if (contextual !== 'lob') return contextual;
    const right = (ball.x - actor.x) * sideSign(actor.team) < 0;
    return !ball.bounced && Math.abs(actor.z) < 4 ? (right ? 'volley_fh' : 'volley_bh') : (right ? 'forehand' : 'backhand');
  }

  /** Ball drop, bounce and the underhand strike. Nobody else moves meanwhile, except a player led by the thumb (`early`, step law 1). */
  private serveStep(early: Direction | null = null): void {
    const st = this.serveState!;
    const server = this.athletes.find(a => a.id === st.spec.server)!;
    for (const a of this.athletes) {
      if (a.stroke && this.tick >= a.stroke.end) a.stroke = null;
      moveAthlete(a, a.id === 'alex' && early || IDLE, this.ball, undefined, a.id === 'alex' && early !== null);
    }
    const drop = (b: Ball, state: { bounced: boolean }) => {
      b.vy -= 9.81 * STEP;
      b.y += b.vy * STEP;
      if (b.y <= SERVE_RADIUS) { b.y = SERVE_RADIUS; b.vy = -b.vy * 0.72; state.bounced = true; }
    };
    if (st.phase === 'ready') {
      st.phase = 'drop';
      const probe = { ...this.ball };
      const state = { bounced: false };
      let steps = 0;
      do { steps += 1; drop(probe, state); } while (!(state.bounced && probe.vy < 0 && probe.y <= SERVE_CONTACT_MAX) && steps < 240);
      st.impact = this.tick + steps - 1;
      server.stroke = { action: 'forehand', start: st.impact - WINDUP, impact: st.impact, end: st.impact + FOLLOW_THROUGH, madeContact: false };
      this.dropState = { bounced: false };
    }
    drop(this.ball, this.dropState!);
    if (this.tick < st.impact) return;
    this.serveHit(server, st);
    st.phase = 'flight';
  }

  private terminalOf(result: PointResult): Terminal | undefined {
    const last = [...this.events].reverse().find((e): e is Extract<PracticeEvent, { kind: 'stroke' }> => e.kind === 'stroke');
    if (!last) return undefined;
    const team = TEAM_OF[last.actor];
    if (result.reason === 'service_fault') return { kind: 'service_fault', actor: last.actor, team, action: 'serve' };
    if (result.reason === 'second_bounce') return { kind: 'winner', actor: last.actor, team, action: last.action };
    return { kind: last.stretch < 0.7 && last.incoming < 20 ? 'unforced_error' : 'forced_error', actor: last.actor, team, action: last.action };
  }

  private serveUnsettled(): boolean { return !!this.serveState && !this.serveState.settled; }

  private dropState: { bounced: boolean } | undefined;

  private serveHit(server: Athlete, st: NonNullable<PracticePoint['serveState']>): void {
    const first = st.spec.attempt === 1;
    const style = STYLE_PROFILES[this.styles[server.team]];
    const power = physicalAxis(server.build,'power');
    const control = physicalAxis(server.build,'control');
    const mirrored = isMirroredServiceRules(this.racketVersion);
    const sign = serviceSideSign(st.spec.server, st.spec.deuce, mirrored);
    const depthDir = -sideSign(server.team);
    const returner = this.athletes.find(a => a.team === st.returnTeam && a.lane === -sign)!;
    // Aim: away from the returner on the first serve, towards the safer middle of the box on the second.
    const wideX = -sign * 3.7;
    const tX = -sign * 1.0;
    const away = Math.abs(returner.x - wideX) >= Math.abs(returner.x - tX) ? wideX : tX;
    let targetX = first ? (this.random() < 0.3 ? (away === wideX ? tX : wideX) : away) : -sign * 2.4;
    let depth = first ? 6.3 : 5.9;
    let flight = first ? 0.66 - 0.04 * power : 0.9;
    let requested: Gesture | undefined;
    const lab = isManualService(this.racketVersion);
    const held = lab && server.id === 'alex' && this.racketHeld && !this.heldConsumed && this.heldTicks >= 1
      && this.lastAim && Math.hypot(this.lastAim.x,this.lastAim.y)>0 ? this.lastAim : null;
    const intent = !lab && server.id === 'alex' && this.aimIntent && this.tick <= this.aimUntil ? this.aimIntent : null;
    if (held) {
      const aim = manualServiceTarget(st.spec,held,power);
      targetX=aim.x;depth=Math.abs(aim.z);flight=aim.flight;requested=aim.gesture;
      this.heldConsumed=true;
    }
    if (intent) {
      // A manual serve states lateral placement and risk: pressure = deeper and flatter, finesse = shorter and safer.
      requested = intent.y <= -GESTURE_THRESHOLD ? 'pressure' : intent.y >= GESTURE_THRESHOLD ? 'finesse' : 'placed';
      const reach = Math.abs(intent.x) * 4.2;
      targetX = -sign * Math.max(0.5, reach);
      if (requested === 'pressure') { depth += 0.55; flight -= 0.08; }
      else if (requested === 'finesse') { depth -= 0.7; flight += 0.12; }
      if (this.aimUntil !== Infinity) this.aimIntent = null;
    }
    const width = (first ? 1.5 : 0.9) * style.risk * (1 - 0.22 * control);
    const long = (first ? 2.3 : 2.3) * style.risk * (1 - 0.15 * control);
    const { x, y, z } = this.ball;
    const tx = targetX + (this.random() - 0.5) * width * (mirrored ? sideSign(server.team) : 1);
    const tz = depthDir * (depth + (this.random() - 0.5) * long);
    driveTo(this.ball, tx, tz, flight, server.team);
    if (server.staminaV1 !== undefined) server.staminaV1 = spendCourtStamina(server.staminaV1,server.build,first ? .043 : .019);
    this.events.push({ kind: 'serve', tick: this.tick, actor: server.id, attempt: st.spec.attempt, deuce: st.spec.deuce, x, y, z,
      speed: Math.hypot(this.ball.vx, this.ball.vy, this.ball.vz), ...(requested ? { requested } : {}) });
    this.events.push({ kind: 'stroke', tick: this.tick, actor: server.id, action: 'forehand', x, y, z, reach: 0, offGlass: false, stretch: 0, incoming: 0,
      speed: Math.hypot(this.ball.vx, this.ball.vy, this.ball.vz), ...(requested ? { requested, resolved: requested } : {}) });
    if (server.stroke) server.stroke.madeContact = true;
    this.hits += 1;
    this.lastHit = this.tick; this.bite = 0;
    this.misread = { x: this.perceive() * 2.4, z: this.perceive() * 2 * PERCEPTION_ERROR * this.ball.vz };
    this.plan = undefined;
  }

  /**
   * What the receiving pair believes the ball is doing. A fresh shot is misjudged in speed and direction
   * (error grows with ball speed) and the error fades as the ball closes in, so late corrections are still possible.
   */
  private perceived(pair: Athlete[], quickest: number): Ball {
    if (!KERNEL.perception) return this.ball;
    const b = this.ball;
    const near = Math.min(...pair.map(a => Math.hypot(a.x - b.x, a.z - b.z)));
    const fade = Math.max(0, Math.min(1, (near - 1.5) / 7));
    const k = fade * (1 - 0.25 * quickest);
    return { ...b, vx: b.vx + this.misread.x * k, vz: b.vz + this.misread.z * k };
  }

  private restDepth(team: Team, profile: StyleProfile): number {
    let base = this.ball.y > 2.6 ? profile.restHigh : profile.restLow;
    if (KERNEL.initiative && this.initiative) base = this.initiative === team ? Math.max(3.4, base - INITIATIVE_ADVANCE) : Math.min(7.0, base + INITIATIVE_RETREAT);
    if (!KERNEL.adaptiveDepth) return base;
    const rivals = this.athletes.filter(a => a.team !== team);
    const rivalDepth = (Math.abs(rivals[0].z) + Math.abs(rivals[1].z)) / 2;
    return clamp(base - profile.adapt * (rivalDepth - 5.0), 2.8, 7.2);
  }

  private rivalsAtNet(team: Team): boolean {
    const rivals = this.athletes.filter(a => a.team !== team);
    return rivals.every(r => Math.abs(r.z) < NET_ZONE);
  }

  private perceive(): number {
    this.perceptionRng ^= this.perceptionRng << 13;
    this.perceptionRng ^= this.perceptionRng >>> 17;
    this.perceptionRng ^= this.perceptionRng << 5;
    return (this.perceptionRng >>> 0) / 0x100000000 - 0.5;
  }

  private random(): number {
    this.rng ^= this.rng << 13;
    this.rng ^= this.rng >>> 17;
    this.rng ^= this.rng << 5;
    return (this.rng >>> 0) / 0x100000000;
  }

  /** Ticks before an athlete answers the last hit. A hard shot that landed leaves the other pair a little later. */
  private bite = 0;
  private lateness(a: Athlete): number { return tauOf(a, this.racketVersion) + (a.team === this.ball.hitter ? 0 : (a.build.fine ? Math.floor(this.bite * (1 - (a.build.read ?? 0)) + this.dither) : Math.round(this.bite * (1 - (a.build.read ?? 0))))); }
  /** Decides, once for each shot, whether a part of a tick counts; so reading the game grows smoothly and not in jumps. */
  private get dither(): number { return (Math.imul(this.lastHit + 1, 2654435761) >>> 0) / 4294967296; }

  /** An athlete who would miss the smash too often plays the bandeja. A player who asks for the attack still gets the smash. */
  private nerve(actor: Athlete, ball: Ball, action: AthleteActionKind): AthleteActionKind {
    if (action !== 'smash' || !actor.build.shotSkill || actor.id === 'alex' && this.aimIntent?.y && this.aimIntent.y < 0) return action;
    const reach = clamp(Math.hypot(ball.x - actor.x, ball.z - actor.z) / reachOf(actor), 0, 1);
    const extra = missChance(shotRow('smash'), actor.build, reach, actor.build.perk?.smash) - missChance(shotRow('bandeja'), actor.build, reach, actor.build.perk?.bandeja);
    return extra > smashNerve(actor.build, this.shotStyle(actor)) * (actor.build.wait ?? 1) ? 'bandeja' : 'smash';
  }

  /** The stroke this athlete would play here. A partner with a manner finishes more (attacking) or keeps the ball in play (defensive). */
  private strokeOf(actor: Athlete, ball: Ball): AthleteActionKind {
    const usual = chooseStroke(actor, ball, STYLE_PROFILES[this.shotStyle(actor)].lobDepth, this.rivalsAtNet(actor.team));
    const manner = actor.id === 'mateo' ? actor.build.manner : undefined, deep = Math.abs(actor.z);
    if (manner === 'attacking') {
      if (usual === 'bandeja' && ball.y >= 1.94 && deep < 5.8) return this.nerve(actor, ball, 'smash');
      if (usual === 'lob' && ball.y >= 1.1 && deep < 6) return (ball.x - actor.x) * sideSign(actor.team) < 0 ? 'forehand' : 'backhand';
    }
    if (manner === 'defensive' && usual === 'smash' && (ball.y < 2.12 || deep > 5)) return 'bandeja';
    return this.nerve(actor, ball, usual);
  }
  private shotStyle(actor: Athlete): Style { return actor.id === 'mateo' && actor.build.manner || this.styles[actor.team]; }

  private targetContext(actor: Athlete, ball: Ball, action: AthleteActionKind) {
    const rivals = this.athletes.filter(a => a.team !== actor.team);
    const profile = STYLE_PROFILES[this.shotStyle(actor)];
    const attacking = ball.y > profile.attackHeight || Math.abs(actor.z) < profile.attackDepth;
    const loft = action === 'lob' || ball.offGlass;
    const depth = -sideSign(actor.team);
    const corners = [
      { x: -profile.margin, z: depth * 8.72 }, { x: profile.margin, z: depth * 8.72 },
      { x: -profile.margin + 0.03, z: depth * 3.7 }, { x: profile.margin - 0.03, z: depth * 3.7 },
    ];
    const targets = loft || action === 'bandeja' || !attacking || !profile.shortCorners ? corners.slice(0, 2) : corners;
    const openness = (target: Direction) => Math.min(...rivals.map(rival => distance(rival, target)));
    const open = targets.reduce((best, target) => openness(target) > openness(best) ? target : best);
    return { profile, attacking, loft, depth, corners, openness, open, rivals };
  }

  private directedTarget(actor: Athlete, ball: Ball, action: AthleteActionKind, intent: Aim) {
    const { profile, attacking, loft: initialLoft, depth, open } = this.targetContext(actor, ball, action);
    const stretch = distance(actor, ball) / reachOf(actor);
    const comfort = Math.max(0, Math.min(1, 1 - stretch / 0.95));
    const power = physicalAxis(actor.build,'power');
    let loft = initialLoft;
    let arc = loft ? 1.52 : attacking ? Math.max(0.42, profile.attackArc * (1 - 0.06 * power)) : profile.safeArc;
    if (isPreparation(this.racketVersion)) {
      const depthIntent = clamp((Math.abs(intent.y) - AIM_HYSTERESIS) / (1 - AIM_HYSTERESIS), 0, 1);
      const requested: Gesture = intent.y > 0 ? 'finesse' : 'pressure';
      const x = clamp(intent.x, -1, 1) * 4.1;
      if (requested === 'finesse') return { requested, resolved: requested, target: { x, z: depth * (4.8 + 3.9 * depthIntent) }, loft: true, arc: 1.45 + 0.28 * depthIntent };
      const feasible = !initialLoft && stretch < 0.95 && ball.y > 0.5 && Math.abs(actor.z) < 7.4;
      return { requested, resolved: feasible ? 'pressure' as const : 'placed' as const,
        target: { x, z: depth * (3.4 + 4.8 * depthIntent) }, loft: initialLoft,
        arc: feasible ? Math.max(0.30, (action === 'smash' ? 0.34 : PRESSURE_ARC) - 0.07 * power) + COMFORT_PRESSURE * (1 - comfort) : arc };
    }
    const requested: Gesture = intent.y <= -GESTURE_THRESHOLD ? 'pressure' : intent.y >= GESTURE_THRESHOLD ? 'finesse' : 'placed';
    const lateral = clamp(intent.x, -1, 1) * 4.1;
    let resolved: Gesture = 'placed';
    let target = { x: lateral, z: open.z };
    if (requested === 'pressure') {
      if (!loft && stretch < 0.95 && ball.y > 0.5 && Math.abs(actor.z) < 7.4) {
        resolved = 'pressure';
        arc = Math.max(0.3, PRESSURE_ARC - 0.07 * power) + COMFORT_PRESSURE * (1 - comfort);
        target = { x: lateral, z: depth * pressureDepth(intent.y) };
      }
    } else if (requested === 'finesse') {
      resolved = 'finesse';
      loft = true;
      arc = this.racketVersion ? 1.3 + 0.5 * Math.max(0, (intent.y - GESTURE_THRESHOLD) / (1 - GESTURE_THRESHOLD)) : 1.3;
      target = { x: lateral * 0.8, z: depth * 7.8 };
    }
    return { requested, resolved, target, loft, arc };
  }

  private hit(actor: Athlete, stroke: Stroke): { requested?: Gesture; resolved?: Gesture | 'auto'; contextual?: ContextualContact; target?: Direction; reserve?: number; softAngle?: { fromDepth:number;toDepth:number }; tendency?: HeroTendency; action?: AthleteActionKind; rivalDecision?: D23RivalIntent; powerAttack?: { availablePace: number; timeSaved: number }; masteryWindow?: 'tier' | 'earth'; technique?: TechniqueIdV1 } {
    const { profile, attacking, loft: initialLoft, depth, corners, openness, open, rivals } = this.targetContext(actor, this.ball, stroke.action);
    const offGlass = this.ball.offGlass;
    let loft = initialLoft;
    const hard = KERNEL.contactCost ? 1 : 0;
    const stretch = distance(actor, this.ball) / reachOf(actor);
    const fatigue = actor.staminaV1 === undefined ? 0 : staminaFatigue(actor.staminaV1);
    this.contactEnergy = undefined;
    const power = physicalAxis(actor.build,'power') - .25 * fatigue;
    // Contact comfort: 1 for a ball in the hitting zone, falling to 0 as the athlete stretches. Fast shots need comfort, continuously.
    const comfort = Math.max(0, Math.min(1, 1 - stretch / 0.95));
    let control = physicalAxis(actor.build,'control') - (actor.staminaV2 ? 0 : .28 * fatigue);
    const staminaScatter = 1 + .55 * v2Load(actor);
    let target: Direction = open;
    let arc = loft ? 1.52 : attacking ? Math.max(0.42, profile.attackArc * (1 - 0.06 * power)) : profile.safeArc;
    let requested: Gesture | undefined;
    let resolved: Gesture | 'auto' | undefined;
    // Manual intent. It states what the player wants; the engine resolves what this contact can actually do.
    const intent = actor.id === 'alex' && this.aimIntent && this.tick <= this.aimUntil ? this.aimIntent : null;
    if (intent) {
      ({ requested, resolved, target, loft, arc } = this.directedTarget(actor, this.ball, stroke.action, intent));
      if (this.aimUntil !== Infinity) this.aimIntent = null; // a released, buffered intent is used once
    }
    const context = this.builds.alex?.contextual;
    const action = offGlass ? 'glass_return' : loft ? 'lob' : stroke.action === 'smash' ? 'smash'
      : stroke.action === 'volley_fh' || stroke.action === 'volley_bh' ? 'volley' : stroke.action === 'bandeja' ? 'bandeja' : null;
    const contextual = context && actor.team === 'near' ? contextualContact(context, action, this.initiative, this.usedContextualSignature) : undefined;
    if (contextual) {
      control = axis(Math.max(-2.5, Math.min(12.5, actor.build.control + contextual.controlDelta)));
      if (contextual.signature) this.usedContextualSignature = true;
    }
    const pace = Math.hypot(this.ball.vx, this.ball.vz);
    // Aiming scatter grows with stretched contacts, fast incoming balls and risk; Control narrows it.
    const running = Math.hypot(actor.vx, actor.vz);
    const glassHarder = KERNEL.glassDifficulty && offGlass ? 1.8 : 1;
    const preparation = isPreparation(this.racketVersion) ? clamp(stroke.preparation ?? 0, 0, 1) : 1;
    // Retain baseline fatigue; protect execution only after substantial in-point travel, on hard legal returns.
    // Distinct from Agility speed/reach or Control's unconditional base precision.
    const ordinaryFirst = this.racketVersion === RACKET_SOFT_ANGLE_A1;
    const heroMastery = this.racketVersion === RACKET_D23_HERO_SOFT_ANGLE_V1;
    const masteryV4 = this.racketVersion === RACKET_D23_RPG_V4 || v5Features(this.racketVersion);
    const masteryV3 = this.racketVersion === RACKET_D23_RPG_V3 || masteryV4;
    const combinedRpg = this.racketVersion === RACKET_D23_RPG_V2 || masteryV3;
    const rpgKernel = this.racketVersion === RACKET_D23_RPG_V1 || combinedRpg;
    const rivalProfiles = this.racketVersion === RACKET_D23_RIVAL_PROFILES_V1 || combinedRpg;
    const rivalPlacement = this.racketVersion === RACKET_D23_RIVAL_PLACEMENT_V1 || (this.racketVersion === RACKET_D23_RPG_V1 && this.opponentPolicyV1 !== undefined);
    const progression = (this.racketVersion === RACKET_CONVERGENCE_V1 || ordinaryFirst || heroMastery || rivalPlacement || rpgKernel || rivalProfiles) && actor.id === 'alex' ? actor.build.progression : undefined;
    const travelled = actor.travel ?? 0;
    const reserve = !isStaminaCareer(this.racketVersion) && progression && (stretch >= 0.65 || offGlass)
      ? clamp((travelled - 24) / 32, 0, 1) * clamp(progression.endurance * 0.1, 0, 0.8) : 0;
    const executionLoad = exertion(actor) * (1-reserve);
    // v3: the same reserve that steadies a late stretched return also keeps a learned technique
    // available a little further into the stretch (Earth with Water or Air). No speed or reach.
    const earthWindow = this.racketVersion === RACKET_D23_RPG_V3 && actor.id === 'alex' ? EARTH_WINDOW * reserve : 0;
    const mastery = masteryV3 && actor.id === 'alex' ? progression?.mastery : undefined;
    let masteryWindow: 'tier' | 'earth' | undefined;
    const spread = ((loft ? 0.62 : 0.8) + 1.55 * stretch * stretch + 0.021 * pace + hard * 0.035 * running) * (this.racketVersion ? 1 : profile.risk) * controlSpread(control) * glassHarder * (1 + 0.5 * executionLoad) * staminaScatter * (1 + (loft ? 0.10 : 0.05) * (1 - preparation));
    if (!intent && KERNEL.riskAwareAim) {
      // Auto keeps the aim away from the side glass by half its own expected scatter plus the style's safety margin.
      const xMax = Math.max(1.5, 4.93 - spread / 2 - profile.safety);
      target = { x: clamp(target.x, -xMax, xMax), z: target.z };
    }
    if (!intent && KERNEL.overhead && !loft && stroke.action === 'smash' && stretch < 0.95 && Math.abs(actor.z) < 7.4) {
      const best = corners.reduce((a, b) => openness(b) > openness(a) ? b : a);
      arc = Math.max(0.28, 0.34 - 0.05 * power) + COMFORT_SMASH * (1 - comfort);
      const xMax = Math.max(1.5, 4.93 - spread / 2 - profile.safety);
      target = { x: clamp(best.x, -xMax, xMax), z: best.z };
    } else if (!intent && KERNEL.openSpaceAttack && !loft && stretch < 0.95 && this.ball.y > 0.5 && Math.abs(actor.z) < 7.2) {
      // Open-space attack: if a corner is far from both rivals, hit it flat and fast.
      const deep = [{ x: -profile.margin, z: depth * PRESSURE_DEPTH }, { x: profile.margin, z: depth * PRESSURE_DEPTH }, ...corners.slice(2)];
      const best = deep.reduce((a, b) => openness(b) > openness(a) ? b : a);
      if (openness(best) > profile.openSpace) {
        arc = Math.max(0.3, PRESSURE_ARC - 0.07 * power) + COMFORT_PRESSURE * (1 - comfort);
        const xMax = Math.max(1.5, 4.93 - spread / 2 - profile.safety);
        target = { x: clamp(best.x, -xMax, xMax), z: best.z };
      }
    }
    const depthSpread = (1.2 + (KERNEL.contactCost ? DEPTH_SCATTER * stretch * stretch + 0.06 * running : 0)) * glassHarder * (1 - 0.15 * control) * (1 + 0.5 * executionLoad) * staminaScatter;
    // Families by contact: a bandeja is controlled and slower; a smash is fast but bounded by what a human arm produces (about 34 m/s).
    if (stroke.action === 'bandeja' && !intent) arc = Math.max(arc, 0.8);
    if (isPreparation(this.racketVersion) && !loft) {
      const compact = stroke.action === 'volley_fh' || stroke.action === 'volley_bh' || offGlass || stroke.action === 'bandeja';
      // Longer flight lowers horizontal pace while preserving the chosen landing target.
      // Preparation helps most on comfortable attacking contacts, not stretched saves.
      arc *= 1 + (compact ? 0.10 : 0.48) * (1 - preparation) * (0.35 + 0.65 * comfort);
      if (stroke.explicit && actor.build.charge === 1) arc *= chargePace(preparation, comfort);
    }
    if(actor.build.highAxesV1&&!loft)arc-=highPowerTimeCutV1(actor.build,comfort,preparation);
    let paceCap = stroke.action === 'smash' ? PACE_CAP_SMASH : stroke.action === 'bandeja' ? PACE_CAP_BANDEJA : Infinity;
    if (actor.staminaV2 && Number.isFinite(paceCap)) paceCap *= 1 - .32 * v2Load(actor);
    const probe = { ...this.ball };
    const capability = isCapability(this.racketVersion);
    // A short overhead has room below the exact speed ceiling. A stable, prepared
    // striker can drive it down sooner with added racket speed. Time saving fades
    // into the ordinary trajectory at depth, on a reach, or without preparation.
    const shortAngle = clamp((6 - Math.abs(target.z)) / 2, 0, 1);
    let timeSaved = 0;
    if ((isUnifiedStamina(this.racketVersion) || this.racketVersion === RACKET_POWER_V1 || this.racketVersion === RACKET_CONVERGENCE_V1 || ordinaryFirst || heroMastery || rivalPlacement || rpgKernel || rivalProfiles) && stroke.action === 'smash' && !loft && power > 0 && preparation > 0 && comfort > 0 && shortAngle > 0) {
      const quicker = 0.12 * clamp(power, 0, 1) * preparation * comfort * shortAngle * (1 - .20 * fatigue);
      const ordinary = { ...this.ball };
      const attackingFlight = { ...this.ball };
      if (driveToCapped(ordinary, target.x, target.z, arc, actor.team, paceCap)
        && driveToCapped(attackingFlight, target.x, target.z, arc - quicker, actor.team, paceCap)) {
        const regularReturn = returnOpportunity(ordinary, rivals, this.tick, this.racketVersion);
        const quickReturn = returnOpportunity(attackingFlight, rivals, this.tick, this.racketVersion);
        // A short drive is worthwhile when it takes time away from both receivers.
        // Preserve the ordinary flight if added pace leaves an easier rebound.
        if (Number.isFinite(regularReturn) && quickReturn + 0.08 < regularReturn) timeSaved = quicker;
      }
    }
    let requestedArc = arc - timeSaved;
    if (timeSaved > 0) arc = requestedArc;
    if (capability) driveToCapped(probe, target.x, target.z, arc, actor.team, paceCap);
    else driveTo(probe, target.x, target.z, arc, actor.team);
    let needed = Math.hypot(probe.vx, probe.vy, probe.vz);
    while (!capability && needed > paceCap && arc < 2.4) { arc += 0.04; driveTo(probe, target.x, target.z, arc, actor.team); needed = Math.hypot(probe.vx, probe.vy, probe.vz); }
    // Pace and stretch versus execution: scatter widens with the speed this shot needs, and the net margin can be lost (Power and Control help).
    let paceError = KERNEL.paceError ? Math.max(0, needed - PACE_FREE) : 0;
    let paceFactor = 1 + 0.05 * paceError * (1 - 0.15 * power);
    if (!intent && KERNEL.riskAwareAim)
      target = protectedAutoTarget(target,depth,spread,paceFactor,profile.safety,depthSpread);
    let profileAction: AthleteActionKind | undefined;
    let rivalDecision: D23RivalIntent | undefined;
    // Unchanged reach, action, actual contact and RNG. Compare existing corners only
    // on a confirmed ordinary far contact; normal scatter and error laws still apply.
    // Integrated RPG: the hero's learned specialization reuses the same ordinary-first corner
    // selector as the rival profiles, only at an Auto contact (never Manual intent or commitment).
    const heroTendency = rpgKernel && actor.id === 'alex' && progression?.tendency && !intent && !stroke.explicit && !this.manualCommitment
      ? progression.tendency : undefined;
    let tendency: HeroTendency | undefined;
    if (((rivalPlacement && actor.team === 'far') || heroTendency) && !stroke.explicit && (action === 'volley' || offGlass) && !actor.build.wide) {
      const protect = (aim: Direction) => KERNEL.riskAwareAim
        ? protectedAutoTarget(aim,depth,spread,paceFactor,profile.safety,depthSpread) : aim;
      const ordinaryIntent: D23RivalIntent = target.z === protect(corners[0]!).z ? 'deep_corner'
        : target.z === protect(corners[2]!).z ? 'front_corner' : 'ordinary';
      const contact = {
        actor: actor.id, family: offGlass ? 'glass' as const : 'volley' as const, underPressure: stretch >= 0.95 + earthWindow,
        rivalsAtNet: this.rivalsAtNet(actor.team), ordinaryIntent,
      };
      const rushTier: HeroMasteryTier | undefined = masteryV3 && heroTendency ? (mastery?.rush ?? 1) : undefined;
      const rushExtended = rushTier !== undefined && (offGlass || contact.underPressure);
      const offer = (wanted: D23RivalIntent): readonly D23RivalAlternative<Direction>[] => {
        const cornerPair = wanted === 'deep_corner' ? 0 : wanted === 'front_corner' && (!offGlass || ((rushTier ?? 1) >= 2 && (!masteryV4 || rivals.every(r => Math.abs(r.z) >= NET_ZONE)))) ? 2 : undefined;
        if (cornerPair === undefined) return [];
        const legalAim = (aim: Direction) => {
          const flight = { ...this.ball };
          return driveToCapped(flight, aim.x, aim.z, requestedArc, actor.team, paceCap) && clearFirstBounce(flight);
        };
        const a = corners[cornerPair]!, b = corners[cornerPair + 1]!;
        const shot = protect(openness(b) > openness(a) ? b : a);
        // Do not promote a profile to a rescue from an ordinary illegal flight.
        return [{intent:wanted, shot, legal:legalAim(target) && legalAim(shot)}];
      };
      // The hero applies a learned tendency only where the ordinary court probe finds the
      // opponents' return actually harder (the Soft Angle rule); otherwise the ordinary shot stays.
      const verified = (wanted: D23RivalIntent) => offer(wanted).map(candidate => {
        if (!candidate.legal) return candidate;
        const ordinaryFlight = { ...this.ball }, alternateFlight = { ...this.ball };
        const harder = driveToCapped(ordinaryFlight, target.x, target.z, requestedArc, actor.team, paceCap) &&
          driveToCapped(alternateFlight, candidate.shot.x, candidate.shot.z, requestedArc, actor.team, paceCap) &&
          (rushExtended
            // A tier-extended contact (off the glass, or stretched) asks for a clearly harder return.
            ? masteredPreference(returnOpportunity(ordinaryFlight, rivals, this.tick, this.racketVersion), returnOpportunity(alternateFlight, rivals, this.tick, this.racketVersion))
            : preferSoftAngleA1(returnOpportunity(ordinaryFlight, rivals, this.tick, this.racketVersion), returnOpportunity(alternateFlight, rivals, this.tick, this.racketVersion), false));
        return harder ? candidate : { ...candidate, legal: false };
      });
      const selected = heroTendency ? selectD23HeroTendency(heroTendency, contact, verified, rushTier)
        : selectD23RivalAlternative(this.opponentPolicyV1, contact, offer);
      if (selected) {
        target = selected.shot; if (heroTendency) tendency = heroTendency;
        // Name what an earlier kernel could not have tried: an earned tier, else the Earth window.
        if (rushTier !== undefined) masteryWindow = offGlass || stretch >= 0.95 + earthWindow ? 'tier'
          : stretch >= 0.95 ? 'earth' : undefined;
      }
    } else if (rivalProfiles && actor.team === 'far' && !stroke.explicit) {
      // Full D23 6-profile behavior across all four non-serve rally contact families
      // (glass, volley, ground -> pressure_lob, overhead -> smash / bandeja).
      // Preserves reach, legality checks, RNG draw count, and all_rounder exact identity.
      const family: 'glass' | 'volley' | 'overhead' | 'ground' | undefined = offGlass ? 'glass'
        : action === 'volley' ? 'volley'
        : stroke.action === 'smash' || stroke.action === 'bandeja' ? 'overhead'
        : stroke.action === 'forehand' || stroke.action === 'backhand' || stroke.action === 'lob' ? 'ground'
        : undefined;
      if (family) {
        const protect = (aim: Direction) => KERNEL.riskAwareAim
          ? protectedAutoTarget(aim, depth, spread, paceFactor, profile.safety, depthSpread) : aim;
        const underPressure = family === 'ground' ? (stretch >= 0.65 || pace >= 20)
          : family === 'overhead' ? (stretch >= 0.72 || Math.abs(actor.z) >= 7.2)
          : stretch >= 0.95;
        const ordinaryIntent: D23RivalIntent = family === 'overhead'
          ? (stroke.action === 'smash' ? 'smash' : 'bandeja')
          : family === 'ground'
            ? (loft ? 'pressure_lob' : 'ordinary')
            : target.z === protect(corners[0]!).z ? 'deep_corner'
              : target.z === protect(corners[2]!).z ? 'front_corner' : 'ordinary';
        type ProfileShot = { target: Direction; arc: number; paceCap: number; loft?: boolean; action?: AthleteActionKind };
        const legalFlight = (aim: Direction, shotArc: number, shotCap: number) => {
          const flight = { ...this.ball };
          return driveToCapped(flight, aim.x, aim.z, shotArc, actor.team, shotCap) && clearFirstBounce(flight);
        };
        const selected = selectD23RivalAlternative<ProfileShot>(this.opponentPolicyV1, {
          actor: actor.id, family, underPressure,
          rivalsAtNet: this.rivalsAtNet(actor.team), ordinaryIntent,
        }, (wanted): readonly D23RivalAlternative<ProfileShot>[] => {
          const ordinaryLegal = legalFlight(target, requestedArc, paceCap);
          if (!ordinaryLegal) return [];
          if (wanted === 'deep_corner' || (wanted === 'front_corner' && !offGlass)) {
            const cornerPair = wanted === 'deep_corner' ? 0 : 2;
            const a = corners[cornerPair]!, b = corners[cornerPair + 1]!;
            const shotTarget = protect(openness(b) > openness(a) ? b : a);
            return [{ intent: wanted, shot: { target: shotTarget, arc: requestedArc, paceCap }, legal: legalFlight(shotTarget, requestedArc, paceCap) }];
          }
          if (wanted === 'pressure_lob' && family === 'ground') {
            const a = corners[0]!, b = corners[1]!;
            const shotTarget = protect(openness(b) > openness(a) ? b : a);
            const lobArc = 1.52;
            return [{ intent: wanted, shot: { target: shotTarget, arc: lobArc, paceCap: Infinity, loft: true, action: 'lob' }, legal: legalFlight(shotTarget, lobArc, Infinity) }];
          }
          if (wanted === 'smash' && family === 'overhead') {
            const best = corners.reduce((a, b) => openness(b) > openness(a) ? b : a);
            const shotTarget = protect(best);
            const smashArc = Math.max(0.28, 0.34 - 0.05 * power) + COMFORT_SMASH * (1 - comfort);
            return [{ intent: wanted, shot: { target: shotTarget, arc: smashArc, paceCap: PACE_CAP_SMASH, action: 'smash' }, legal: legalFlight(shotTarget, smashArc, PACE_CAP_SMASH) }];
          }
          if (wanted === 'bandeja' && family === 'overhead') {
            const a = corners[0]!, b = corners[1]!;
            const shotTarget = protect(openness(b) > openness(a) ? b : a);
            const bandejaArc = Math.max(requestedArc, 0.85);
            return [{ intent: wanted, shot: { target: shotTarget, arc: bandejaArc, paceCap: PACE_CAP_BANDEJA, action: 'bandeja' }, legal: legalFlight(shotTarget, bandejaArc, PACE_CAP_BANDEJA) }];
          }
          return [];
        });
        if (selected) {
          target = selected.shot.target;
          requestedArc = selected.shot.arc;
          arc = selected.shot.arc;
          paceCap = selected.shot.paceCap;
          if (selected.shot.loft) loft = true;
          if (selected.shot.action) profileAction = selected.shot.action;
          if (combinedRpg) rivalDecision = selected.intent;
        }
      }
    }
    // Flat Drive pilot only: the original ordinary-first alternative, no new RNG draws.
    // Auto may pick a legal open corner, but never replaces a committed Manual choice.
    const flat = this.racketVersion === RACKET_D23_STAMINA_FLAT_DRIVE && actor.id === 'alex'
      ? progression?.flatDrive : undefined;
    let technique: TechniqueIdV1 | undefined;
    if (flat && !intent && !stroke.explicit && !this.manualCommitment && !tendency && !offGlass && !loft &&
        (stroke.action === 'forehand' || stroke.action === 'backhand') && Math.abs(actor.z) >= 4 &&
        stretch < [0.6, 0.72, 0.84][flat - 1]! && this.ball.y > 0.4) {
      const options = [{ x: -profile.margin, z: depth * PRESSURE_DEPTH },
        { x: profile.margin, z: depth * PRESSURE_DEPTH }, ...corners.slice(2)];
      const best = options.reduce((a, b) => openness(b) > openness(a) ? b : a);
      if (openness(best) > profile.openSpace * [0.8, 0.65, 0.5][flat - 1]! &&
          (best.x !== target.x || best.z !== target.z)) {
        const chosen = KERNEL.riskAwareAim ? protectedAutoTarget(best, depth, spread, paceFactor, profile.safety, depthSpread) : best;
        const chosenArc = Math.max(0.3, PRESSURE_ARC - 0.07 * power) + COMFORT_PRESSURE * (1 - comfort);
        const ordinaryFlight = { ...this.ball }, alternateFlight = { ...this.ball };
        if (driveToCapped(ordinaryFlight, target.x, target.z, requestedArc, actor.team, paceCap) &&
            clearFirstBounce(ordinaryFlight) &&
            driveToCapped(alternateFlight, chosen.x, chosen.z, chosenArc, actor.team, paceCap) &&
            clearFirstBounce(alternateFlight)) {
          const ordinarySlack = returnOpportunity(ordinaryFlight, rivals, this.tick, this.racketVersion);
          const alternateSlack = returnOpportunity(alternateFlight, rivals, this.tick, this.racketVersion);
          if (Number.isFinite(ordinarySlack) && Number.isFinite(alternateSlack) &&
              preferSoftAngleA1(ordinarySlack, alternateSlack, false)) {
            target = chosen; requestedArc = chosenArc; arc = chosenArc;
            technique = 'flat_drive';
          }
        }
      }
    }
    // New version only. The Flat Drive v1 branch above stays frozen; the same
    // vetted candidate now competes with other eligible offers through one selector.
    const techniques = isTechniqueCareer(this.racketVersion) && actor.id === 'alex'
      ? this.contextualTestTechniques ?? actor.build.techniqueLoadoutV1?.active : undefined;
    // The same learned Glass Counter window/flight for Auto and explicit Manual.
    // Manual chooses its own target and may accept risk; no Auto target or
    // ordinary-first ranking may replace that committed choice.
    const counterTier = techniques?.find(entry => entry.id === 'glass_counter')?.tier;
    const counterArc = counterTier && offGlass && (this.rivalsAtNet(actor.team) || counterTier >= 3) && (stretch < 0.9 || counterTier >= 2)
      ? [1.05, 0.95, 0.85][counterTier - 1] : undefined;
    if ((this.racketVersion === RACKET_MANUAL_GLASS_CAREER_V1 || isManualCatalogue(this.racketVersion)) && stroke.explicit && intent &&
        requested === 'pressure' && counterArc !== undefined) {
      const flight = { ...this.ball };
      // A physically legal nominal flight is required at the exact chosen
      // aim. The usual sampled dispersion, contact and error laws still apply.
      if (driveToCapped(flight, target.x, target.z, counterArc, actor.team, paceCap) && clearFirstBounce(flight)) {
        arc = requestedArc = counterArc;
        resolved = 'pressure';
        technique = 'glass_counter';
      }
    }
    // Reuse the earned catalogue windows and trajectories on the commanded
    // axis. Net Rush and Soft Angle are *placement* alternatives; substituting
    // either would silently move a Manual player's aim (or turn a lob into a
    // drop), so their historical Auto behavior is intentionally unchanged.
    const tierOf = (id: TechniqueIdV1) => techniques?.find(entry=>entry.id===id)?.tier;
    const flatTier = tierOf('flat_drive');
    const finishTier = tierOf('overhead_finish');
    // Depth law 1: a learned technique is looked for on more balls, so that it is seen in a set. The court read still has to
    // prefer it, and the shot table still asks for the skill.
    const wide = actor.build.wide === 1;
    const flatWindow = flatTier && !offGlass && (wide && !stroke.explicit || !loft) &&
      (stroke.action === 'forehand' || stroke.action === 'backhand' || wide && stroke.action === 'lob') && Math.abs(actor.z) >= (wide ? 3 : 4) &&
      stretch < [0.6, 0.72, 0.84][flatTier - 1]! && this.ball.y > 0.4;
    const flatOpening = (aim:Direction) => !!flatTier && openness(aim) > profile.openSpace * [0.8, 0.65, 0.5][flatTier - 1]!;
    const flatArc = () => Math.max(0.3, PRESSURE_ARC - 0.07 * power) + COMFORT_PRESSURE * (1 - comfort);
    const finishWindow = finishTier && !offGlass && !loft && stroke.action === 'bandeja' &&
      stretch < [0.5, 0.65, 0.8][finishTier - 1]! && comfort >= [0.7, 0.55, 0.4][finishTier - 1]! &&
      Math.abs(actor.z) < [5.5, 6.3, 7.2][finishTier - 1]!;
    const finishArc = () => Math.max(0.28, 0.34 - 0.05 * power) + COMFORT_SMASH * (1 - comfort);
    if (isManualCatalogue(this.racketVersion) && stroke.explicit && intent && requested === 'pressure') {
      // If the ordinary ground stroke already executes pressure, no technique
      // label or artificial boost. Retain the ordinary preparation penalty.
      const attempt = flatWindow && resolved === 'placed' && flatOpening(target)
        ? {id:'flat_drive' as const, arc:flatArc() * (1 + 0.48 * (1-preparation) * (0.35+0.65*comfort)), cap:paceCap}
        : finishWindow ? {id:'overhead_finish' as const, arc:finishArc() * (1 + 0.1 * (1-preparation) * (0.35+0.65*comfort)), cap:PACE_CAP_SMASH} : undefined;
      if (attempt) {
        const flight = {...this.ball};
        if (driveToCapped(flight,target.x,target.z,attempt.arc,actor.team,attempt.cap) && clearFirstBounce(flight) &&
            Math.hypot(flight.vx,flight.vy,flight.vz) > needed) {
          arc=requestedArc=attempt.arc; paceCap=attempt.cap;
          resolved='pressure'; technique=attempt.id;
          if (attempt.id==='overhead_finish') profileAction='smash';
        }
      }
    }
    if (techniques && !intent && !stroke.explicit && !this.manualCommitment && !tendency) {
      type TechShot = { id: TechniqueIdV1; target: Direction; arc: number; paceCap: number; action?: AthleteActionKind };
      const protect = (aim: Direction) => KERNEL.riskAwareAim ? protectedAutoTarget(aim, depth, spread, paceFactor, profile.safety, depthSpread) : aim;
      const flightOf = (aim: Direction, shotArc: number, cap: number) => {
        const flight = { ...this.ball };
        return driveToCapped(flight, aim.x, aim.z, shotArc, actor.team, cap) && clearFirstBounce(flight) ? flight : undefined;
      };
      const offers: TechShot[] = [];
      const rush = wide ? tierOf('net_rush') : undefined, angle = wide ? tierOf('soft_angle') : undefined, ground = stroke.action === 'forehand' || stroke.action === 'backhand' || stroke.action === 'lob';
      // Air: a deep ball behind a pair that is not at the net, and the team follows it in.
      if (rush && !this.rivalsAtNet(actor.team) && stroke.action !== 'smash' && stretch < [0.55, 0.7, 0.85][rush - 1]! + (actor.build.skillTest?.rushWindow ?? 0) && this.ball.y > 0.5) {
        const deep = openness(corners[1]!) > openness(corners[0]!) ? corners[1]! : corners[0]!;
        offers.push({ id: 'net_rush', target: protect(deep), arc: Math.min(requestedArc, 0.62), paceCap });
      }
      // Water: a short, low ball to the side, away from both rivals. Never instead of a lob: that would hand over the net.
      if (angle && !loft && (ground || action === 'volley' || stroke.action === 'bandeja') && Math.abs(actor.z) <= [5, 6, 7][angle - 1]! && stretch < [0.55, 0.7, 0.85][angle - 1]! && this.ball.y > 0.5) {
        const short = [-1, 1].map(side => ({ x: side * 3.6, z: depth * 3.1 })), best = openness(short[1]!) > openness(short[0]!) ? short[1]! : short[0]!;
        offers.push({ id: 'soft_angle', target: protect(best), arc: 0.55, paceCap });
      }
      if (flatWindow) {
        // Fire: the existing open-space attack (flat and fast to a corner far from both rivals), seen
        // earlier: the ordinary threshold scaled down by the tier. Power keeps lowering the arc, as in the ordinary law.
        const deep = [{ x: -profile.margin, z: depth * PRESSURE_DEPTH }, { x: profile.margin, z: depth * PRESSURE_DEPTH }, ...corners.slice(2)];
        const best = deep.reduce((a, b) => openness(b) > openness(a) ? b : a);
        if (wide || flatOpening(best) && (best.x !== target.x || best.z !== target.z))
          offers.push({ id: 'flat_drive', target: protect(best), arc: flatArc(), paceCap });
      }
      // Fire × Air: only on a clean, set-up overhead; the court read alone ignores the smash's own error risk.
      if (finishWindow) {
        const best = corners.reduce((a, b) => openness(b) > openness(a) ? b : a);
        offers.push({ id: 'overhead_finish', target: protect(best), arc: finishArc(), paceCap: PACE_CAP_SMASH, action: 'smash' });
      }
      if (counterArc !== undefined)
        // Air × Earth: a driven counter off the glass (the ordinary glass return is a high loft) to the same target.
        offers.push({ id: 'glass_counter', target, arc: counterArc, paceCap });
      const ordinaryFlight = offers.length ? flightOf(target, requestedArc, paceCap) : undefined;
      // returnOpportunity advances the ball it is given: probe copies, keep the flights intact.
      const ordinarySlack = ordinaryFlight ? returnOpportunity({ ...ordinaryFlight }, rivals, this.tick, this.racketVersion) : undefined;
      let chosen: { shot: TechShot; gain: number } | undefined;
      if (ordinarySlack !== undefined && Number.isFinite(ordinarySlack)) for (const shot of offers) {
        if (shot.target.x === target.x && shot.target.z === target.z && shot.arc === requestedArc && shot.paceCap === paceCap) continue;
        const flight = flightOf(shot.target, shot.arc, shot.paceCap);
        if (!flight) continue;
        const slack = returnOpportunity({ ...flight }, rivals, this.tick, this.racketVersion);
        if (!Number.isFinite(slack)) continue;
        const ok = wide ? ordinarySlack - slack > (shot.id === 'soft_angle' ? ANGLE_GAIN : 0) : preferSoftAngleA1(ordinarySlack, slack, false);
        const gain = ordinarySlack - slack;
        if (ok && (!chosen || gain > chosen.gain || (gain === chosen.gain && shot.id < chosen.shot.id))) chosen = { shot, gain };
      }
      if (chosen) {
        technique = chosen.shot.id; if (wide && loft) loft = false;
        target = chosen.shot.target; requestedArc = chosen.shot.arc; arc = chosen.shot.arc; paceCap = chosen.shot.paceCap;
        if (chosen.shot.action) profileAction = chosen.shot.action;
      }
    }
    // Technique catalogue v2 only (a v1 loadout can never hold these ids). Both are safe answers to a hard ball and land closer
    // to the aim. Auto trades a stretched groundstroke for the lob; the bandeja, and any shot a Manual player aimed, keeps its target.
    let steady = 1;
    const resetTier = tierOf('reset_lob'), patientTier = tierOf('patient_bandeja');
    if (!technique && (resetTier || patientTier)) {
      const own = !intent && !stroke.explicit && !this.manualCommitment;
      const overhead = stroke.action === 'bandeja' || stroke.action === 'smash';
      const reset = resetTier && !overhead && action !== 'volley' && Math.abs(actor.z) >= 5 && this.rivalsAtNet(actor.team) &&
        stretch >= [0.8, 0.65, 0.5][resetTier - 1]! && (own || loft);
      if (reset) {
        const tighter = STEADY[resetTier - 1]!, best = openness(corners[1]!) > openness(corners[0]!) ? corners[1]! : corners[0]!;
        const aim = own ? (KERNEL.riskAwareAim ? protectedAutoTarget(best, depth, spread * tighter, 1, profile.safety, depthSpread * tighter) : best) : target;
        const flight = { ...this.ball };
        if (driveToCapped(flight, aim.x, aim.z, 1.52, actor.team, Infinity) && clearFirstBounce(flight)) {
          target = aim; arc = requestedArc = 1.52; paceCap = Infinity; steady = tighter; loft = true;
          technique = 'reset_lob'; profileAction = 'lob';
        }
      } else if (patientTier && stroke.action === 'bandeja' && !profileAction && !offGlass && !loft && resolved !== 'pressure' &&
          stretch >= [0.7, 0.55, 0.4][patientTier - 1]!) {
        steady = STEADY[patientTier - 1]!; technique = 'patient_bandeja';
      }
    }
    const fromDepth = Math.abs(target.z);
    const angleTier = masteryV3 ? (mastery?.angle ?? 1) : 1;
    // Tier 2 (Water rank 3): also from a deep ordinary target, landing no deeper than 4 m.
    // Tier 3 (Water rank 5): faster balls, wider stretch and a step further from the net.
    // Every tier still needs the ordinary-first probe to prefer the angle.
    const angleWindow = (tier: number, earth: number) => action === 'volley' && Math.abs(actor.z) <= (tier >= 3 ? 4.6 : 3.6) &&
      stretch < (tier >= 3 ? 0.92 : 0.86) + earth && preparation >= 0.25 && pace >= 12 && pace < (tier >= 3 ? 27 : 24) &&
      fromDepth > 2.5 && fromDepth <= (tier >= 2 ? 7.2 : 4.65) && Math.abs(target.x) >= (tier >= 3 ? 1.0 : 1.25);
    const angleOpen = Boolean(progression?.angle) && !(wide && !intent && !stroke.explicit) && angleWindow(angleTier, earthWindow);
    const angleCandidate = angleOpen
      ? { fromDepth, toDepth: Math.max(2.5, Math.min(fromDepth - 0.65, 4.0)) } : undefined;
    let softAngle = angleCandidate;
    if (angleCandidate && ordinaryFirst) {
      // Preserve even a racket-only explicit shot (tap can have no aim) and
      // movement ownership. A consumed buffered intent is still in `intent`.
      const committed = Boolean(intent || stroke.explicit || this.manualCommitment);
      softAngle = undefined;
      if (!committed) {
        const ordinaryFlight = { ...this.ball };
        const alternateFlight = { ...this.ball };
        if (driveToCapped(ordinaryFlight, target.x, target.z, requestedArc, actor.team, paceCap)
          && driveToCapped(alternateFlight, target.x, depth * angleCandidate.toDepth, requestedArc + 0.075, actor.team, paceCap)
          && clearFirstBounce(ordinaryFlight) && clearFirstBounce(alternateFlight)
          && preferSoftAngleA1(returnOpportunity(ordinaryFlight, rivals, this.tick, this.racketVersion),
            returnOpportunity(alternateFlight, rivals, this.tick, this.racketVersion), committed)) softAngle = angleCandidate;
      }
    }
    if (angleCandidate && (heroMastery || rpgKernel)) {
      const candidate = { x: target.x, z: depth * angleCandidate.toDepth, arc: requestedArc + 0.075 };
      const choice = selectD23AthleteMastery({
        contact: 'volley', manual: Boolean(intent || stroke.explicit || this.manualCommitment),
        enabled: true, incoming: this.ball, paceCap, ordinary: { ...target, arc: requestedArc },
        option: { option: 'soft-angle', aim: candidate },
        returnSlack: flight => returnOpportunity({ ...flight.ball }, rivals, this.tick, this.racketVersion),
      });
      softAngle = choice ? angleCandidate : undefined;
      if (softAngle && masteryV3) masteryWindow = angleWindow(1, 0) ? undefined : angleWindow(angleTier, 0) ? 'tier' : 'earth';
    }
    if(softAngle){
      target={...target,z:depth*softAngle.toDepth};
      requestedArc+=0.075;
    }
    let uncushionedArc: number | undefined;
    // V6: cushion a deliberately short, wide cross-court volley. The player
    // already chose its landing; never shorten a deep command or turn lob into
    // drop. Use the historical Angle touch, not a new stat, scatter or RNG law.
    if (this.racketVersion === RACKET_SPORTING_CHOICE_CAREER_V1 && stroke.explicit && intent &&
        requested === 'pressure' && resolved === 'pressure' && tierOf('soft_angle') && angleOpen &&
        !loft && !offGlass && fromDepth <= 4 && Math.abs(target.x) >= COURT_WORLD.HALF_W / 2 &&
        this.ball.x * target.x < 0 &&
        rivals.every(r => Math.abs(r.z) > fromDepth)) {
      const ordinary = { ...this.ball }, touch = { ...this.ball };
      if (driveToCapped(ordinary, target.x, target.z, requestedArc, actor.team, paceCap) &&
          driveToCapped(touch, target.x, target.z, requestedArc + 0.075, actor.team, paceCap) &&
          clearFirstBounce(ordinary) && clearFirstBounce(touch) &&
          harderNominalReturn(returnOpportunity(ordinary, rivals, this.tick, this.racketVersion),
            returnOpportunity(touch, rivals, this.tick, this.racketVersion))) {
        uncushionedArc = requestedArc;
        requestedArc += 0.075;
        arc = requestedArc;
        technique = 'soft_angle';
      }
    }
    const skill = actor.build.skillTest?.contact({ action: profileAction ?? stroke.action, technique, ballY: this.ball.y, stretch, preparation,
      offGlass, loft, crosscourt: this.ball.x * target.x < 0 && Math.abs(target.x) >= 2.5, actorSpeed: running, stamina: actor.staminaV1 ?? 1 });
    const unmodifiedArc = requestedArc;
    if (skill && skill.arc !== 1) { arc *= skill.arc; requestedArc *= skill.arc; }
    if (this.racketVersion) {
      // After the decision policy (including Auto safety), execution depends only on the
      // final target, arc, contact and actor. No input-authority or tactical accuracy bonus.
      if (capability) driveToCapped(probe, target.x, target.z, requestedArc, actor.team, paceCap);
      else driveTo(probe, target.x, target.z, arc, actor.team);
      needed = Math.hypot(probe.vx, probe.vy, probe.vz);
      while (!capability && needed > paceCap && arc < 2.4) { arc += 0.04; driveTo(probe, target.x, target.z, arc, actor.team); needed = Math.hypot(probe.vx, probe.vy, probe.vz); }
      paceError = KERNEL.paceError ? Math.max(0, needed - PACE_FREE) : 0;
      paceFactor = 1 + 0.05 * paceError * (1 - 0.15 * power);
    }
    const sloppy = KERNEL.paceError ? this.random() * (0.3 * stretch * stretch + 0.014 * paceError * (1 - 0.15 * power)) * (1 - 0.2 * control) : 0;
    // The newly earned same-tier models trade specific sporting strengths. Only the
    // opt-in v5 Alex execution may use them; neither changes selected stroke, intended
    // target, RNG order, legal conditions, or any old racket/record.
    const model = v5Features(this.racketVersion) && actor.id === 'alex'
      ? actor.build.racketProfileV2 : undefined;
    const shotRule = actor.build.shotSkill ? shotRow(profileAction ?? stroke.action, technique) : undefined;
    const missing = shotRule ? missChance(shotRule, actor.build, stretch, (actor.build.perk?.[technique ?? profileAction ?? stroke.action] ?? 0) + (skill?.skill ?? 0)) : 0;
    const room = actor.build.place && intent && stroke.explicit && !loft ? passingRoom(this.ball, target, rivals) : undefined;
    const landingSpread = (model === 'control' && offGlass ? 0.8 : 1) * steady * (skill?.spread ?? 1);
    // Optional lab only: ambitious lateral angles have less room for execution
    // error. Control dampens the additional lateral scatter, never choosing a shot.
    const angleDispersion = this.racketVersion === RACKET_A633_LAB_V2 || isA633Career(this.racketVersion)
      ? rehearsalAngleDispersion(this.ball, target, actor.build.control)
      : this.racketVersion === RACKET_A633_LAB_V1
      ? 1 + 0.20 * clamp((Math.abs(target.x) - 3.2) / 0.9, 0, 1) *
        (1 - 0.6 * clamp((actor.build.control - 1) / 9, 0, 1))
      : 1;
    if (actor.id === 'alex' && (this.foreseeing || isA633Career(this.racketVersion) ||
        ((this.racketVersion === RACKET_COORDINATION_V1 || this.racketVersion === RACKET_CONVERGENCE_V1 ||
          isA633Lab(this.racketVersion)) && !this.serve && !this.clubRivalReply &&
          (this.scenario === 'glass' || this.scenario === 'prep_attack')))) {
      // Optional readout after a committed explicit contact, never a prediction.
      // ±0.5 bounds the centred draws below; do not sample or change them.
      if (intent && stroke.explicit) {
        const lateralHalfSpan = 0.5 * spread * paceFactor * landingSpread * angleDispersion;
        const depthHalfSpan = 0.5 * depthSpread * paceFactor * landingSpread;
        this.aimedRehearsalRisk = { tick: this.tick, aim: { ...target }, lateralHalfSpan, depthHalfSpan,
          overlapsSideWall: Math.abs(target.x) + lateralHalfSpan >= COURT_WORLD.HALF_W - COURT_WORLD.BALL_RADIUS,
          overlapsRearWall: Math.abs(target.z) + depthHalfSpan >= COURT_WORLD.HALF_L - COURT_WORLD.BALL_RADIUS, ...(shotRule ? { miss: missing } : {}), ...(room === undefined ? {} : { room }) };
      } else this.aimedRehearsalRisk = undefined;
    }
    const targetX = target.x + (this.random() - 0.5) * spread * paceFactor * landingSpread * angleDispersion;
    const targetZ = target.z + depth * (this.random() - 0.5) * depthSpread * paceFactor * landingSpread;
    // One seeded draw per shot, only under the mark: the shot goes into the net or straight to the back glass.
    const draw = shotRule ? this.random() : 1;
    if (shotRule && actor.id === 'alex') this.ownLuck = { tick: this.tick, x: this.ball.x, y: this.ball.y, z: this.ball.z, draw, missed: draw < missing, action: profileAction ?? stroke.action, ...(technique ? { technique } : {}), stretch, build: actor.build };
    const miss = shotRule && draw < missing ? this.random() < 0.5 ? 'net' as const : 'long' as const : undefined;
    const powerOverhead = model === 'power' && !loft && !offGlass && stroke.action === 'smash' &&
      preparation >= 0.8 && stretch <= 0.75;
    if (powerOverhead) requestedArc *= 0.95;
    // Re-resolve against the actual scattered landing, not just the nominal aim.
    // Scatter still applies and can produce a sporting fault.
    // A low contact can be clearance-limited after the actual dispersion draw.
    // In that case do not advertise a soft volley if its launch is unaltered.
    let ordinaryHorizontalPace: number | undefined;
    if (uncushionedArc !== undefined) {
      const uncushioned = { ...this.ball };
      driveToCapped(uncushioned, targetX, targetZ, uncushionedArc, actor.team, paceCap, NET_MARGIN - sloppy);
      ordinaryHorizontalPace = Math.hypot(uncushioned.vx, uncushioned.vz);
    }
    if (miss) { technique = undefined; missedShot(this.ball, targetX, depth, actor.team, miss); }
    else if (capability) driveToCapped(this.ball, targetX, targetZ, requestedArc, actor.team, paceCap, NET_MARGIN - sloppy);
    else driveTo(this.ball, targetX, targetZ, arc, actor.team, NET_MARGIN - sloppy);
    if (ordinaryHorizontalPace !== undefined && Math.hypot(this.ball.vx, this.ball.vz) >= ordinaryHorizontalPace - 1e-8) technique = undefined;
    if (skill) {
      let speed: number | undefined;
      if (skill.holdEnergy && !miss) {
        const unmodified = { ...this.ball };
        if (driveToCapped(unmodified, targetX, targetZ, unmodifiedArc, actor.team, paceCap, NET_MARGIN - sloppy)) speed = Math.hypot(unmodified.vx, unmodified.vz);
      }
      this.contactEnergy = { scale: skill.energy, ...(speed === undefined ? {} : { speed }) };
    }
    // A deep lob or a fast attacking shot takes the initiative; the other side then has to retreat and the shot's owner may advance.
    if (loft && Math.abs(targetZ) >= 7.0) this.initiative = actor.team;
    else if (needed >= INITIATIVE_PACE) this.initiative = actor.team;
    if (isPreparation(this.racketVersion) && !loft) stroke.end += Math.round(5 * preparation * comfort);
    if (KERNEL.contactCost) stroke.end += Math.round(8 * stretch * stretch * Math.max(0,1 - 0.3 * physicalAxis(actor.build,'agility')));
    if (skill?.recoveryCut) stroke.end = Math.max(this.tick + 1, stroke.end - skill.recoveryCut);
    this.lastHit = this.tick; this.bite = (shotRule && !miss ? shotRule.bite + (skill?.bite ?? 0) : 0) + (room !== undefined && !miss ? placeBite(room) : 0);
    this.misread = { x: this.perceive() * 2 * PERCEPTION_ERROR * this.ball.vx + this.perceive() * 2.4, z: this.perceive() * 2 * PERCEPTION_ERROR * this.ball.vz };
    this.plan = undefined;
    this.coverage = undefined;
    return { ...(intent ? { requested, resolved } : {}), ...(contextual ? { contextual } : {}), ...(this.racketVersion ? { target } : {}), ...(reserve ? { reserve } : {}), ...(softAngle ? { softAngle } : {}), ...(tendency ? { tendency } : {}), ...(timeSaved > 0 ? { powerAttack: { availablePace: needed, timeSaved } } : {}), ...(profileAction ? { action: profileAction } : {}), ...(rivalDecision ? { rivalDecision } : {}), ...(masteryWindow ? { masteryWindow } : {}), ...(technique ? { technique } : {}) };
  }

  /** The draw behind Alex's last stroke. Read by growthShot.ts to tell what an earlier Alex would have made of the same ball; never serialized. */
  get lastOwnLuck(): OwnLuck | undefined { return this.ownLuck; }

  /** Last explicitly aimed Alex contact in the approved lab or local A633 career, never serialized. */
  lastRehearsalAimRisk(): RehearsalAimRisk | undefined {
    const found = this.aimedRehearsalRisk;
    return found && { ...found, aim: { ...found.aim } };
  }

  /** What the hero's next contact would be if the thumb kept this aim and this run: the real rule played ahead on a copy.
   * The copy has its own draws, and only the bounds of the scatter leave it, never where the ball will land. */
  foreseeAim(ticks = 110): RehearsalAimRisk | undefined {
    if (this.result || !this.racketHeld || this.heldConsumed || this.ball.hitter !== 'far') return undefined;
    const { events, inputs, builds, ownLuck, ...state } = this;
    void inputs;
    // A learned Skill Web gives the hero's build its court hooks, which are functions and cannot be copied. They are set aside
    // for the copy alone, on the same athlete object so that everything that points at it still does, and put back on both.
    // The note of the last own shot holds that build too; the preview only replaces it, so the copy can share it.
    const hero = this.athletes[0] as { build: Build }, own = hero.build;
    let copy: typeof state;
    try {
      if (own.skillTest) hero.build = { ...own, skillTest: undefined };
      copy = structuredClone(state);
    } finally { hero.build = own; }
    if (own.skillTest) (copy.athletes[0] as { build: Build }).build = own;
    const ahead: PracticePoint = Object.assign(Object.create(PracticePoint.prototype) as PracticePoint, copy, { events: [...events], inputs: [], builds, ownLuck, foreseeing: true });
    const from = this.tick;
    for (let i = 0; i < ticks && !ahead.result && ahead.ball.hitter === 'far'; i++) ahead.step(this.lastMove, this.lastAim, { held: true, ...(this.racketKept ? { kept: true as const } : {}) });
    const risk = ahead.lastRehearsalAimRisk();
    return risk && risk.tick > from ? risk : undefined;
  }

  /** Read-only feedback for the held-family adapter. An explicit windup locks its
   * own request even if the player lifts and presses again before contact. */
  get aimCommand() {
    const stroke = this.athletes[0]?.stroke;
    if (this.result) return null;
    if (stroke?.explicit && this.tick < stroke.impact) return { phase: 'committed', aim: this.aimIntent } as const;
    if (!this.racketHeld) return null;
    if (this.heldConsumed) return { phase: 'release', aim: null } as const;
    return { phase: 'holding', aim: this.lastAim } as const;
  }

  /** Where the current (held or buffered) aim intends to send the next shot, for the on-court target preview. */
  aimPreview(lockWindup = false): { x: number; z: number; gesture: Gesture } | null {
    if (isManualService(this.racketVersion) && this.serveState && this.serveState.phase !== 'flight') {
      if (this.serve?.server !== 'alex' || !this.racketHeld || this.heldConsumed || !this.lastAim || !Math.hypot(this.lastAim.x,this.lastAim.y)) return null;
      const {x,z,gesture}=manualServiceTarget(this.serve,this.lastAim,physicalAxis(this.athletes[0]!.build,'power'));
      return {x,z,gesture};
    }
    if (this.racketVersion) {
      const stroke = this.athletes[0]!.stroke;
      if (stroke?.explicit && stroke.madeContact) {
        const event = this.events.find(e => e.kind === 'stroke' && e.actor === 'alex' && e.tick === stroke.impact);
        if (event?.kind === 'stroke' && event.target && event.resolved && event.resolved !== 'auto')
          return { ...event.target, gesture: event.resolved };
      }
    }
    const intent = lockWindup ? this.aimCommand?.aim
      : this.racketVersion && this.racketHeld && !this.heldConsumed ? this.lastAim : this.aimIntent;
    if (!intent || (!(this.racketVersion && this.racketHeld) && this.tick > this.aimUntil)) return null;
    if (this.racketVersion) {
      const actor = this.athletes[0]!;
      const ball = { ...this.ball };
      const ticks = actor.stroke?.explicit ? Math.max(0, actor.stroke.impact - this.tick) : WINDUP;
      if (ticks) advanceBall(ball, STEP * ticks);
      const action = isPreparation(this.racketVersion) ? this.intentStroke(actor, ball, intent) : actor.stroke?.explicit ? actor.stroke.action : chooseStroke(actor, ball, STYLE_PROFILES[this.styles.near].lobDepth, this.rivalsAtNet('near'));
      const plan = this.directedTarget(actor, ball, action, intent);
      // Before commitment an often distant ball cannot predict contact quality.
      // Draw the request, not a premature downgrade. Contact remains authoritative.
      return { ...plan.target, gesture: lockWindup && !actor.stroke?.explicit ? plan.requested : plan.resolved };
    }
    const gesture: Gesture = intent.y <= -GESTURE_THRESHOLD ? 'pressure' : intent.y >= GESTURE_THRESHOLD ? 'finesse' : 'placed';
    const depth = -sideSign(this.athletes[0].team);
    return { x: clamp(intent.x, -1, 1) * 4.1, z: depth * (gesture === 'pressure' ? pressureDepth(intent.y) : gesture === 'finesse' ? 7.8 : 6.2), gesture };
  }

  replayData() {
    assertNoSkillTestReplay(this.builds);
    if (this.clubRivalReply) throw new Error('Exhibition opponent choices have no standard replay');
    return { version: RULES_VERSION, scenario: this.scenario, seed: this.seed, styles: this.styles, builds: this.builds, receiver: this.receiver, ...(this.serve ? { serve: this.serve } : {}), ...(this.racketVersion ? { racketVersion: this.racketVersion } : {}),
      ...(this.opponentPolicyV1 ? {opponentPolicyV1:this.opponentPolicyV1} : {}), ...(this.unifiedStaminaV1 ? {unifiedStaminaV1:this.unifiedStaminaV1} : {}), ticks: this.tick,
      inputs: this.inputs, events: this.events };
  }
}

export function replayPoint(record: Pick<ReturnType<PracticePoint['replayData']>, 'version' | 'scenario' | 'seed' | 'ticks' | 'inputs'> & { styles?: Styles; builds?: Builds; receiver?: Team; serve?: ServeSpec; racketVersion?: RacketVersion; opponentPolicyV1?: OpponentPolicyV1; unifiedStaminaV1?: StaminaV1; inspectTick?: (point: Readonly<PracticePoint>) => void }) {
  if (record.version !== RULES_VERSION || (record.racketVersion !== undefined && record.racketVersion !== RACKET_V1 && record.racketVersion !== RACKET_HELD_V1 && !isPreparation(record.racketVersion))) throw new Error('Unsupported practice replay version');
  assertNoSkillTestReplay(record.builds);
  const point = new PracticePoint(record.scenario, record.seed, record.styles, record.builds, record.receiver, record.serve, record.racketVersion, undefined, record.opponentPolicyV1, record.unifiedStaminaV1);
  let index = 0;
  let move: Direction | null = null;
  let aim: Aim | null = null;
  let held = false, kept = false;
  for (let tick = 1; tick <= record.ticks && !point.result; tick += 1) {
    let swing: Aim | null | undefined;
    if (record.inputs[index]?.tick === tick) {
      const input = record.inputs[index++];
      move = input.move; aim = input.aim ?? null;
      if (input.racket) { held = input.racket.held; kept = Boolean(input.racket.kept); swing = input.racket.swing; }
    }
    point.step(move, aim, record.racketVersion ? { held, ...(kept ? { kept: true as const } : {}), ...(swing === undefined ? {} : { swing }) } : undefined);
    record.inspectTick?.(point);
  }
  return point;
}

/** Ticks of presentation-only dead-ball behaviour after the authoritative point end (2.2 s). */
export const CLOSURE_TICKS = 132;

/**
 * Natural point closure. The point is already scored and frozen; this only continues what the eye expects:
 * the ball keeps bouncing and settles under free physics (no rules, no events), and athletes brake to a stop.
 * It never writes to the point and is not part of the replay.
 */
export class PointClosure {
  readonly athletes: Athlete[];
  readonly ball: Ball;
  tick: number;
  private readonly from: number;

  constructor(readonly point: PracticePoint) {
    this.athletes = point.athletes.map(a => ({ ...a, stroke: null, intent: IDLE }));
    this.ball = point.result?.reason === 'net' ? stopAtNet({ ...point.ball }) : { ...point.ball };
    this.tick = point.tick;
    this.from = point.tick;
  }

  get done(): boolean { return this.tick - this.from >= CLOSURE_TICKS; }

  step(): void {
    if (this.done) return;
    this.tick += 1;
    for (const a of this.athletes) moveAthlete(a, IDLE, this.ball);
    advanceDead(this.ball, STEP);
  }

  /** The point as the renderer should see it: same record, closure positions and time. */
  view(): PracticePoint {
    return Object.assign(Object.create(this.point) as PracticePoint, { athletes: this.athletes, ball: this.ball, tick: this.tick });
  }
}
