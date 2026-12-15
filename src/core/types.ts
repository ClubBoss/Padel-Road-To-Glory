import type { TacticalFixtureDraft } from './match/localLeague';
import type { Sponsorship } from './progression/sponsorship';
import type { DevelopmentReceipt, DevelopmentRun } from './progression/developmentPrograms';
/**
 * Core domain types for Padel: Road to Glory (P00 Sports Foundation).
 * Pure TypeScript — zero React, Phaser, or browser runtime dependencies.
 */

import type { HomeId } from './progression/housing';
import type { PersonalProjectId } from './progression/personalProjects';
import type { PairHistory } from './world/pairHistory';
import type { CupProgress } from './match/regionalCup';
import type { ContractProgress } from './progression/seasonContracts';
import type { LeagueProgress } from './match/localLeague';

export const PRODUCT_ID = 'padel-road-to-glory' as const;
export const SAVE_SCHEMA_VERSION = 3;
export const MAX_OFFLINE_ELAPSED_MS = 8 * 60 * 60 * 1000; // 8 hours bounded offline cap
export const MAX_ACTIVITY_QUEUE_LENGTH = 2;

export type BackgroundId = 'cafe_runner' | 'club_intern' | 'weekend_recreational';

export type PrimaryAxisId = 'power' | 'agility' | 'control';

export type ReadinessId = 'energy' | 'nutrition' | 'morale' | 'fatigue';

export type SkillId =
  | 'court_technique'
  | 'power_hitting'
  | 'footwork_speed'
  | 'tactical_iq'
  | 'partner_sync'
  | 'conditioning';

export type ArchetypeId = 'power_attacker' | 'mobile_defender' | 'technical_controller';

export type CourtSide = 'left' | 'right';

export type EquipmentSlotId = 'racket' | 'bed' | 'training_gear' | 'desk' | 'decor';

export type ActivityCategory = 'work' | 'training' | 'rest' | 'food';

export type TrainingFocus = 'technical' | 'strength' | 'footwork';

export type ActivityLocation = 'home' | 'cafe' | 'street' | 'court' | 'gym' | 'park';

export type DeliveryStatus = 'ordered' | 'in_transit' | 'delivered' | 'installed' | 'cancelled';

export type FeatureId =
  | 'room_home'
  | 'work_and_needs'
  | 'training_drills'
  | 'pro_shop'
  | 'court_preview'
  | 'athlete_sheet'
  | 'partner_roster'
  | 'perks_loadout';

export interface DiscoveryState {
  unlockedIds: FeatureId[];
  seenIds: FeatureId[];
  guidanceSkipped: boolean;
  migratedFromLegacyV1?: boolean;
}

export interface PrimaryAxes {
  power: number;
  agility: number;
  control: number;
}

export interface ReadinessState {
  energy: number; // 0..100 (higher = fresher)
  nutrition: number; // 0..100 (higher = well-fueled)
  morale: number; // 0..100 (higher = upbeat)
  fatigue: number; // 0..100 (LOWER is better; muscular strain/soreness)
}

export interface SkillProgress {
  level: number;
  xp: number;
}

export type SkillsState = Record<SkillId, SkillProgress>;

export interface PerkMastery {
  level: number;
  xp: number;
}

export interface BuildLoadout {
  equippedPerkIds: string[];
  maxCapacity: number;
}

export interface LegacyLedgerProvenance {
  /** Exact validated pre-migration lifetime earnings (<= LEGACY_LEDGER_CAP_CENTS). */
  priorLifetimeEarnedCents: number;
  /** Exact matchSeq at migration; pre-migration clipped receipts must have seq <= this. */
  migratedAtMatchSeq: number;
  /** Exact txSeq at migration. */
  migratedAtTxSeq: number;
  /** Exact number of archive cases present at migration. */
  archiveCasesCount: number;
  /** Exact number of equipment cases present at migration. */
  equipmentCasesCount: number;
  /** Validated pre-migration clipped archive receipts: case index -> exact recorded cashCents. */
  clippedArchiveCases?: Record<number, number>;
  /** Validated pre-migration clipped equipment receipts: case id -> exact recorded cashCents. */
  clippedEquipmentCases?: Record<string, number>;
}

/**
 * Authoritative durable v2 infrastructure spend/refund tracker.
 * Stored outside `inc` so it survives `inc` corruption, rolling diagnostic quarantine eviction,
 * 200-ID `processedTxIds` eviction, and full save/reload round-trips.
 */
export interface IncRefundAuthority {
  /** Cumulative cents debited strictly by authoritative V0.2 buy/move actions (never unrelated spends). */
  spentCents: number;
  /** Cumulative cents already refunded by authoritative V0.2 salvage recoveries (monotonically nondecreasing). */
  refundedCents: number;
}

export interface EconomyLedger {
  cashCents: number; // integer cents, never negative
  committedCents: number; // reserved for future tournament entry / delivery holds
  protectedLivingCents: number; // Legacy save field. Has no effect on affordability.
  lifetimeEarnedCents: number;
  lifetimeSpentCents: number;
  processedTxIds: string[];
  /** Absent or 1 = legacy ($9.99M cap). 2 = expanded safe integer-cents ($90T technical envelope). */
  ledgerVersion?: 1 | 2;
  /** Immutable provenance checkpoint recorded only by explicit validated v1 -> v2 migration. */
  legacyProvenance?: LegacyLedgerProvenance;
  /** Durable v2 authority for provable unrefunded V0.2 infrastructure expenditures. */
  incAuthority?: IncRefundAuthority;
}

export interface ActiveActivity {
  instanceId: string;
  activityId: string;
  startedAtMs: number;
  endsAtMs: number;
  durationMs: number;
  discreteUnitsTotal: number;
  discreteUnitsSettled: number;
  /** Snapshotted at start so mid-activity upgrades never distort running work payouts. */
  rewardCentsTotal: number;
  /** Partner at activity start, so later selection cannot redirect earned chemistry. */
  partnerIdAtStart?: string;
  settled: boolean;
}

export interface QueuedActivityItem {
  queueItemId: string;
  activityId: string;
  queuedAtMs: number;
}

export interface DeliveryOrder {
  orderId: string;
  itemId: string;
  slot: EquipmentSlotId;
  priceCents: number;
  orderedAtMs: number;
  dispatchAtMs: number;
  arrivalAtMs: number;
  status: DeliveryStatus;
  autoEquipOnArrival: boolean;
  refunded: boolean;
}

export interface ActivityCompletionReceipt {
  receiptId: string;
  activityId: string;
  activityName: string;
  category: ActivityCategory;
  completedAtMs: number;
  completedUnits: number;
  totalUnits: number;
  wasPartial: boolean;
  cashEarnedCents: number;
  careerXpEarned: number;
  skillXpEarned: Partial<Record<SkillId, number>>;
  techniquePracticeEarned?: number;
  techniquePracticeGains?: Record<string, number>;
  reputationEarned: number;
  needsDelta: Partial<ReadinessState>;
  queuedNextActivityName?: string;
}

export interface StoppedQueueNotice {
  noticeId: string;
  activityId: string;
  activityName: string;
  reason: string;
  occurredAtMs: number;
}

export interface OfflineSummary {
  fromMs: number;
  toMs: number;
  cappedMs: number;
  wasCapped: boolean;
  activitiesCompleted: string[];
  deliveriesInstalled: string[];
  cashDeltaCents: number;
  careerXpDelta: number;
  developmentCompleted?: DevelopmentReceipt;
  sponsorCashCents?: number;
  stoppedQueueNotice?: StoppedQueueNotice;
}

export type LifeEventId = 'first_set' | 'first_season' | 'club_contacts' | 'life_balance' | 'bigger_stage' | 'career_identity';
export type LifeChoiceRecord = Partial<Record<LifeEventId, string>>;

export interface StoryProgress {
  /** Optional additive field: old saves have no recorded life decisions. */
  lifeChoices?: LifeChoiceRecord;
  contracts?: ContractProgress;
  cup?: CupProgress;
  pairHistory?: PairHistory;
  personalProject?: PersonalProjectId|null;
  home?: HomeId;
  /** Earned after completing the optional regional exchange. */
  coastalAcademyVisited?: true;
  /** Earned on completing the optional arena exchange; independent of a title. */
  championsArenaVisited?: true;
  coachIntroSeen: boolean;
  chapterIndex: number;
  claimedGoalIds: string[];
  completedWorkShifts: number;
  completedTrainingSessions: number;
  completedRecoverySessions: number;
  courtPreviewVisits: number;
}

export interface UserSettings {
  muted: boolean;
  reducedMotion: boolean;
  textScale: 'normal' | 'large';
}

export interface AthleteState {
  productId: typeof PRODUCT_ID;
  schemaVersion: number;
  saveRevision: number;
  createdAtMs: number;
  lastTickAtMs: number;
  careerStarted: boolean;
  athleteName: string;
  backgroundId: BackgroundId;
  preferredSide: CourtSide;
  selectedPartnerId: string;
  partnerChemistry: Record<string, number>; // 0..100 per partner
  careerLevel: number;
  careerXp: number;
  reputation: number;
  unspentAxisPoints: number;
  axes: PrimaryAxes;
  readiness: ReadinessState;
  skills: SkillsState;
  perkMastery: Record<string, PerkMastery>;
  loadout: BuildLoadout;
  economy: EconomyLedger;
  ownedItemIds: string[];
  equippedItems: Record<EquipmentSlotId, string>;
  deliveries: DeliveryOrder[];
  activeActivity: ActiveActivity | null;
  activityQueue: QueuedActivityItem[];
  lastActivityReceipt: ActivityCompletionReceipt | null;
  stoppedQueueNotice: StoppedQueueNotice | null;
  story: StoryProgress;
  discovery: DiscoveryState;
  settings: UserSettings;
  offlineSummary: OfflineSummary | null;
  sponsorship?: Sponsorship;
  tacticalFixture?: TacticalFixtureDraft;
  developmentRun?: DevelopmentRun;
  lastDevelopment?: DevelopmentReceipt;
  racketTuning?: Record<string, number>;
  rngCounter: number;
  league: LeagueProgress;
}

export interface SaveEnvelope {
  productId: typeof PRODUCT_ID;
  schemaVersion: number;
  saveRevision: number;
  savedAtMs: number;
  checksum: string;
  state: AthleteState;
}

// ---------------------------------------------------------------------------
// Catalog Definition Types
// ---------------------------------------------------------------------------

export interface BackgroundDef {
  id: BackgroundId;
  name: string;
  tagline: string;
  startingCashCents: number;
  axisBonuses: Partial<PrimaryAxes>;
  preferredSideDefault: CourtSide;
  startingPerkId: string;
  startingRacketId: string;
}

export interface ActivityDef {
  id: string;
  name: string;
  shortLabel: string;
  category: ActivityCategory;
  trainingFocus?: TrainingFocus;
  location: ActivityLocation;
  description: string;
  durationSec: number;
  discreteUnits: number;
  costCents: number;
  basePayCents: number;
  careerXp: number;
  reputationGain: number;
  readinessDelta: Partial<ReadinessState>;
  skillXp: Partial<Record<SkillId, number>>;
  primaryAxisBoostHint?: PrimaryAxisId;
  minEnergyRequired: number;
  maxFatigueAllowed?: number;
  requiredSkillLevel?: { skill: SkillId; level: number };
  requiredReputation?: number;
  requiredLeagueMatches?: number;
  zeroCashSafe: boolean;
}

export interface RacketSpecs {
  shape: 'round' | 'teardrop' | 'diamond';
  weightGrams: number;
  balance: 'low' | 'medium' | 'high';
  /** Pure trade-off modifiers (-15..+15). No universal Power Score or guaranteed win rate. */
  powerMod: number;
  controlMod: number;
  maneuverabilityMod: number;
  comfortMod: number;
  fatiguePerMatchMod: number; // negative = gentler on arm, positive = more demanding
  sweetSpotLabel: string;
  tradeoffSummary: string;
  visualStyle: 'starter' | 'light_control' | 'balanced_hybrid' | 'heavy_power';
}

export interface EquipmentModifiers {
  restRecoveryBonusPct?: number;
  trainingXpBonusPct?: number;
  workPayBonusPct?: number;
  fatigueReliefBonus?: number;
  moraleRecoveryBonus?: number;
  coachingReviewXp?: number;
}

export interface EquipmentItemDef {
  id: string;
  name: string;
  slot: EquipmentSlotId;
  tier: number;
  priceCents: number;
  deliveryDurationSec: number;
  dispatchWindowSec: number;
  description: string;
  effectSummary: string;
  racketSpecs?: RacketSpecs;
  modifiers: EquipmentModifiers;
  spriteKey: string;
  sharedVisualNote?: string;
}

export interface PerkDef {
  id: string;
  name: string;
  archetype: ArchetypeId;
  capacityCost: number;
  cooldownPoints: number;
  triggerContext: string;
  effectSummary: string;
  tradeoffSummary: string;
  counterplay: string;
  prerequisiteAxis?: { axis: PrimaryAxisId; value: number };
  prerequisiteSkill?: { skill: SkillId; level: number };
  prerequisitePerk?: { id: string; level: number };
}

export interface PartnerProfileDef {
  id: string;
  name: string;
  nickname: string;
  archetype: ArchetypeId;
  preferredSide: CourtSide;
  portraitKey: string;
  axes: PrimaryAxes;
  bio: string;
  strengths: string[];
  weaknesses: string[];
  synergyTip: string;
  availabilityNote: string;
  baseChemistry: number;
}

export interface ChapterGoalDef {
  id: string;
  title: string;
  description: string;
  pathTag: 'core' | 'training' | 'gear' | 'doubles';
  rewardCareerXp: number;
  rewardReputation: number;
  rewardAxisPoints: number;
  coachQuote: string;
}

export interface FieldNoteDef {
  id: string;
  title: string;
  tag: string;
  summary: string;
  takeaway: string;
}
