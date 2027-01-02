import {validComparableCourt} from '../longTerm/comparableRating';
import { hasChargeLawMark } from '../livePractice/chargeLaw';
import { admittedRoadFoe } from '../longTerm/preCrownRoad';
import { hasStepLawMark } from '../livePractice/stepLaw';
import { hasTitleEaseMark } from '../livePractice/titleEase';
import { hasRallyLawMark } from '../livePractice/rallyLaw';
import { hasGroundMark, isGround } from '../livePractice/ground';
import { hasPlaceLawMark } from '../livePractice/placeLaw';
import { hasWholeCourtMark, isWholeCourt } from '../livePractice/wholeCourt';
import { hasShotSkillMark } from '../livePractice/shotSkill';
import { hasKitLawMark, validKitLaw } from '../livePractice/kitLaw';
import {validWorldLadderSportMark} from '../livePractice/worldLadderSportV1';
import { hasDepthLawMark, validDepthLaw } from '../livePractice/depthLaw';
import { isCourtLaw, firstServer, hasCourtLawMark, hasPartnerMannerMark, matchFormat } from '../livePractice/courtLaw';
import {hasPartnerGrowthMark} from '../longTerm/partnerVeteranGrowth';
import {admittedCallPair,hasCallMark} from '../longTerm/callPair';
import {hasWorldCourtMark} from '../longTerm/worldCourtAdmission';
import {hasRankedCupMark} from '../longTerm/rankedCupMark';
import {hasRankedEventMark} from '../longTerm/rankedEventMark';
import { hasClubRevisitMark,hasPremiumJourneyMark } from '../road8/clubRevisit';
import { hasA633CareerMark } from '../livePractice/a633Career';
import { fullStamina, hasStaminaCareerMark, staminaAfterAttempt, type StaminaV1 } from '../livePractice/unifiedStamina';
import { hasLiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { hasHeroMasteryMark, INTEGRATED_RPG_V5, isCombinedRpgMark, isHeroMasteryValue, type HeroMasteryV1 } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark, matchesOpponentPolicyMark, readOpponentPolicyV1, type OpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import { CONTEXTUAL_KERNEL, CONTEXTUAL_SCALE } from '../livePractice/contextualV1';
import { RACKET_SPORTING_CHOICE_CAREER_V1, RACKET_MANUAL_CATALOGUE_CAREER_V1, RACKET_MANUAL_GLASS_CAREER_V1, RACKET_SERVICE_RULES_CAREER_V3, RACKET_SERVICE_FENCE_CAREER_V2, RACKET_MANUAL_SERVICE_CAREER_V1, RACKET_D23_STAMINA_A633_TECHNIQUES_V2, RACKET_D23_STAMINA_A633_TECHNIQUES, RACKET_D23_STAMINA_A633_CAREER, RACKET_D23_STAMINA_FLAT_DRIVE, RACKET_D23_STAMINA_TECHNIQUES, RACKET_D23_STAMINA_CAREER, RACKET_D23_RPG_V5, RACKET_D23_RPG_V4, RACKET_D23_RPG_V3, RACKET_D23_RPG_V2, RACKET_D23_RPG_V1, RACKET_D23_RIVAL_PLACEMENT_V1, RACKET_D23_HERO_SOFT_ANGLE_V1, RACKET_CONVERGENCE_V1, PracticePoint, RACKET_COORDINATION_V1, RACKET_POWER_V1, replayPoint, RULES_VERSION, type ServeSpec, type TickInput } from '../livePractice/simulation';
import { LiveSet } from '../livePractice/liveSet';
import { liveSetStatus } from '../livePractice/goldenPoint';
import type { Team } from '../livePractice/ball';
import { CONVERGENCE_SCALE, PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE, PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE, executionForSetup, isManualServiceCareerSetup, isPhysicalScale, setupBuilds, SPORTING_SETUP_VERSION, validHeroMasterySetup, validStaminaCareerSetup, hasFlatDrivePilotMark, hasTechniqueLoadoutV1, validLiveRacketVariantSetup, validOpponentPolicySetup, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';
import type { MatchScoreState } from '../../core/match/contracts';
import { canonicalJson, digestOf, liveSeed } from './digest';
import { NetTimer, type NetTime } from '../careerWorld/netTime';
import type { OwnLuck } from '../livePractice/simulation';
import { readLiveObjectives, type LiveObjectiveCounts } from '../livePractice/liveObjectives';
import { changeoverSetupAllowed, club4ChangeoverEligible, firstChangeover, validChangeover, CHANGEOVER_PLANS, type LiveChangeover } from './liveChangeover';
import { styleForPlan } from '../livePractice/sportingSetup';
import type { LivePoint } from '../livePractice/liveObjectives';

/**
 * Versioned live match record. It carries its own truthful engine identity and is NEVER a `PracticeMatch`:
 * no `causalExchange`, no illustrative rally strokes, no `causal_v4` tag. It stores the minimum needed to REPLAY the set
 * (setup, deterministic seeds, sparse input logs) plus a derived outcome that replay must reproduce.
 */
export const LIVE_RECORD_SCHEMA = 'padel.live-match' as const;
export const LIVE_RECORD_VERSION = 1 as const;
export const LIVE_ENGINE = 'live_kernel_v1' as const;

/** The scale a record is minted with. Follows the kernel owner's default so recorder and UI cannot disagree. */
export const DEFAULT_SCALE: ScaleId = 'pair-relative';

/**
 * Kernel identity is an EXPLICIT, IMMUTABLE version string. A record names the version it was minted under and is replayed
 * only by the replayer registered for that version. Once a version has shipped its kernel code is frozen: a behaviour change
 * ships as a NEW version, and the old version's replayer stays registered (a frozen copy of the old kernel) for as long as
 * unsettled records of that version can exist. The behavioural fingerprint below is a DIAGNOSTIC that detects a kernel that
 * changed without a new version; it never selects a replayer and is never trusted as identity.
 */
export const CURRENT_KERNEL_VERSION = 'live-kernel-2';
/** Fingerprint of the kernel as it was when each version was declared (PR79 70d505c). A change here means "ship a new version". */
export const PINNED_FINGERPRINT: Readonly<Record<string, string>> = {
  // live-kernel-1 (PR79 b94c1f8) was retired when PR79 70d505c changed kernel behaviour. It never persisted a record, so no frozen replayer was kept.
  'live-kernel-2': '0e0feb447bb848', // PR79 70d505c
};

let fingerprintCache: string | undefined;
export function kernelFingerprint(): string {
  if (fingerprintCache) return fingerprintCache;
  const rows: unknown[] = [];
  const builds = [{}, { alex: { power: 9, agility: 3, control: 6 }, mia: { power: 4, agility: 8, control: 7 } }, { alex: { power: 2, agility: 9, control: 9 }, leo: { power: 9, agility: 2, control: 2 } }];
  for (let i = 0; i < 9; i += 1) {
    const point = new PracticePoint('serve', 101 + i * 13, { near: i % 2 ? 'attacking' : 'balanced', far: i % 3 === 0 ? 'defensive' : 'balanced' }, builds[i % 3], 'near',
      { server: (['alex', 'mateo', 'mia', 'leo'] as const)[i % 4]!, attempt: 1, deuce: i % 2 === 0 });
    for (let t = 0; t < 4000 && !point.result; t += 1) point.step(null);
    // Outcome only (winner, finish reason): tick and hit counts are float-sensitive and differ across engines for the same outcome.
    rows.push([point.result?.winner, point.result?.reason]);
  }
  return fingerprintCache = digestOf(rows);
}
/** True when the running kernel no longer behaves like the version it claims to be (diagnostic only). */
export const kernelDrifted = (): boolean => kernelFingerprint() !== PINNED_FINGERPRINT[CURRENT_KERNEL_VERSION];

/**
 * Wave IV.B physical execution: held-at-contact racket input, preparation/mobility, exact pace cap and doubles coordination
 * (racket-coordination-v1) on actor-local physical builds. Frozen once any record can exist; a behaviour change ships as a new version.
 */
export const PHYSICAL_COORDINATION_KERNEL = 'live-kernel-physical-coordination-1' as const;
/** Wave V.A: identical execution and replayer; only the scale-derived earned-to-build map differs (physical-progression-v2). Frozen once any record can exist. */
export const PHYSICAL_PROGRESSION_KERNEL = 'live-kernel-physical-progression-1' as const;
export const PHYSICAL_EXECUTION = RACKET_COORDINATION_V1;
export const PHYSICAL_POWER_V1_KERNEL = 'live-kernel-power-v1-physical-v1' as const;
export const PHYSICAL_POWER_V2_KERNEL = 'live-kernel-power-v1-physical-v2' as const;
type Replayer = typeof replayPoint;
const physicalReplay: Replayer = record => replayPoint({ ...record, racketVersion: PHYSICAL_EXECUTION });
const powerReplay: Replayer = record => replayPoint({ ...record, racketVersion: RACKET_POWER_V1 });
const SIDE_KERNEL = 'live-kernel-convergence-side-v1';
/** Only the hero v1 choice is implemented here. New rival behavior requires a new identity. */
export const HERO_MASTERY_KERNEL_V1 = 'live-kernel-d23-hero-soft-angle-v1' as const;
export const D23_RIVAL_PLACEMENT_KERNEL_V1 = 'live-kernel-d23-rival-placement-v1' as const;
/** D23 Integrated Sporting RPG v1 (heroMasteryV1 === 2): hero options, Endurance reserve, optional rival policy, racket model. */
export const D23_RPG_KERNEL_V1 = 'live-kernel-d23-rpg-v1' as const;
export const D23_RPG_KERNEL_V2 = 'live-kernel-d23-rpg-v2' as const;
/** v2 plus technique mastery tiers frozen from permanent ranks (heroMasteryV1: 4). */
export const D23_RPG_KERNEL_V4 = 'live-kernel-d23-rpg-v4' as const;
export const D23_RPG_KERNEL_V5 = 'live-kernel-d23-rpg-v5' as const;
export const D23_RPG_KERNEL_V3 = 'live-kernel-d23-rpg-v3' as const;
export const D23_FLAT_DRIVE_CAREER_KERNEL = 'live-kernel-d23-rpg-stamina-flat-drive-1' as const;
export const D23_UNIFIED_A633_KERNEL = 'live-kernel-d23-unified-a633-1' as const;
export const D23_PREMIUM_MASTERY_JOURNEY_KERNEL='live-kernel-d23-premium-mastery-journey-1' as const;
export const D23_VISION_RANKED_NATIONAL_KERNEL = 'live-kernel-d23-vision-ranked-national-1' as const;
export const D23_VISION_RANKED_WORLD_KERNEL = 'live-kernel-d23-vision-ranked-world-1' as const;
export const D23_VISION_RANKED_REGIONAL_KERNEL = 'live-kernel-d23-vision-ranked-regional-1' as const;
export const D23_VISION_RANKED_CUP_KERNEL = 'live-kernel-d23-vision-ranked-cup-1' as const;
export const D23_VISION_RANKED_EVENT_KERNEL = 'live-kernel-d23-vision-ranked-event-1' as const;
export const D23_MANUAL_SERVICE_CAREER_KERNEL = 'live-kernel-d23-vision-manual-service-career-1' as const;
export const D23_SERVICE_FENCE_CAREER_KERNEL = 'live-kernel-d23-vision-service-fence-career-2' as const;
export const D23_SERVICE_RULES_CAREER_KERNEL = 'live-kernel-d23-vision-service-rules-career-3' as const;
export const D23_MANUAL_GLASS_CAREER_KERNEL = 'live-kernel-d23-vision-manual-glass-1' as const;
export const D23_MANUAL_CATALOGUE_CAREER_KERNEL = 'live-kernel-d23-vision-manual-catalogue-1' as const;
export const D23_SPORTING_CHOICE_CAREER_KERNEL = 'live-kernel-d23-vision-sporting-choice-1' as const;
export const SKILL_WEB_CAREER_KERNEL='live-kernel-skill-web-context-v1' as const;
export const ATHLETE_INTEGRATION_KERNEL='live-kernel-athlete-integration-v1' as const;
export const WORLD_LADDER_ORDINARY_KERNEL='live-kernel-world-ladder-ordinary-v1' as const;
export const WORLD_LADDER_SPORT_KERNEL='live-kernel-world-ladder-sport-v1' as const;
export const COMPARABLE_RATING_KERNEL='live-kernel-world-comparable-rating-v1' as const;
const serviceKernel=(s:SportingSetup)=>s.comparableRatingV1===1?COMPARABLE_RATING_KERNEL:s.worldLadderSportV1===1?WORLD_LADDER_SPORT_KERNEL:s.worldLadderV1===1?WORLD_LADDER_ORDINARY_KERNEL:s.athleteIntegrationV1===1?ATHLETE_INTEGRATION_KERNEL:s.skillWebV1?SKILL_WEB_CAREER_KERNEL:s.manualServiceCareerV1===6?D23_SPORTING_CHOICE_CAREER_KERNEL:s.manualServiceCareerV1===5?D23_MANUAL_CATALOGUE_CAREER_KERNEL:s.manualServiceCareerV1===4?D23_MANUAL_GLASS_CAREER_KERNEL:s.manualServiceCareerV1===3?D23_SERVICE_RULES_CAREER_KERNEL:s.manualServiceCareerV1===2?D23_SERVICE_FENCE_CAREER_KERNEL:D23_MANUAL_SERVICE_CAREER_KERNEL;
export const D23_VISION_PRIME_ENDURANCE_KERNEL = 'live-kernel-d23-vision-prime-endurance-1' as const;
export const D23_VISION_PRIME_PHYSICAL_KERNEL = 'live-kernel-d23-vision-prime-physical-1' as const;
export const D23_VISION_PRIME_KERNEL = 'live-kernel-d23-vision-prime-xp-1' as const;
export const D23_VISION_JOURNEY_KERNEL = 'live-kernel-d23-vision-journey-1' as const;
export const D23_PREMIUM_SPORTING_JOURNEY_KERNEL = 'live-kernel-d23-premium-sporting-journey-1' as const;
export const D23_UNIFIED_A633_V2_KERNEL = 'live-kernel-d23-unified-a633-2' as const;
export const D23_PREMIUM_JOURNEY_REVISIT_KERNEL='live-kernel-d23-premium-journey-revisit-1' as const;
export const D23_CLUB_REVISIT_KERNEL='live-kernel-d23-club-revisit-1' as const;
export const D23_UNIFIED_ALPHA_KERNEL = 'live-kernel-d23-unified-alpha-1' as const;
export const D23_TECHNIQUES_CAREER_KERNEL = 'live-kernel-d23-rpg-stamina-techniques-1' as const;
export const D23_A633_CAREER_KERNEL = 'live-kernel-d23-rpg-stamina-a633-1' as const;
export const D23_STAMINA_CAREER_KERNEL = 'live-kernel-d23-rpg-stamina-1' as const;
/** Both explicitly separate ordinary Stamina replay bindings retain existing career outcomes. */
export function isStaminaCareerRecord(record: Pick<LiveMatchRecord, 'setup' | 'kernelVersion' | 'scale'>): boolean {
  if (record.setup.staminaCareerV1 !== 1) return false;
  if(Object.hasOwn(record.setup,'manualServiceCareerV1'))return isManualServiceCareerSetup(record.setup)&&record.kernelVersion===serviceKernel(record.setup)&&record.setup.primeSportV1===3&&validStaminaCareerSetup(record.setup,record.scale);
  if (hasTechniqueLoadoutV1(record.setup))
    return record.kernelVersion === (record.setup.unifiedAlphaV1===1?(record.setup.premiumMasteryJourneyV1===1?D23_PREMIUM_MASTERY_JOURNEY_KERNEL:record.setup.premiumJourneyV1===3?(record.setup.rankedCupEventV1?.format==='cup-world-v1'?D23_VISION_RANKED_WORLD_KERNEL:record.setup.rankedCupEventV1?.format==='cup-national-v1'?D23_VISION_RANKED_NATIONAL_KERNEL:record.setup.rankedCupEventV1?.format==='cup-regional-v1'?D23_VISION_RANKED_REGIONAL_KERNEL:record.setup.rankedCupEventV1?D23_VISION_RANKED_CUP_KERNEL:record.setup.rankedEventV1?D23_VISION_RANKED_EVENT_KERNEL:record.setup.primeSportV1===3?D23_VISION_PRIME_ENDURANCE_KERNEL:record.setup.primeSportV1===2?D23_VISION_PRIME_PHYSICAL_KERNEL:record.setup.primeSportV1===1?D23_VISION_PRIME_KERNEL:D23_VISION_JOURNEY_KERNEL):record.setup.premiumJourneyV1===2?D23_PREMIUM_SPORTING_JOURNEY_KERNEL:record.setup.premiumJourneyV1===1?D23_PREMIUM_JOURNEY_REVISIT_KERNEL:record.setup.clubRevisitV1?D23_CLUB_REVISIT_KERNEL:record.setup.a633CareerV1===2?D23_UNIFIED_A633_V2_KERNEL:record.setup.a633CareerV1===1?D23_UNIFIED_A633_KERNEL:D23_UNIFIED_ALPHA_KERNEL):D23_TECHNIQUES_CAREER_KERNEL) && validStaminaCareerSetup(record.setup,record.scale);
  if (hasFlatDrivePilotMark(record.setup))
    return record.setup.flatDrivePilotV1 === 1 && record.kernelVersion === D23_FLAT_DRIVE_CAREER_KERNEL &&
      validStaminaCareerSetup(record.setup, record.scale);
  if (!hasA633CareerMark(record.setup)) return record.kernelVersion === D23_STAMINA_CAREER_KERNEL;
  // Keep the existing receipt readers' scope for archived verified Stamina;
  // the new identity must additionally carry a valid ordinary A633 setup.
  return record.setup.a633CareerV1 === 1 && record.kernelVersion === D23_A633_CAREER_KERNEL &&
    validStaminaCareerSetup(record.setup, record.scale);
}

const KERNELS = new Map<string, Replayer>([
  [ATHLETE_INTEGRATION_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SPORTING_CHOICE_CAREER_V1})],
  [WORLD_LADDER_ORDINARY_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SPORTING_CHOICE_CAREER_V1})],
  [COMPARABLE_RATING_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SPORTING_CHOICE_CAREER_V1})],
  [WORLD_LADDER_SPORT_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SPORTING_CHOICE_CAREER_V1})],
  [SKILL_WEB_CAREER_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SPORTING_CHOICE_CAREER_V1})],
  [D23_SPORTING_CHOICE_CAREER_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SPORTING_CHOICE_CAREER_V1})],
  [D23_MANUAL_CATALOGUE_CAREER_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_MANUAL_CATALOGUE_CAREER_V1})],
  [D23_MANUAL_GLASS_CAREER_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_MANUAL_GLASS_CAREER_V1})],
  [D23_SERVICE_RULES_CAREER_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SERVICE_RULES_CAREER_V3})],
  [D23_SERVICE_FENCE_CAREER_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_SERVICE_FENCE_CAREER_V2})],
  [D23_MANUAL_SERVICE_CAREER_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_MANUAL_SERVICE_CAREER_V1})],
  [D23_PREMIUM_MASTERY_JOURNEY_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_RANKED_NATIONAL_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_RANKED_WORLD_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_RANKED_REGIONAL_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_RANKED_CUP_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_RANKED_EVENT_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_PRIME_ENDURANCE_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_PRIME_PHYSICAL_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_PRIME_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_VISION_JOURNEY_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_PREMIUM_SPORTING_JOURNEY_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_A633_TECHNIQUES_V2})],
  [D23_UNIFIED_A633_V2_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_D23_STAMINA_A633_TECHNIQUES_V2 })],
  [D23_UNIFIED_A633_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_D23_STAMINA_A633_TECHNIQUES })],
  [D23_PREMIUM_JOURNEY_REVISIT_KERNEL,r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_TECHNIQUES})],
  [D23_CLUB_REVISIT_KERNEL, r=>replayPoint({...r,racketVersion:RACKET_D23_STAMINA_TECHNIQUES})],
  [D23_UNIFIED_ALPHA_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_D23_STAMINA_TECHNIQUES })],
  [D23_TECHNIQUES_CAREER_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_D23_STAMINA_TECHNIQUES })],
  [D23_FLAT_DRIVE_CAREER_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_D23_STAMINA_FLAT_DRIVE })],
  [D23_A633_CAREER_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_D23_STAMINA_A633_CAREER })],
  [D23_STAMINA_CAREER_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_D23_STAMINA_CAREER })],
  [D23_RIVAL_PLACEMENT_KERNEL_V1, r => replayPoint({ ...r, racketVersion: RACKET_D23_RIVAL_PLACEMENT_V1 })],
  [D23_RPG_KERNEL_V2, r => replayPoint({ ...r, racketVersion: RACKET_D23_RPG_V2 })],
  [D23_RPG_KERNEL_V5, r => replayPoint({ ...r, racketVersion: RACKET_D23_RPG_V5 })],
  [D23_RPG_KERNEL_V4, r => replayPoint({ ...r, racketVersion: RACKET_D23_RPG_V4 })],
  [D23_RPG_KERNEL_V3, r => replayPoint({ ...r, racketVersion: RACKET_D23_RPG_V3 })],
  [D23_RPG_KERNEL_V1, r => replayPoint({ ...r, racketVersion: RACKET_D23_RPG_V1 })],
  [HERO_MASTERY_KERNEL_V1, r => replayPoint({ ...r, racketVersion: RACKET_D23_HERO_SOFT_ANGLE_V1 })],
  [SIDE_KERNEL, r => replayPoint({ ...r, racketVersion: RACKET_CONVERGENCE_V1 })],
  [CURRENT_KERNEL_VERSION, replayPoint], [CONTEXTUAL_KERNEL, replayPoint],
  [PHYSICAL_COORDINATION_KERNEL, physicalReplay], [PHYSICAL_PROGRESSION_KERNEL, physicalReplay],
  ['live-kernel-convergence-v1', r => replayPoint({ ...r, racketVersion:RACKET_CONVERGENCE_V1 })],
  [PHYSICAL_POWER_V1_KERNEL, powerReplay], [PHYSICAL_POWER_V2_KERNEL, powerReplay],
]);
const BOUND_KERNELS = new Map<ScaleId, string>([
  [CONTEXTUAL_SCALE, CONTEXTUAL_KERNEL], [PHYSICAL_COORDINATION_SCALE, PHYSICAL_COORDINATION_KERNEL],
  [PHYSICAL_PROGRESSION_SCALE, PHYSICAL_PROGRESSION_KERNEL], [PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V1_KERNEL],
  [CONVERGENCE_SCALE,'live-kernel-convergence-v1'],
  [PHYSICAL_POWER_V2_SCALE, PHYSICAL_POWER_V2_KERNEL],
]);
const kernelOfScale = (scale: ScaleId) => BOUND_KERNELS.get(scale) ?? CURRENT_KERNEL_VERSION;
/** Register the frozen replayer of a past kernel version so its unsettled records keep verifying. Existing versions are immutable. */
export function registerKernelVersion(version: string, replay: Replayer): void {
  if (KERNELS.has(version)) throw new Error('kernel version already registered: ' + version);
  KERNELS.set(version, replay);
}
const replayerFor = (version: unknown): Replayer | undefined => typeof version === 'string' ? KERNELS.get(version) : undefined;

/** Frames of slack when replaying a point on another engine or build (2 s at 60 Hz). Outcomes are what is compared. */
export const TICK_TOLERANCE = 120;
/** Additive recorder policy v2: replay schema and sporting kernel are unchanged. */
export const LEGACY_ATTEMPT_TICK_LIMIT = 60 * 90;
/**
 * Resource limits are an EXPLICIT, VERSIONED contract (Sporting Foundation Masterclass P0.1).
 * live-limits-2 is the policy every existing record was minted under: a point may run at most 120 s (7200 ticks).
 * live-limits-3 raises ONLY the per-point ceiling (and the matching per-point input ceiling) to 240 s (14400 ticks):
 * the longest unbounded rally measured in 3,500+ attacking-pair sets was 11,596 ticks (193 s), and every measured
 * point terminated. The set-level worst-case budgets (attempts, total ticks, total inputs) are unchanged, so the
 * worst-case replay/CPU cost of a record does not grow. A record without a `limits` field is live-limits-2.
 * live-limits-4 raises the same two ceilings to 15 minutes. Every stroke may be missed (at least 1%), so a rally of two strong pairs always
 * ends but has no upper length: on the clay court about 1 point in 60,000 passed 240 s, and each further minute is about 15 times rarer.
 * The seed of a point is fixed, so under the old ceiling Auto met the same rally on every retry and the career could not go on.
 */
export type LimitsVersion = 'live-limits-2' | 'live-limits-3' | 'live-limits-4';
export const LIMITS = {
  /** A short set is at most ~25 scored points plus faults; the kernel test harness itself caps at 400 attempts. */
  maxAttempts: 400,
  maxTicksPerAttempt: 60 * 120,
  // Keep the original worst-case set replay budget even with longer individual rallies.
  maxTicksTotal: 400 * LEGACY_ATTEMPT_TICK_LIMIT,
  maxInputsPerAttempt: 60 * 120,
  maxInputsTotal: 80000,
} as const;
export interface ResourceLimits { readonly maxAttempts: number; readonly maxTicksPerAttempt: number; readonly maxTicksTotal: number; readonly maxInputsPerAttempt: number; readonly maxInputsTotal: number }
export const LIMITS_V2: ResourceLimits = LIMITS;
export const LIMITS_V3: ResourceLimits = { ...LIMITS, maxTicksPerAttempt: 60 * 240, maxInputsPerAttempt: 60 * 240 };
export const LIMITS_V4: ResourceLimits = { ...LIMITS, maxTicksPerAttempt: 60 * 900, maxInputsPerAttempt: 60 * 900 };
export const DEFAULT_LIMITS_VERSION: LimitsVersion = 'live-limits-4';
const LIMIT_TABLE: Readonly<Record<LimitsVersion, ResourceLimits>> = { 'live-limits-2': LIMITS_V2, 'live-limits-3': LIMITS_V3, 'live-limits-4': LIMITS_V4 };
export const limitsOf = (version: unknown): ResourceLimits | undefined => typeof version === 'string' && Object.prototype.hasOwnProperty.call(LIMIT_TABLE, version) ? LIMIT_TABLE[version as LimitsVersion] : undefined;

export interface AttemptRecord { readonly spec: ServeSpec; readonly ticks: number; readonly inputs: readonly TickInput[] }
export interface LiveOutcome { readonly winner: Team; readonly finalScore: MatchScoreState; readonly scoredPoints: number }
export interface LiveMatchRecord {
  readonly schema: typeof LIVE_RECORD_SCHEMA;
  readonly version: typeof LIVE_RECORD_VERSION | 2;
  readonly changeover?: LiveChangeover;
  readonly engine: typeof LIVE_ENGINE;
  readonly rulesVersion: number;
  /** Immutable kernel version the record was minted under: selects the replayer. */
  readonly kernelVersion: string;
  /** Diagnostic only: behavioural fingerprint at mint time. Never selects a replayer. */
  readonly kernelFingerprint: string;
  readonly setupVersion: number;
  readonly scale: ScaleId;
  readonly setup: SportingSetup;
  readonly setupDigest: string;
  /** One match per career slot (`setup.seed` already holds career id and match sequence). */
  readonly slot: string;
  readonly matchId: string;
  readonly attempts: readonly AttemptRecord[];
  readonly outcome: LiveOutcome;
  readonly outcomeDigest: string;
  /** Resource-limit policy the record was minted under. Absent = live-limits-2 (every record minted before P0.1). Not part of matchId or outcomeDigest. */
  readonly limits?: LimitsVersion;
}

const strip = (spec: ServeSpec): ServeSpec => ({ server: spec.server, attempt: spec.attempt, deuce: spec.deuce });
export const setupDigestOf = (setup: SportingSetup, scale: ScaleId) => digestOf({ setup, scale });
const matchIdOf = (setupDigest: string, attempts: readonly AttemptRecord[], outcome: LiveOutcome, changeover?: LiveChangeover) =>
  digestOf({ setupDigest, attempts, outcome, ...(changeover ? {changeover} : {}) });

export interface RecorderCheckpoint { readonly economyPilotV1?: 1; readonly opponentPolicyV1?: OpponentPolicyV1; readonly heroMasteryV1?: HeroMasteryV1; readonly slot: string; readonly setupDigest: string; readonly attempts: readonly AttemptRecord[]; readonly changeover?: LiveChangeover }

/**
 * What the UI (or a test driver) calls. It does not play points; it hands out the next serve, accepts the finished
 * kernel point, and builds the record. Seeds are derived, so the record cannot be built from chosen seeds.
 */
export class LiveMatchRecorder {
  readonly set: LiveSet;
  readonly attempts: AttemptRecord[] = [];
  private chosen?: LiveChangeover;
  private recordedTicks = 0;
  private recordedInputs = 0;
  private lastSignature = -100;
  private stamina?: StaminaV1;
  constructor(readonly setup: SportingSetup, readonly scale: ScaleId = DEFAULT_SCALE, readonly limitsVersion: LimitsVersion = DEFAULT_LIMITS_VERSION, readonly club4ChangeoverTest=false) {
    if (!validOpponentPolicySetup(setup,scale)) throw new Error('Unsupported opponent policy preparation');
    if (!validLiveRacketVariantSetup(setup,scale)) throw new Error('Unsupported racket variant preparation');
    if (hasOpponentPolicyMark(setup))
      this.setup = Object.freeze({ ...setup, opponentPolicyV1: readOpponentPolicyV1(setup.opponentPolicyV1) });
    if (!validStaminaCareerSetup(setup,scale)) throw new Error('Unsupported stamina career preparation');
    if (setup.staminaCareerV1 === 1) this.stamina = fullStamina();
    if (!validHeroMasterySetup(setup,scale)) throw new Error('Unsupported hero mastery preparation');
    this.set = new LiveSet(firstServer(setup), matchFormat(setup));
  }
  get limits(): ResourceLimits { return LIMIT_TABLE[this.limitsVersion]; }

  get finished(): boolean { return this.set.winner !== undefined; }
  get slot(): string { return this.setup.seed; }

  get changeover(): LiveChangeover | undefined { return this.chosen; }

  get changeoverAvailable(): boolean {
    return !this.chosen && this.setup.heroMasteryV1 !== 2 && changeoverSetupAllowed(this.setup,this.scale,this.club4ChangeoverTest) && firstChangeover(this.set);
  }

  chooseChangeover(value: unknown): boolean {
    if (!isCombinedRpgMark(this.setup.heroMasteryV1) && (hasOpponentPolicyMark(this.setup) || hasLiveRacketVariantV1(this.setup) || this.setup.heroMasteryV1 === 2)) return false;
    const plan = CHANGEOVER_PLANS.find(candidate => candidate === value);
    if (!plan || !this.changeoverAvailable || styleForPlan(plan) === this.setup.styles.near) return false;
    this.chosen = Object.freeze({version:club4ChangeoverEligible(this.setup)?2:1,afterAttempt:this.attempts.length,plan});
    return true;
  }

  /** Parameters for the next kernel point. */
  next() {
    const spec = strip(this.set.next());
    const index = this.attempts.length;
    const styles = this.chosen ? {...this.setup.styles,near:styleForPlan(this.chosen.plan)} : this.setup.styles;
    return { spec, seed: liveSeed(this.setup.seed, index), styles, builds: setupBuilds(isCourtLaw(this.setup.courtLawV1) ? {...this.setup,styles} : this.setup, this.scale, this.set.history.length, this.lastSignature), receiver: 'near' as Team };
  }

  /** The kernel point for the next serve. The UI must play THIS point: seed, styles, builds and serve come from the recorder, never from the UI. */
  newPoint(): PracticePoint {
    const n = this.next();
    return new PracticePoint('serve', n.seed, n.styles, n.builds, n.receiver, n.spec, executionForSetup(this.setup,this.scale), undefined, this.setup.opponentPolicyV1, this.stamina);
  }

  /** Check the same bounded resource contract during play, before mutating the score. */
  withinBudget(point: Pick<PracticePoint, 'tick' | 'inputs' | 'result'>): boolean {
    const L = this.limits;
    return this.attempts.length < L.maxAttempts &&
      point.tick <= L.maxTicksPerAttempt &&
      this.recordedTicks + point.tick <= L.maxTicksTotal &&
      point.inputs.length <= L.maxInputsPerAttempt &&
      this.recordedInputs + point.inputs.length <= L.maxInputsTotal &&
      (Boolean(point.result) || (point.tick < L.maxTicksPerAttempt &&
        this.recordedTicks + point.tick < L.maxTicksTotal));
  }

  /** True when this recorder handed out exactly this point (seed, styles, builds, serve, execution). Used before adopting an in-flight point. */
  owns(point: PracticePoint): boolean {
    const n = this.next();
    return matchesOpponentPolicyMark(this.setup,point) &&
      (this.stamina ? Boolean(point.unifiedStaminaV1 && canonicalJson(point.unifiedStaminaV1) === canonicalJson(this.stamina)) : point.unifiedStaminaV1 === undefined) && !(point.clubRivalReply || point.racketVersion !== executionForSetup(this.setup,this.scale) || point.scenario !== 'serve' || point.seed !== n.seed || point.receiver !== n.receiver
      || canonicalJson(point.styles) !== canonicalJson(n.styles) || canonicalJson(point.builds) !== canonicalJson(n.builds)
      || !point.serve || point.serve.server !== n.spec.server || point.serve.attempt !== n.spec.attempt || point.serve.deuce !== n.spec.deuce);
  }

  /** Accept the finished point. Refuses a point the recorder did not hand out (foreign seed, styles, builds or serve). */
  complete(point: PracticePoint): boolean {
    if (!point.result) throw new Error('point not finished');
    if (this.finished) throw new Error('set already finished');
    const n = this.next();
    if (!this.owns(point)) throw new Error('point was not created by this recorder');
    if (!this.withinBudget(point)) throw new Error('live record resource limit');
    this.recordedTicks += point.tick;
    this.recordedInputs += point.inputs.length;
    this.attempts.push({ spec: n.spec, ticks: point.tick, inputs: point.inputs.map(i => ({ ...i })) });
    if (this.scale === CONTEXTUAL_SCALE && point.events.some(e => e.kind === 'stroke' && e.contextual?.signature)) this.lastSignature = this.set.history.length;
    const scored = this.set.record(point.result, point.hits);
    if (this.stamina) this.stamina = staminaAfterAttempt(point.athletes, Boolean(scored),this.setup.primeSportV1===3?{alex:this.setup.primeRecoveryV1}:undefined);
    return this.finished;
  }

  checkpoint(): RecorderCheckpoint { return { ...(this.setup.economyPilotV1===1 ? {economyPilotV1:1 as const} : {}), ...(this.setup.opponentPolicyV1 ? {opponentPolicyV1:this.setup.opponentPolicyV1} : {}),
    ...(isHeroMasteryValue(this.setup.heroMasteryV1) ? {heroMasteryV1:this.setup.heroMasteryV1} : {}), slot: this.slot, setupDigest: setupDigestOf(this.setup, this.scale), attempts: this.attempts.map(a => ({ ...a })), ...(this.chosen ? {changeover:this.chosen} : {}) }; }

  build(): LiveMatchRecord {
    if (!this.finished) throw new Error('set not finished');
    const outcome: LiveOutcome = { winner: this.set.winner!, finalScore: this.set.scoreAfter(), scoredPoints: this.set.history.length };
    const setupDigest = setupDigestOf(this.setup, this.scale);
    return { schema: LIVE_RECORD_SCHEMA, version: this.chosen ? 2 : LIVE_RECORD_VERSION, ...(this.chosen ? {changeover:this.chosen} : {}), engine: LIVE_ENGINE, rulesVersion: RULES_VERSION, kernelVersion: isManualServiceCareerSetup(this.setup)?serviceKernel(this.setup):this.setup.unifiedAlphaV1===1 ? (this.setup.premiumMasteryJourneyV1===1 ? D23_PREMIUM_MASTERY_JOURNEY_KERNEL : this.setup.premiumJourneyV1===3 ? (this.setup.rankedCupEventV1?.format==='cup-world-v1'?D23_VISION_RANKED_WORLD_KERNEL:this.setup.rankedCupEventV1?.format==='cup-national-v1'?D23_VISION_RANKED_NATIONAL_KERNEL:this.setup.rankedCupEventV1?.format==='cup-regional-v1'?D23_VISION_RANKED_REGIONAL_KERNEL:this.setup.rankedCupEventV1?D23_VISION_RANKED_CUP_KERNEL:this.setup.rankedEventV1?D23_VISION_RANKED_EVENT_KERNEL:this.setup.primeSportV1===3?D23_VISION_PRIME_ENDURANCE_KERNEL:this.setup.primeSportV1===2?D23_VISION_PRIME_PHYSICAL_KERNEL:this.setup.primeSportV1===1?D23_VISION_PRIME_KERNEL:D23_VISION_JOURNEY_KERNEL) : this.setup.premiumJourneyV1===2 ? D23_PREMIUM_SPORTING_JOURNEY_KERNEL : this.setup.premiumJourneyV1===1 ? D23_PREMIUM_JOURNEY_REVISIT_KERNEL : this.setup.clubRevisitV1 ? D23_CLUB_REVISIT_KERNEL : this.setup.a633CareerV1===2 ? D23_UNIFIED_A633_V2_KERNEL : this.setup.a633CareerV1===1 ? D23_UNIFIED_A633_KERNEL : D23_UNIFIED_ALPHA_KERNEL) : hasTechniqueLoadoutV1(this.setup) ? D23_TECHNIQUES_CAREER_KERNEL : this.setup.flatDrivePilotV1 === 1 ? D23_FLAT_DRIVE_CAREER_KERNEL : this.setup.a633CareerV1 === 1 ? D23_A633_CAREER_KERNEL : this.setup.staminaCareerV1 === 1 ? D23_STAMINA_CAREER_KERNEL : this.setup.heroMasteryV1 === INTEGRATED_RPG_V5 ? D23_RPG_KERNEL_V5 : this.setup.heroMasteryV1 === 5 ? D23_RPG_KERNEL_V4 : this.setup.heroMasteryV1 === 4 ? D23_RPG_KERNEL_V3 : this.setup.heroMasteryV1 === 3 ? D23_RPG_KERNEL_V2 : this.setup.heroMasteryV1 === 2 ? D23_RPG_KERNEL_V1 : this.setup.heroMasteryV1 === 1 ? HERO_MASTERY_KERNEL_V1 : this.setup.opponentPolicyV1 ? D23_RIVAL_PLACEMENT_KERNEL_V1 : this.setup.courtSideV1 ? SIDE_KERNEL : kernelOfScale(this.scale), kernelFingerprint: kernelFingerprint(), setupVersion: SPORTING_SETUP_VERSION,
      scale: this.scale, setup: this.setup, setupDigest, slot: this.slot, matchId: matchIdOf(setupDigest, this.attempts, outcome, this.chosen),
      attempts: this.attempts, outcome, outcomeDigest: digestOf(outcome),
      // live-limits-2 records stay byte-identical to what shipped before: the field is only written for a later policy.
      ...(this.limitsVersion === 'live-limits-2' ? {} : { limits: this.recordLimits() }) };
  }

  /** A set inside live-limits-3 is still recorded as such, so ordinary records do not change and an earlier build reads them. */
  private recordLimits(): LimitsVersion {
    return this.limitsVersion === 'live-limits-4' && attemptsWithinBudget(this.attempts, true, LIMITS_V3) ? 'live-limits-3' : this.limitsVersion;
  }
}

export type RejectReason = 'not_an_object' | 'schema' | 'unsupported_version' | 'kernel_mismatch' | 'engine_mismatch' | 'limits' | 'setup_digest' | 'slot' | 'match_id'
  | 'schedule' | 'replay_unfinished' | 'tick_mismatch' | 'not_finished' | 'extra_attempts' | 'outcome_mismatch' | 'outcome_digest';
// Transient replay projection only. No change to the persisted record or digest.
type VerifiedPoint = LivePoint & { readonly scoreAfter: MatchScoreState; /** Presentation only: where both pairs stood in this rally. */ readonly net: NetTime; /** Presentation only: Alex's strokes and the draws behind them. */ readonly luck: readonly OwnLuck[] };
export type VerifyResult =
  | { readonly ok: true; readonly outcome: LiveOutcome; readonly points: readonly VerifiedPoint[]; readonly objectives: LiveObjectiveCounts; readonly replayMs: number }
  | { readonly ok: false; readonly reason: RejectReason; readonly attempt?: number; readonly recoverable: boolean; readonly kernelDrift?: true };

const REPLAY_STAGE = new Set<RejectReason>(['schedule', 'replay_unfinished', 'tick_mismatch', 'not_finished', 'extra_attempts', 'outcome_mismatch']);
const reject = (reason: RejectReason, attempt?: number, recoverable = false): VerifyResult => ({ ok: false, reason, ...(attempt === undefined ? {} : { attempt }), recoverable,
  ...(REPLAY_STAGE.has(reason) && kernelDrifted() ? { kernelDrift: true as const } : {}) });
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Cheap structural and integrity checks only: no replay. Safe for every application launch (O(size of record)). */
export function checkRecordShape(raw: unknown): VerifyResult | LiveMatchRecord {
  if (!isObj(raw)) return reject('not_an_object');
  const r = raw as unknown as LiveMatchRecord;
  if (r.schema !== LIVE_RECORD_SCHEMA || !Array.isArray(r.attempts) || !isObj(r.setup) || !isObj(r.outcome)) return reject('schema');
  if (hasOpponentPolicyMark(r) || !validOpponentPolicySetup(r.setup,r.scale) ||
      (!isCombinedRpgMark(r.setup.heroMasteryV1) && hasOpponentPolicyMark(r.setup) && (r.version !== LIVE_RECORD_VERSION || Object.hasOwn(r,'changeover')))) return reject('unsupported_version', undefined, true);
  if (r.engine !== LIVE_ENGINE) return reject('engine_mismatch');
  // An unknown or older rules/record version is kept (recoverable) rather than reinterpreted with current rules.
  if ((r.version !== LIVE_RECORD_VERSION && r.version !== 2) || r.rulesVersion !== RULES_VERSION || r.setupVersion !== SPORTING_SETUP_VERSION) return reject('unsupported_version', undefined, true);
  // A record from a different kernel is kept (recoverable) unless a replayer for that kernel is registered.
  // Contextual and physical records are bound to exactly their own kernel; legacy scales may name any registered (frozen) older version.
  if (r.version === 2 ? !validChangeover(r.changeover,r.setup,r.scale,r.attempts.length - 1) : Object.hasOwn(r,'changeover'))
    return reject('schema');
  const leg = r.setup.bo3Leg;
  if (leg !== undefined && (!isObj(leg) || !['bo3-short-v1', 'bo3-rpg-v2'].includes(leg.version) ||
      ![0, 1, 2].includes(leg.ordinal) || leg.first !== (leg.ordinal === 1 ? 'far' : 'near') ||
      r.scale !== (leg.version === 'bo3-rpg-v2' ? CONVERGENCE_SCALE : PHYSICAL_POWER_V1_SCALE)))
    return reject('unsupported_version', undefined, true);
  const side = r.setup.courtSideV1;
  if (side !== undefined && ((side !== 'left' && side !== 'right') || r.scale !== CONVERGENCE_SCALE ||
      !r.setup.progression || leg !== undefined)) return reject('unsupported_version', undefined, true);
  if (hasHeroMasteryMark(r) || !validHeroMasterySetup(r.setup,r.scale) ||
      hasLiveRacketVariantV1(r) || !validLiveRacketVariantSetup(r.setup,r.scale) ||
      (!isCombinedRpgMark(r.setup.heroMasteryV1) && hasLiveRacketVariantV1(r.setup) && r.version !== LIVE_RECORD_VERSION))
    return reject('unsupported_version',undefined,true);
  // World draw and combined profile are career-level selectors, never physical replay inputs.
  if ([r,r.setup].some(v=>Object.hasOwn(v,'worldDrawV1')||Object.hasOwn(v,'unifiedPremiumTestV1')))return reject('unsupported_version',undefined,true);
  if (hasShotSkillMark(r) || hasShotSkillMark(r.setup) && (r.setup.shotSkillV1 !== 1 || !hasCourtLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasChargeLawMark(r) || hasChargeLawMark(r.setup) && (r.setup.chargeLawV1 !== 1 || !hasShotSkillMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasPlaceLawMark(r) || hasPlaceLawMark(r.setup) && (r.setup.placeLawV1 !== 1 || !hasChargeLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasStepLawMark(r) || hasStepLawMark(r.setup) && (r.setup.stepLawV1 !== 1 || !hasPlaceLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasRallyLawMark(r) || hasRallyLawMark(r.setup) && (r.setup.rallyLawV1 !== 1 || !hasTitleEaseMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasTitleEaseMark(r) || hasTitleEaseMark(r.setup) && (r.setup.titleEaseV1 !== 1 || !hasStepLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasCallMark(r) || hasCallMark(r.setup) && !admittedCallPair(r.setup)) return reject('unsupported_version',undefined,true);
  if (Object.hasOwn(r.setup,'roadFoeV1') && !admittedRoadFoe(r.setup)) return reject('unsupported_version',undefined,true);
  if (hasGroundMark(r) || hasGroundMark(r.setup) && (!isGround(r.setup.groundV1) || !hasStepLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasWholeCourtMark(r) || hasWholeCourtMark(r.setup) && (!isWholeCourt(r.setup) || !hasPlaceLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (Object.hasOwn(r,'gearEnduranceV1') || Object.hasOwn(r,'gearEnduranceV2') || Object.hasOwn(r,'highCourtV1') || Object.hasOwn(r,'equipmentBalanceV1') || hasKitLawMark(r) || hasKitLawMark(r.setup) && (!validKitLaw(r.setup.kitLawV1) || !hasShotSkillMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasDepthLawMark(r) || hasDepthLawMark(r.setup) && (!validDepthLaw(r.setup.depthLawV1) || !hasKitLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasPartnerMannerMark(r) || hasPartnerMannerMark(r.setup) && (r.setup.partnerMannerV1 !== 1 || !hasCourtLawMark(r.setup))) return reject('unsupported_version',undefined,true);
  if (hasCourtLawMark(r) || hasCourtLawMark(r.setup) && (!isCourtLaw(r.setup.courtLawV1) || r.setup.courtLawV1 === 2 && !r.setup.champion || r.scale !== CONVERGENCE_SCALE || leg !== undefined)) return reject('unsupported_version',undefined,true);
  if (Object.hasOwn(r,'comparableEconomyV1')||Object.hasOwn(r,'comparableRatingV1')||Object.hasOwn(r,'comparableRankedV1')||!validComparableCourt(r.setup,true)||Object.hasOwn(r,'worldLadderSportV1')||!validWorldLadderSportMark(r.setup,true)||Object.hasOwn(r,'worldLadderV1')||Object.hasOwn(r,'roadFoeV1')||Object.hasOwn(r,'athleteIntegrationV1')||Object.hasOwn(r,'skillWebV1')||Object.hasOwn(r,'thirdPairV1')||Object.hasOwn(r,'rarityOverlapV1')||Object.hasOwn(r,'racketRolesV1')||Object.hasOwn(r,'manualServiceCareerV1')||hasPartnerGrowthMark(r)||hasWorldCourtMark(r)||hasRankedCupMark(r)||hasRankedEventMark(r)||Object.hasOwn(r,'primeRecoveryV1')||Object.hasOwn(r,'primeSportV1')||Object.hasOwn(r,'primeFormV1')||Object.hasOwn(r,'premiumMasteryJourneyV1')||Object.hasOwn(r,'equipmentJourneyV1')||hasPremiumJourneyMark(r)||hasClubRevisitMark(r) || Object.hasOwn(r,'economyPilotV1') || (Object.hasOwn(r,'unifiedAlphaV1') || Object.hasOwn(r,'unifiedKitV1')) || hasTechniqueLoadoutV1(r) || hasFlatDrivePilotMark(r) || hasA633CareerMark(r) || hasStaminaCareerMark(r) || !validStaminaCareerSetup(r.setup,r.scale)) return reject('unsupported_version',undefined,true);
  const techniquesPilot = hasTechniqueLoadoutV1(r.setup);
  const flatDrivePilot = r.setup.flatDrivePilotV1 === 1;
  const revisit=hasClubRevisitMark(r.setup);
  const sportingJourney=r.setup.premiumJourneyV1===2;
  const visionJourney=r.setup.premiumJourneyV1===3;
  const manualService=isManualServiceCareerSetup(r.setup);
  if((r.kernelVersion===D23_MANUAL_SERVICE_CAREER_KERNEL||r.kernelVersion===D23_SERVICE_FENCE_CAREER_KERNEL||r.kernelVersion===D23_SERVICE_RULES_CAREER_KERNEL||r.kernelVersion===D23_MANUAL_GLASS_CAREER_KERNEL||r.kernelVersion===D23_MANUAL_CATALOGUE_CAREER_KERNEL||r.kernelVersion===D23_SPORTING_CHOICE_CAREER_KERNEL||r.kernelVersion===SKILL_WEB_CAREER_KERNEL||r.kernelVersion===ATHLETE_INTEGRATION_KERNEL||r.kernelVersion===WORLD_LADDER_ORDINARY_KERNEL||r.kernelVersion===WORLD_LADDER_SPORT_KERNEL||r.kernelVersion===COMPARABLE_RATING_KERNEL)!==manualService||manualService&&r.setup.primeSportV1!==3)return reject('kernel_mismatch');
  if((r.kernelVersion===COMPARABLE_RATING_KERNEL)!==(r.setup.comparableRatingV1===1)||(r.kernelVersion===WORLD_LADDER_SPORT_KERNEL)!==(r.setup.worldLadderSportV1===1)||(r.kernelVersion===WORLD_LADDER_ORDINARY_KERNEL)!==(r.setup.worldLadderV1===1&&r.setup.worldLadderSportV1!==1&&r.setup.comparableRatingV1!==1)||(r.kernelVersion===ATHLETE_INTEGRATION_KERNEL||r.kernelVersion===WORLD_LADDER_ORDINARY_KERNEL||r.kernelVersion===WORLD_LADDER_SPORT_KERNEL||r.kernelVersion===COMPARABLE_RATING_KERNEL)!==Object.hasOwn(r.setup,'athleteIntegrationV1')||(r.kernelVersion===SKILL_WEB_CAREER_KERNEL||r.kernelVersion===ATHLETE_INTEGRATION_KERNEL||r.kernelVersion===WORLD_LADDER_ORDINARY_KERNEL||r.kernelVersion===WORLD_LADDER_SPORT_KERNEL||r.kernelVersion===COMPARABLE_RATING_KERNEL)!==Object.hasOwn(r.setup,'skillWebV1'))return reject('kernel_mismatch');
  const prime=r.setup.primeSportV1===1,primePhysical=r.setup.primeSportV1===2,primeEndurance=r.setup.primeSportV1===3,ranked=!manualService&&hasRankedEventMark(r.setup),cup=!manualService&&hasRankedCupMark(r.setup),regional=r.setup.rankedCupEventV1?.format==='cup-regional-v1',national=r.setup.rankedCupEventV1?.format==='cup-national-v1',worldCup=r.setup.rankedCupEventV1?.format==='cup-world-v1';
  const masteryJourney=r.setup.premiumMasteryJourneyV1===1;
  const journey=r.setup.premiumJourneyV1===1;
  const a633V2 = r.setup.a633CareerV1 === 2;
  const a633Career = r.setup.a633CareerV1 === 1 || a633V2;
  const staminaCareer = r.setup.staminaCareerV1 === 1;
  const combined = r.setup.heroMasteryV1 === 3;
  const mastered = r.setup.heroMasteryV1 === 4;
  const depthPilot = r.setup.heroMasteryV1 === INTEGRATED_RPG_V5;
  const safeTiers = r.setup.heroMasteryV1 === 5;
  const integrated = r.setup.heroMasteryV1 === 2;
  const hero = r.setup.heroMasteryV1 === 1;
  const rival = hasOpponentPolicyMark(r.setup) && !integrated && !combined && !mastered && !safeTiers && !depthPilot;
  const unifiedAlpha = r.setup.unifiedAlphaV1===1;
  if ((r.kernelVersion === D23_UNIFIED_A633_V2_KERNEL) !== (unifiedAlpha && a633V2&&!sportingJourney&&!visionJourney) || (r.kernelVersion===D23_VISION_JOURNEY_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&!prime&&!primePhysical&&!primeEndurance) || (r.kernelVersion===D23_VISION_PRIME_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&prime) || (r.kernelVersion===D23_VISION_PRIME_ENDURANCE_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&primeEndurance&&!ranked&&!cup&&!manualService) || (r.kernelVersion===D23_VISION_RANKED_EVENT_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&primeEndurance&&ranked&&!cup) || (r.kernelVersion===D23_VISION_RANKED_CUP_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&primeEndurance&&cup&&!ranked&&!regional&&!national&&!worldCup) || (r.kernelVersion===D23_VISION_RANKED_REGIONAL_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&primeEndurance&&cup&&!ranked&&regional) || (r.kernelVersion===D23_VISION_RANKED_NATIONAL_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&primeEndurance&&cup&&!ranked&&national) || (r.kernelVersion===D23_VISION_RANKED_WORLD_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&primeEndurance&&cup&&!ranked&&worldCup) || (r.kernelVersion===D23_VISION_PRIME_PHYSICAL_KERNEL)!==(unifiedAlpha&&a633V2&&visionJourney&&!masteryJourney&&primePhysical) || (r.kernelVersion===D23_PREMIUM_SPORTING_JOURNEY_KERNEL)!==(unifiedAlpha&&a633V2&&sportingJourney&&!masteryJourney) || (r.kernelVersion===D23_PREMIUM_MASTERY_JOURNEY_KERNEL)!==(unifiedAlpha&&a633V2&&masteryJourney) || (r.kernelVersion === D23_UNIFIED_A633_KERNEL) !== (unifiedAlpha && a633Career && !a633V2) || (r.kernelVersion===D23_PREMIUM_JOURNEY_REVISIT_KERNEL)!==(unifiedAlpha&&revisit&&journey)||(r.kernelVersion===D23_CLUB_REVISIT_KERNEL)!==(unifiedAlpha&&revisit&&!journey&&!sportingJourney&&!visionJourney) || (r.kernelVersion === D23_UNIFIED_ALPHA_KERNEL) !== (unifiedAlpha && !a633Career&&!revisit) ||
      (r.kernelVersion === D23_TECHNIQUES_CAREER_KERNEL) !== (techniquesPilot && !unifiedAlpha) || (r.kernelVersion === D23_FLAT_DRIVE_CAREER_KERNEL) !== flatDrivePilot || (r.kernelVersion === D23_A633_CAREER_KERNEL) !== (a633Career && !unifiedAlpha) || (r.kernelVersion === D23_STAMINA_CAREER_KERNEL) !== (staminaCareer && !a633Career && !flatDrivePilot && !techniquesPilot) || (r.kernelVersion === D23_RPG_KERNEL_V5) !== (depthPilot && !staminaCareer) || (r.kernelVersion === D23_RPG_KERNEL_V4) !== safeTiers || (r.kernelVersion === D23_RPG_KERNEL_V3) !== mastered ||
      (r.kernelVersion === D23_RPG_KERNEL_V2) !== combined ||
      (r.kernelVersion === D23_RPG_KERNEL_V1) !== integrated ||
      (r.kernelVersion === HERO_MASTERY_KERNEL_V1) !== hero ||
      (r.kernelVersion === D23_RIVAL_PLACEMENT_KERNEL_V1) !== rival ||
      (r.kernelVersion === SIDE_KERNEL) !== (!depthPilot && !safeTiers && !mastered && !combined && !integrated && !hero && !rival && side !== undefined)) return reject('kernel_mismatch');
  const binding = manualService?serviceKernel(r.setup):unifiedAlpha ? (masteryJourney?D23_PREMIUM_MASTERY_JOURNEY_KERNEL:visionJourney?(worldCup?D23_VISION_RANKED_WORLD_KERNEL:national?D23_VISION_RANKED_NATIONAL_KERNEL:regional?D23_VISION_RANKED_REGIONAL_KERNEL:cup?D23_VISION_RANKED_CUP_KERNEL:ranked?D23_VISION_RANKED_EVENT_KERNEL:primeEndurance?D23_VISION_PRIME_ENDURANCE_KERNEL:primePhysical?D23_VISION_PRIME_PHYSICAL_KERNEL:prime?D23_VISION_PRIME_KERNEL:D23_VISION_JOURNEY_KERNEL):sportingJourney?D23_PREMIUM_SPORTING_JOURNEY_KERNEL:journey?D23_PREMIUM_JOURNEY_REVISIT_KERNEL:revisit?D23_CLUB_REVISIT_KERNEL:a633V2 ? D23_UNIFIED_A633_V2_KERNEL : a633Career ? D23_UNIFIED_A633_KERNEL : D23_UNIFIED_ALPHA_KERNEL) : techniquesPilot ? D23_TECHNIQUES_CAREER_KERNEL : flatDrivePilot ? D23_FLAT_DRIVE_CAREER_KERNEL : a633Career ? D23_A633_CAREER_KERNEL : staminaCareer ? D23_STAMINA_CAREER_KERNEL : depthPilot ? D23_RPG_KERNEL_V5 : safeTiers ? D23_RPG_KERNEL_V4 : mastered ? D23_RPG_KERNEL_V3 : combined ? D23_RPG_KERNEL_V2 : integrated ? D23_RPG_KERNEL_V1 : hero ? HERO_MASTERY_KERNEL_V1 : rival ? D23_RIVAL_PLACEMENT_KERNEL_V1 : side ? SIDE_KERNEL : BOUND_KERNELS.get(r.scale);
  if (binding ? r.kernelVersion !== binding : [...BOUND_KERNELS.values()].includes(r.kernelVersion)) return reject('kernel_mismatch');
  if (!replayerFor(r.kernelVersion)) return reject('kernel_mismatch', undefined, true);
  // An unknown limits policy is kept (recoverable), never reinterpreted under another policy's ceilings.
  const lim = limitsOf(r.limits ?? 'live-limits-2');
  if (!lim) return reject('unsupported_version', undefined, true);
  if (r.attempts.length === 0 || r.attempts.length > lim.maxAttempts) return reject('limits');
  if (!attemptsWithinBudget(r.attempts, isPhysicalScale(r.scale), lim)) return reject('limits');
  if (r.scale === CONTEXTUAL_SCALE) {
    try { setupBuilds(r.setup, r.scale); } catch { return reject('schema'); }
  }
  if (setupDigestOf(r.setup, r.scale) !== r.setupDigest) return reject('setup_digest');
  if (r.slot !== r.setup.seed) return reject('slot');
  if (matchIdOf(r.setupDigest, r.attempts, r.outcome, r.changeover) !== r.matchId) return reject('match_id');
  if (digestOf(r.outcome) !== r.outcomeDigest) return reject('outcome_digest');
  return r;
}

/** Preflight the whole attempt list before doing any replay work, including checkpoint restore. */
export function attemptsWithinBudget(attempts: readonly unknown[], allowRacket = false, lim: ResourceLimits = LIMITS): boolean {
  if (attempts.length > lim.maxAttempts) return false;
  let inputs = 0;
  let ticks = 0;
  for (const a of attempts) {
    const x = a as Partial<AttemptRecord>;
    if (!isObj(a) || !Array.isArray(x.inputs) || !Number.isInteger(x.ticks) || x.ticks! < 1 || x.ticks! > lim.maxTicksPerAttempt || x.inputs.length > lim.maxInputsPerAttempt) return false;
    if (Object.hasOwn(x,'unifiedStaminaV1') || hasStaminaCareerMark(x)) return false;
    if (!allowRacket && x.inputs.some(input => isObj(input) && 'racket' in input)) return false;
    inputs += x.inputs.length;
    ticks += x.ticks!;
    if (inputs > lim.maxInputsTotal || ticks > lim.maxTicksTotal) return false;
  }
  return true;
}

/**
 * Full verification by deterministic replay. Compares OUTCOMES, never event-level floats: JSC and V8 produce different
 * float event logs for the same point but identical outcomes, so event hashes are not a valid cross-engine check.
 * What this proves: the record is a legal, internally consistent set under the kernel rules for this setup and seeds.
 * What it cannot prove: that inputs came from a human rather than a bot (local single-player save).
 */
export function verifyLiveRecord(raw: unknown, now: () => number = () => Date.now()): VerifyResult {
  return verifyRecord(raw, now);
}

export type ReviewPairPose = Readonly<{
  alex: Readonly<{x: number; z: number}>;
  mateo: Readonly<{x: number; z: number}>;
}>;

// Opt in from the opened Result only. Freeze the inputs of each verified scored
// point (not each attempt), then replay just the selected contact ticks using
// exactly the same kernel/setup as verification, including stamina/changeover.
// These coordinates are presentation, not new settlement evidence.
export type RecordedRallyInput = Omit<Parameters<Replayer>[0], 'inspectTick'>;

/** Read-only presentation of a previously verified recorded attempt. Never constructs or settles a set. */
export function observeRecordedRally(kernel: string, input: RecordedRallyInput, inspectTick: NonNullable<Parameters<Replayer>[0]['inspectTick']>) {
  return replayerFor(kernel)?.({ ...input, inspectTick });
}

export function reviewLiveRecord(raw: unknown, captureScoreBefore = false) {
  const openings = captureScoreBefore ? new Map<number, ReturnType<typeof liveSetStatus>>() : undefined;
  const inputs: Parameters<Replayer>[0][] = [];
  const result = verifyRecord(raw, Date.now, inputs, openings);
  if (!result.ok) return result;
  const record = raw as LiveMatchRecord;
  const replay = replayerFor(record.kernelVersion)!;
  return { ...result,
    // Optional transient scoreboard from the canonical verifier, before the scored serve (not the post-point score).
    opening(scoredPoint:number) { return openings?.get(scoredPoint); },
    // Same per-point inputs, including the exact changeover plan, stamina and builds, as the verifier.
    rallyInput(scoredPoint: number): RecordedRallyInput | undefined {
      return Number.isSafeInteger(scoredPoint) ? inputs[scoredPoint] : undefined;
    },
    pairAt(scoredPoint: number, ticks: readonly number[]): ReadonlyMap<number,ReviewPairPose> {
    const poses = new Map<number,ReviewPairPose>();
    const input = inputs[scoredPoint];
    if (!input || !ticks.length || ticks.length > 12 ||
        ticks.some(tick => !Number.isSafeInteger(tick) || tick<1 || tick>input.ticks)) return poses;
    const wanted = new Set(ticks);
    replay({ ...input, ticks: Math.max(...ticks), inspectTick: point => {
      if (!wanted.has(point.tick)) return;
      const alex = point.athletes.find(actor => actor.id === 'alex');
      const mateo = point.athletes.find(actor => actor.id === 'mateo');
      if (alex && mateo) poses.set(point.tick, {alex:{x:alex.x,z:alex.z}, mateo:{x:mateo.x,z:mateo.z}});
    } });
    return poses;
  }};
}

function verifyRecord(raw: unknown, now: () => number, scoredInputs?: Parameters<Replayer>[0][], openings?:Map<number,ReturnType<typeof liveSetStatus>>): VerifyResult {
  const shaped = checkRecordShape(raw);
  if ('ok' in shaped) return shaped;
  const r = shaped;
  const t0 = now();
  const set = new LiveSet(firstServer(r.setup), matchFormat(r.setup));
  let lastSignature = -100;
  let legacyBuilds = r.scale === CONTEXTUAL_SCALE ? undefined : setupBuilds(r.setup, r.scale);
  const points: VerifiedPoint[] = [];
  const replay = replayerFor(r.kernelVersion)!;
  let stamina = r.setup.staminaCareerV1 === 1 ? fullStamina() : undefined;
  let styles = r.setup.styles;
  for (let i = 0; i < r.attempts.length; i += 1) {
    const a = r.attempts[i]!;
    if (set.winner) return reject('extra_attempts', i);
    if (i === r.changeover?.afterAttempt) {
      if (!firstChangeover(set)) return reject('schedule',i);
      styles = {...styles,near:styleForPlan(r.changeover.plan)};
      if (isCourtLaw(r.setup.courtLawV1)) legacyBuilds = setupBuilds({...r.setup,styles}, r.scale);
    }
    const expected = strip(set.next());
    if (expected.server !== a.spec.server || expected.attempt !== a.spec.attempt || expected.deuce !== a.spec.deuce) return reject('schedule', i);
    const builds = legacyBuilds ?? setupBuilds(r.setup, r.scale, set.history.length, lastSignature);
    const input: Parameters<Replayer>[0] = { version: RULES_VERSION, scenario: 'serve', seed: liveSeed(r.setup.seed, i), ticks: a.ticks + TICK_TOLERANCE, inputs: a.inputs as TickInput[],
      styles, builds, receiver: 'near', serve: expected,
      ...(r.setup.opponentPolicyV1 ? {opponentPolicyV1:r.setup.opponentPolicyV1} : {}), ...(stamina ? {unifiedStaminaV1:stamina} : {}) };
    const timer = new NetTimer(), luck: OwnLuck[] = [];
    const point = replay({ ...input, inspectTick: p => { if (!p.ready) timer.tick(p.athletes); if (p.lastOwnLuck && p.lastOwnLuck !== luck.at(-1)) luck.push(p.lastOwnLuck); } });
    if (!point.result) return reject('replay_unfinished', i);
    // Outcome-level check: engines may end the same point a few frames apart, so the end tick is verified within a tolerance, not exactly.
    if (Math.abs(point.tick - a.ticks) > TICK_TOLERANCE) return reject('tick_mismatch', i);
    if (r.scale === CONTEXTUAL_SCALE && point.events.some(e => e.kind === 'stroke' && e.contextual?.signature)) lastSignature = set.history.length;
    const opening = openings && liveSetStatus(set);
    const scored = set.record(point.result, point.hits);
    if (stamina) stamina = staminaAfterAttempt(point.athletes, Boolean(scored),r.setup.primeSportV1===3?{alex:r.setup.primeRecoveryV1}:undefined);
    if (scored) {
      if (opening) openings?.set(points.length, opening);
      points.push({ events: point.events, result: point.result, scoreAfter: set.scoreAfter(), net: timer.end(), luck });
      scoredInputs?.push(input);
    }
  }
  if (!set.winner) return reject('not_finished');
  const outcome: LiveOutcome = { winner: set.winner, finalScore: set.scoreAfter(), scoredPoints: set.history.length };
  if (digestOf(outcome) !== r.outcomeDigest || digestOf(outcome) !== digestOf(r.outcome)) return reject('outcome_mismatch');
  return { ok: true, outcome, points, objectives: readLiveObjectives(points, 'near'), replayMs: now() - t0 };
}

/** The only fields an existing reward path needs: nothing else about a live record may influence rewards. */
export function rewardInput(outcome: LiveOutcome): { winner: 'player_pair' | 'opponent_pair'; finalScore: MatchScoreState } {
  return { winner: outcome.winner === 'near' ? 'player_pair' : 'opponent_pair', finalScore: outcome.finalScore };
}
