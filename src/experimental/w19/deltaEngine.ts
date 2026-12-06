/**
 * W19 — Variant Delta: Achievement-Driven Casual Incremental Sports RPG (Isolated Experimental Engine).
 *
 * Strictly isolated from canonical production saves and gameStore.
 * Uses the canonical padel match engine (`simulatePracticeMatch`) and atomic economy ledger
 * (`creditCash` / `debitCash`) so every match outcome, payout, and investment is real and deterministic.
 *
 * Core pillars synthesized from W19.A:
 * - H53/H54: Achievement-driven continuing sporting stipend with bounded online/offline vault cap + earnable Agent.
 * - H55/H56/H57/H65: Micro-investments (5 steps/level), bulk buy (1x/10x/Next/Max), bounded hybrid % gear bonuses,
 *   rare non-blocking class-promotion workshop timers, and Tier II renewal with ZERO prestige resets.
 * - H58/H59: Fable-inspired Unified Athlete XP spent on base stats or stat-gated specialization perks + free respec.
 * - H60/H61/H62/H63: Simple Cash + Unified XP + Achievements economy, zero punitive maintenance gates,
 *   and 3 calm parallel tracks (Continuing Stipend + Active Training w/ match pause-resume + Independent Project).
 * - H67/H69/H70/H71: Progressive feature disclosure, single-athlete opening -> Partner Board discovery,
 *   and lightweight skippable narrative chapter beats.
 */

import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { creditCash, createInitialLedger, debitCash } from '../../core/economy/ledger';
import { createInitialAthleteState } from '../../core/engine';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { AthleteState, BackgroundId, EconomyLedger, PrimaryAxes, PrimaryAxisId } from '../../core/types';

export type DeltaGearSlot = 'racket' | 'shoes';
export type DeltaRacketFamily = 'light_control' | 'balanced_hybrid' | 'heavy_power';
export type DeltaBuyMode = '1x' | '10x' | 'next' | 'max';
export type DeltaHomeId = 'spare_room' | 'rental' | 'loft';
export type DeltaPerkId = 'blazing_vibora' | 'glass_phantom' | 'maestro_chiquita' | 'tour_clutch';
export type DeltaTrainingFocus = PrimaryAxisId;

export interface DeltaRivalDef {
  readonly id: string;
  readonly index: number;
  readonly name: string;
  readonly title: string;
  readonly circuit: string;
  readonly isChampion: boolean;
  readonly axes: Readonly<PrimaryAxes>;
  readonly winPurseCents: number;
  readonly appearanceCents: number;
  readonly winXp: number;
  readonly lossXp: number;
  readonly unlocksContractIndex: number;
  readonly styleNote: string;
}

export interface DeltaContractTier {
  readonly index: number;
  readonly id: string;
  readonly title: string;
  readonly sponsorName: string;
  readonly centsPerHour: number;
  readonly requirementLabel: string;
}

export interface DeltaPerkDef {
  readonly id: DeltaPerkId;
  readonly name: string;
  readonly tagline: string;
  readonly signatureLabel: string;
  readonly signatureColor: string;
  readonly xpCost: number;
  readonly minBaseAxes: Partial<Readonly<PrimaryAxes>>;
  readonly matchBonus: Readonly<PrimaryAxes>;
  readonly synergyPlan: MatchPlan;
}

export interface DeltaRoomUpgradeDef {
  readonly id: string;
  readonly name: string;
  readonly homeRequired: DeltaHomeId;
  readonly costCents: number;
  readonly buildSec: number;
  readonly trainingXpBonusPct: number;
  readonly visualTag: string;
}

export interface DeltaNarrativeBeat {
  readonly id: string;
  readonly chapter: number;
  readonly title: string;
  readonly speaker: string;
  readonly portraitKey: string;
  readonly body: string;
  readonly rewardNote: string;
  readonly unlockConditionLabel: string;
}

export interface DeltaGearTrack {
  readonly slot: DeltaGearSlot;
  readonly tier: 1 | 2;
  readonly family: DeltaRacketFamily;
  readonly level: number; // 0..50 in Tier 1, 0..100 in Tier 2
  readonly microStep: number; // 0..4 (5 micro-steps complete 1 level)
  readonly pendingClassPromotion: {
    readonly targetClassLabel: string;
    readonly targetLevel: number;
    readonly startedAtMs: number;
    readonly endsAtMs: number;
  } | null;
}

export interface DeltaActiveProject {
  readonly kind: 'room_upgrade' | 'home_move';
  readonly targetId: string;
  readonly label: string;
  readonly startedAtMs: number;
  readonly endsAtMs: number;
}

export interface DeltaMatchReceipt {
  readonly seq: number;
  readonly rivalId: string;
  readonly rivalName: string;
  readonly isChampion: boolean;
  readonly won: boolean;
  readonly scoreLine: string;
  readonly cashCents: number;
  readonly xpEarned: number;
  readonly unlockedContractTitle?: string;
  readonly unlockedDiscovery?: string;
  readonly match: PracticeMatch;
}

export interface DeltaDiscoveryFlags {
  readonly trainingUnlocked: boolean;
  readonly partnerBoardUnlocked: boolean;
  readonly shoesUnlocked: boolean;
  readonly perkForgeUnlocked: boolean;
  readonly agentUnlocked: boolean;
  readonly tier2GearUnlocked: boolean;
  readonly renewableTourUnlocked: boolean;
}

export interface DeltaState {
  readonly createdAtMs: number;
  readonly nowMs: number;
  readonly athleteName: string;
  readonly backgroundId: BackgroundId;
  readonly ledger: EconomyLedger;
  readonly unifiedXp: number;
  readonly lifetimeXpEarned: number;
  readonly baseAxes: Readonly<PrimaryAxes>;
  readonly spentPerkIds: readonly DeltaPerkId[];
  readonly equippedPerkIds: readonly DeltaPerkId[];
  readonly gear: {
    readonly racket: DeltaGearTrack;
    readonly shoes: DeltaGearTrack;
  };
  readonly home: DeltaHomeId;
  readonly ownedRoomUpgradeIds: readonly string[];
  readonly activeProject: DeltaActiveProject | null;
  readonly contractIndex: number;
  readonly vaultedCashCents: number;
  readonly lastIncomeTickMs: number;
  readonly hasClubAgent: boolean;
  readonly trainingFocus: DeltaTrainingFocus;
  readonly trainingPausedForMatch: boolean;
  readonly trainingXpCarry: number;
  readonly partnerMode: 'pickup' | 'signed';
  readonly signedPartnerId: string | null;
  readonly partnerChemistry: Readonly<Record<string, number>>;
  readonly unlockedRivalIndex: number;
  readonly defeatedRivalIds: readonly string[];
  readonly renewableSeason: number;
  readonly renewableSeasonWins: number;
  readonly matchSeq: number;
  readonly totalWins: number;
  readonly totalLosses: number;
  readonly matchForm: 'peak' | 'ready' | 'warmed';
  readonly discovery: DeltaDiscoveryFlags;
  readonly seenBeatIds: readonly string[];
  readonly activeBeatId: string | null;
  readonly useWorkshopTimers: boolean;
  readonly lastReceipt: DeltaMatchReceipt | null;
  readonly recentLog: readonly string[];
}

export const MICRO_STEPS_PER_LEVEL = 5;
export const BASE_VAULT_HOURS = 4;
export const AGENT_VAULT_HOURS = 8;

export const DELTA_CONTRACTS: readonly DeltaContractTier[] = [
  {
    index: 0,
    id: 'municipal_grant',
    title: 'Municipal Youth Grant',
    sponsorName: 'Barrio Padel Trust',
    centsPerHour: 3_600, // $36/hr
    requirementLabel: 'Starter amateur backing',
  },
  {
    index: 1,
    id: 'club_stipend',
    title: 'Club Academy Stipend',
    sponsorName: 'Solana Club Academy',
    centsPerHour: 9_000, // $90/hr
    requirementLabel: 'Defeat Mia & Leo',
  },
  {
    index: 2,
    id: 'local_pro',
    title: 'Local Pro Contract',
    sponsorName: 'Brisa Sporting Goods',
    centsPerHour: 21_000, // $210/hr
    requirementLabel: 'Defeat Inez & Dani (Local Champ)',
  },
  {
    index: 3,
    id: 'regional_retainer',
    title: 'Regional Tour Retainer',
    sponsorName: 'Costa Clay Circuit',
    centsPerHour: 48_000, // $480/hr
    requirementLabel: 'Defeat Mara & Elias',
  },
  {
    index: 4,
    id: 'coastal_sponsor',
    title: 'Coastal Brand Sponsorship',
    sponsorName: 'Viento Carbon Lab',
    centsPerHour: 110_000, // $1,100/hr
    requirementLabel: 'Defeat Alba & Nico (Regional Champ)',
  },
  {
    index: 5,
    id: 'champions_contract',
    title: 'Champions Tour Contract',
    sponsorName: 'Iberia Padel Premier',
    centsPerHour: 260_000, // $2,600/hr
    requirementLabel: 'Defeat Iris & Rafael (National Champ)',
  },
  {
    index: 6,
    id: 'tour_legend_retainer',
    title: 'Tour Legend Retainer',
    sponsorName: 'World Padel Guild',
    centsPerHour: 540_000, // $5,400/hr (+ renewable season trophies)
    requirementLabel: 'Defeat Hana & Marco (Tour Masters)',
  },
];

export const DELTA_RIVALS: readonly DeltaRivalDef[] = [
  {
    id: 'rival_mia_leo',
    index: 0,
    name: 'Mia & Leo',
    title: 'Club Regulars',
    circuit: 'Municipal Club',
    isChampion: false,
    axes: { power: 5, agility: 5, control: 5 },
    winPurseCents: 2_800,
    appearanceCents: 900,
    winXp: 55,
    lossXp: 24,
    unlocksContractIndex: 1,
    styleNote: 'Balanced club openers. First step to your Academy Stipend and Partner Board.',
  },
  {
    id: 'rival_nora_sam',
    index: 1,
    name: 'Nora & Sam',
    title: 'Glass Retrievers',
    circuit: 'Municipal Club',
    isChampion: false,
    axes: { power: 6, agility: 8, control: 7 },
    winPurseCents: 4_800,
    appearanceCents: 1_400,
    winXp: 80,
    lossXp: 32,
    unlocksContractIndex: 1,
    styleNote: 'Relentless back-wall returns. Unlocks Court Shoes & Perk Forge.',
  },
  {
    id: 'rival_inez_dani',
    index: 2,
    name: 'Inez & Dani',
    title: 'Municipal Champions',
    circuit: 'Municipal Club',
    isChampion: true,
    axes: { power: 10, agility: 8, control: 9 },
    winPurseCents: 11_000,
    appearanceCents: 2_600,
    winXp: 145,
    lossXp: 52,
    unlocksContractIndex: 2,
    styleNote: 'Heavy net crushers. Winning unlocks Local Pro Contract ($210/hr) & Club Agent.',
  },
  {
    id: 'rival_mara_elias',
    index: 3,
    name: 'Mara & Elias',
    title: 'Wall Tacticians',
    circuit: 'Regional Clay',
    isChampion: false,
    axes: { power: 11, agility: 13, control: 12 },
    winPurseCents: 18_500,
    appearanceCents: 4_500,
    winXp: 210,
    lossXp: 75,
    unlocksContractIndex: 3,
    styleNote: 'Deep chiquita tacticians guarding the Regional Tour Retainer ($480/hr).',
  },
  {
    id: 'rival_alba_nico',
    index: 4,
    name: 'Alba & Nico',
    title: 'Regional Champions',
    circuit: 'Regional Clay',
    isChampion: true,
    axes: { power: 16, agility: 14, control: 15 },
    winPurseCents: 38_000,
    appearanceCents: 8_500,
    winXp: 340,
    lossXp: 115,
    unlocksContractIndex: 4,
    styleNote: 'Tour-pace overhead kings. Unlocks Coastal Sponsorship ($1,100/hr) & Tier II Carbon Gear.',
  },
  {
    id: 'rival_iris_rafael',
    index: 5,
    name: 'Iris & Rafael',
    title: 'National Finalists',
    circuit: 'Champions Arena',
    isChampion: true,
    axes: { power: 22, agility: 20, control: 21 },
    winPurseCents: 82_000,
    appearanceCents: 18_000,
    winXp: 540,
    lossXp: 175,
    unlocksContractIndex: 5,
    styleNote: 'Blistering tour precision. Unlocks Champions Tour Contract ($2,600/hr).',
  },
  {
    id: 'rival_hana_marco',
    index: 6,
    name: 'Hana & Marco',
    title: 'Masters Cup Champions',
    circuit: 'World Masters',
    isChampion: true,
    axes: { power: 28, agility: 26, control: 27 },
    winPurseCents: 165_000,
    appearanceCents: 35_000,
    winXp: 820,
    lossXp: 260,
    unlocksContractIndex: 6,
    styleNote: 'Apex doubles duo. Unlocks Tour Legend Retainer ($5,400/hr) & Renewable Masters Seasons.',
  },
];

export const DELTA_PERKS: readonly DeltaPerkDef[] = [
  {
    id: 'blazing_vibora',
    name: 'Blazing Víbora',
    tagline: 'Heavy sliced overheads punish short lobs with fiery smash accents.',
    signatureLabel: 'Crimson Smash Trail',
    signatureColor: '#E66760',
    xpCost: 110,
    minBaseAxes: { power: 7, control: 5 },
    matchBonus: { power: 3, agility: 0, control: 1 },
    synergyPlan: 'net_pressure',
  },
  {
    id: 'glass_phantom',
    name: 'Glass Phantom',
    tagline: 'Anticipates back-glass rebounds with crisp turquoise footwork trails.',
    signatureLabel: 'Cyan Footwork Trail',
    signatureColor: '#56C8D8',
    xpCost: 110,
    minBaseAxes: { agility: 7, control: 5 },
    matchBonus: { power: 0, agility: 3, control: 1 },
    synergyPlan: 'patient_defense',
  },
  {
    id: 'maestro_chiquita',
    name: 'Maestro Chiquita',
    tagline: 'Pinpoint low lobs and soft feet-level drops cut unforced errors.',
    signatureLabel: 'Emerald Precision Arc',
    signatureColor: '#5CD69C',
    xpCost: 110,
    minBaseAxes: { control: 7, agility: 5 },
    matchBonus: { power: 1, agility: 0, control: 3 },
    synergyPlan: 'balanced',
  },
  {
    id: 'tour_clutch',
    name: 'Tour Clutch',
    tagline: 'Hybrid all-court composure that elevates every stat in decisive games.',
    signatureLabel: 'Golden Rally Aura',
    signatureColor: '#F4C87A',
    xpCost: 165,
    minBaseAxes: { power: 6, agility: 6, control: 6 },
    matchBonus: { power: 2, agility: 2, control: 2 },
    synergyPlan: 'balanced',
  },
];

export const DELTA_ROOM_UPGRADES: readonly DeltaRoomUpgradeDef[] = [
  {
    id: 'room_rebound_wall',
    name: 'Compact Rebound Board',
    homeRequired: 'spare_room',
    costCents: 6_500,
    buildSec: 20,
    trainingXpBonusPct: 12,
    visualTag: 'Mounted volley target',
  },
  {
    id: 'room_recovery_bed',
    name: 'Orthopedic Recovery Bed',
    homeRequired: 'spare_room',
    costCents: 14_000,
    buildSec: 30,
    trainingXpBonusPct: 14,
    visualTag: 'Crisp athlete bedding',
  },
  {
    id: 'room_video_desk',
    name: 'Match-Film Tactics Desk',
    homeRequired: 'rental',
    costCents: 42_000,
    buildSec: 45,
    trainingXpBonusPct: 18,
    visualTag: 'Dual-monitor rally board',
  },
  {
    id: 'room_trophy_rack',
    name: 'Oak Trophy & Racket Wall',
    homeRequired: 'rental',
    costCents: 95_000,
    buildSec: 60,
    trainingXpBonusPct: 20,
    visualTag: 'Illuminated gear gallery',
  },
  {
    id: 'room_loft_gym',
    name: 'Private Loft Plyo Corner',
    homeRequired: 'loft',
    costCents: 260_000,
    buildSec: 90,
    trainingXpBonusPct: 28,
    visualTag: 'Sunlit agility & strength rig',
  },
  {
    id: 'room_loft_lounge',
    name: 'Championship Study & Terrace',
    homeRequired: 'loft',
    costCents: 680_000,
    buildSec: 120,
    trainingXpBonusPct: 35,
    visualTag: 'Panoramic coastal trophy suite',
  },
];

export const DELTA_HOME_TIERS: readonly {
  readonly id: DeltaHomeId;
  readonly name: string;
  readonly subtitle: string;
  readonly assetUrl: string;
  readonly costCents: number;
  readonly requiredRivalId: string | null;
  readonly trainingBonusPct: number;
}[] = [
  {
    id: 'spare_room',
    name: 'Modest Spare Room',
    subtitle: 'Cramped starter room above the neighborhood bakery',
    assetUrl: '/assets/w17/spare_room.webp',
    costCents: 0,
    requiredRivalId: null,
    trainingBonusPct: 0,
  },
  {
    id: 'rental',
    name: 'Club-District Flat',
    subtitle: 'Bright shared apartment two blocks from the clay courts',
    assetUrl: '/assets/w17/rental.webp',
    costCents: 45_000,
    requiredRivalId: 'rival_inez_dani',
    trainingBonusPct: 20,
  },
  {
    id: 'loft',
    name: 'Sunlit Athlete Loft',
    subtitle: 'Personal coastal residence with trophy terrace & recovery studio',
    assetUrl: '/assets/w07/home.webp',
    costCents: 240_000,
    requiredRivalId: 'rival_alba_nico',
    trainingBonusPct: 45,
  },
];

export const DELTA_NARRATIVE_BEATS: readonly DeltaNarrativeBeat[] = [
  {
    id: 'beat_cracked_grip',
    chapter: 1,
    title: 'The Signature Inside the Grip',
    speaker: 'Coach Rosa',
    portraitKey: 'coach_rosa',
    body: 'Rosa pulls a scuffed fiberglass racket from the club bin: "Someone left this after the 2016 coastal final. Re-wrap it, beat Mia & Leo, and I will put your name on the Academy stipend list."',
    rewardNote: 'Goal: Defeat Mia & Leo to unlock $90/hr Club Stipend & Partner Board.',
    unlockConditionLabel: 'Career opening',
  },
  {
    id: 'beat_corkboard_notice',
    chapter: 2,
    title: 'Notice on the Corkboard',
    speaker: 'Coach Rosa',
    portraitKey: 'coach_rosa',
    body: 'Your upset over Mia & Leo turned heads at the clubhouse. Rosa pins a fresh stipend check and points to the partner corkboard: "Pickup games only take you so far. Pick a real teammate."',
    rewardNote: 'Unlocked: $90/hr Club Stipend, Parallel Training Focus & Partner Discovery!',
    unlockConditionLabel: 'Defeat Mia & Leo',
  },
  {
    id: 'beat_perk_and_shoes',
    chapter: 3,
    title: 'Footwork That Talks',
    speaker: 'Mateo Vega',
    portraitKey: 'partner_mateo',
    body: '"Nora & Sam live off the back glass, and you still broke them," Mateo grins, tossing over court-shoe swatches. "Shape your own signature weapon before Inez & Dani try to bully the net."',
    rewardNote: 'Unlocked: Court Shoes Equipment Track & Fable-Style Perk Forge!',
    unlockConditionLabel: 'Defeat Nora & Sam',
  },
  {
    id: 'beat_local_champion',
    chapter: 4,
    title: 'The Name on the Grip',
    speaker: 'Coach Rosa',
    portraitKey: 'coach_rosa',
    body: 'Holding the Municipal Cup, you finally peel the old overgrip: "R. Morales — 2016." Rosa smiles quietly: "My knee went before Regionals. Take my agent Elena — she will hold 8 hours of your retainers while you climb."',
    rewardNote: 'Unlocked: $210/hr Local Pro Contract, Club Agent (8h Vault) & Club-District Flat!',
    unlockConditionLabel: 'Defeat Inez & Dani',
  },
  {
    id: 'beat_tier2_carbon',
    chapter: 5,
    title: 'Carbon Lab Invitation',
    speaker: 'Coach Rosa',
    portraitKey: 'coach_rosa',
    body: 'Alba & Nico salute you across the net. Viento Carbon Lab opens their Tier II workshop — a brand-new pro carbon frame line built around every stat and achievement you already earned.',
    rewardNote: 'Unlocked: $1,100/hr Coastal Sponsorship, Sunlit Loft & Tier II Carbon Gear!',
    unlockConditionLabel: 'Defeat Alba & Nico',
  },
];

export interface GearClassInfo {
  readonly label: string;
  readonly tierLabel: string;
  readonly nextMilestoneLevel: number | null;
  readonly nextClassLabel: string | null;
  readonly workshopDurationSec: number;
}

const TIER1_MILESTONES: readonly { level: number; label: string; timerSec: number }[] = [
  { level: 0, label: 'Amateur', timerSec: 0 },
  { level: 5, label: 'Club', timerSec: 15 },
  { level: 10, label: 'Regional', timerSec: 30 },
  { level: 25, label: 'Pro', timerSec: 60 },
  { level: 50, label: 'Master', timerSec: 90 },
];

const TIER2_MILESTONES: readonly { level: number; label: string; timerSec: number }[] = [
  { level: 0, label: 'Carbon Entry', timerSec: 0 },
  { level: 10, label: 'Tour Frame', timerSec: 30 },
  { level: 25, label: 'Grand Carbon', timerSec: 60 },
  { level: 50, label: 'Apex Pro', timerSec: 90 },
  { level: 100, label: 'Hall of Fame', timerSec: 120 },
];

export function getGearMaxLevel(track: DeltaGearTrack): number {
  return track.tier === 1 ? 50 : 100;
}

export function getGearClassInfo(track: DeltaGearTrack): GearClassInfo {
  const table = track.tier === 1 ? TIER1_MILESTONES : TIER2_MILESTONES;
  let current = table[0]!;
  let next: (typeof table)[number] | null = null;
  for (const m of table) {
    if (track.level >= m.level) current = m;
    else if (!next) next = m;
  }
  return {
    label: current.label,
    tierLabel: track.tier === 1 ? 'Tier I · Club Series' : 'Tier II · Carbon Pro',
    nextMilestoneLevel: next ? next.level : null,
    nextClassLabel: next ? next.label : null,
    workshopDurationSec: next ? next.timerSec : 0,
  };
}

/**
 * Smooth escalating cost per micro-step (5 steps = 1 level).
 * Tier 1 starts at $6/step (~$32 for Lv 1) and scales cleanly across Lv 1..50.
 * Tier 2 scales across Lv 1..100 for multi-month renewable play without overflow.
 */
export function getMicroStepCostCents(track: DeltaGearTrack): number {
  const maxLv = getGearMaxLevel(track);
  if (track.level >= maxLv) return 0;
  const totalStep = track.level * MICRO_STEPS_PER_LEVEL + track.microStep;
  const slotFactor = track.slot === 'racket' ? 1.0 : 1.15;
  const tierBase = track.tier === 1 ? 600 : 8_500;
  const growth = track.tier === 1 ? 1.042 : 1.028;
  const raw = tierBase * slotFactor * Math.pow(growth, totalStep);
  // Clean rounding to nearest $1 (100 cents) once >= $20
  if (raw < 2_000) return Math.max(500, Math.round(raw / 50) * 50);
  return Math.round(raw / 100) * 100;
}

/**
 * Hybrid additive + bounded percentage modifier (H57):
 * Keeps base athlete stats always meaningful while making gear upgrades feel crisp at every tier.
 */
export function getGearEffectiveBonus(
  baseAxes: Readonly<PrimaryAxes>,
  racket: DeltaGearTrack,
  shoes: DeltaGearTrack,
  mode: 'hybrid' | 'additive_only' = 'hybrid',
): {
  readonly bonusAxes: PrimaryAxes;
  readonly racketPct: number;
  readonly shoesPct: number;
} {
  const rEffLv = racket.level + racket.microStep / MICRO_STEPS_PER_LEVEL;
  const sEffLv = shoes.level + shoes.microStep / MICRO_STEPS_PER_LEVEL;
  const tierMult = racket.tier === 2 ? 1.45 : 1.0;
  const shoesTierMult = shoes.tier === 2 ? 1.45 : 1.0;

  // Bounded percentage cap: up to +45% in Tier 1, +75% in Tier 2
  const rPct = Math.min(racket.tier === 1 ? 0.45 : 0.75, (rEffLv / 50) * 0.45 * tierMult);
  const sPct = Math.min(shoes.tier === 1 ? 0.4 : 0.68, (sEffLv / 50) * 0.4 * shoesTierMult);

  if (mode === 'additive_only') {
    const rFlat = Math.floor(rEffLv * 0.14 * tierMult);
    const sFlat = Math.floor(sEffLv * 0.12 * shoesTierMult);
    return {
      bonusAxes: {
        power: racket.family === 'heavy_power' ? rFlat + 1 : Math.floor(rFlat * 0.6),
        agility: sFlat + (racket.family === 'balanced_hybrid' ? Math.floor(rFlat * 0.4) : 0),
        control: racket.family === 'light_control' ? rFlat + 1 : Math.floor(rFlat * 0.6),
      },
      racketPct: 0,
      shoesPct: 0,
    };
  }

  // Hybrid: modest flat floor + bounded percentage of base athlete stats
  const rFlat = Math.floor(rEffLv * 0.08 * tierMult);
  const sFlat = Math.floor(sEffLv * 0.07 * shoesTierMult);
  let pBonus = 0;
  let aBonus = sFlat + Math.round(baseAxes.agility * sPct);
  let cBonus = 0;

  if (racket.family === 'heavy_power') {
    pBonus = rFlat + Math.round(baseAxes.power * rPct);
    cBonus = Math.round(baseAxes.control * (rPct * 0.35));
  } else if (racket.family === 'light_control') {
    cBonus = rFlat + Math.round(baseAxes.control * rPct);
    aBonus += Math.round(baseAxes.agility * (rPct * 0.35));
  } else {
    pBonus = Math.round(rFlat * 0.65) + Math.round(baseAxes.power * (rPct * 0.6));
    aBonus += Math.round(baseAxes.agility * (rPct * 0.4));
    cBonus = Math.round(rFlat * 0.65) + Math.round(baseAxes.control * (rPct * 0.6));
  }

  return {
    bonusAxes: { power: pBonus, agility: aBonus, control: cBonus },
    racketPct: Math.round(rPct * 100),
    shoesPct: Math.round(sPct * 100),
  };
}

export function getEffectiveAxes(
  state: DeltaState,
  gearMode: 'hybrid' | 'additive_only' = 'hybrid',
): PrimaryAxes {
  const { bonusAxes } = getGearEffectiveBonus(state.baseAxes, state.gear.racket, state.gear.shoes, gearMode);
  let p = state.baseAxes.power + bonusAxes.power;
  let a = state.baseAxes.agility + bonusAxes.agility;
  let c = state.baseAxes.control + bonusAxes.control;

  for (const pid of state.equippedPerkIds) {
    const def = DELTA_PERKS.find((x) => x.id === pid);
    if (!def) continue;
    p += def.matchBonus.power;
    a += def.matchBonus.agility;
    c += def.matchBonus.control;
  }

  // Modest positive bonus from peak Match Form (never punitive!)
  if (state.matchForm === 'peak') {
    c += 1;
  }

  return { power: p, agility: a, control: c };
}

export function getVaultCapHours(state: DeltaState): number {
  return state.hasClubAgent ? AGENT_VAULT_HOURS : BASE_VAULT_HOURS;
}

export function getActiveContract(state: DeltaState): DeltaContractTier {
  const idx = Math.max(0, Math.min(DELTA_CONTRACTS.length - 1, state.contractIndex));
  return DELTA_CONTRACTS[idx]!;
}

export function getVaultCapCents(state: DeltaState): number {
  return Math.round(getActiveContract(state).centsPerHour * getVaultCapHours(state));
}

export function getTrainingXpPerHour(state: DeltaState): number {
  const homeDef = DELTA_HOME_TIERS.find((h) => h.id === state.home);
  const homeBonus = homeDef?.trainingBonusPct ?? 0;
  const roomBonus = state.ownedRoomUpgradeIds.reduce((sum, id) => {
    const u = DELTA_ROOM_UPGRADES.find((r) => r.id === id);
    return sum + (u?.trainingXpBonusPct ?? 0);
  }, 0);
  // Base 90 XP/hr + home/room bonus -> meaningful background progression without making matches obsolete
  return Math.round(90 * (1 + (homeBonus + roomBonus) / 100));
}

export function getBaseStatUpgradeXpCost(currentVal: number): number {
  // Smooth Fable-inspired Unified XP curve
  return Math.round(32 * Math.pow(1.22, Math.max(0, currentVal - 4)));
}

export function createInitialDeltaState(
  backgroundId: BackgroundId = 'cafe_runner',
  nowMs = 1_760_000_000_000,
  athleteName = 'Alex',
  useWorkshopTimers = true,
): DeltaState {
  const baseAthlete = createInitialAthleteState(backgroundId, nowMs, athleteName);
  return {
    createdAtMs: nowMs,
    nowMs,
    athleteName,
    backgroundId,
    ledger: createInitialLedger(baseAthlete.economy.cashCents),
    unifiedXp: 35,
    lifetimeXpEarned: 35,
    baseAxes: { ...baseAthlete.axes },
    spentPerkIds: [],
    equippedPerkIds: [],
    gear: {
      racket: {
        slot: 'racket',
        tier: 1,
        family:
          backgroundId === 'weekend_recreational'
            ? 'heavy_power'
            : backgroundId === 'club_intern'
              ? 'light_control'
              : 'balanced_hybrid',
        level: 0,
        microStep: 0,
        pendingClassPromotion: null,
      },
      shoes: {
        slot: 'shoes',
        tier: 1,
        family: 'balanced_hybrid',
        level: 0,
        microStep: 0,
        pendingClassPromotion: null,
      },
    },
    home: 'spare_room',
    ownedRoomUpgradeIds: [],
    activeProject: null,
    contractIndex: 0,
    vaultedCashCents: 0,
    lastIncomeTickMs: nowMs,
    hasClubAgent: false,
    trainingFocus:
      backgroundId === 'weekend_recreational'
        ? 'power'
        : backgroundId === 'club_intern'
          ? 'control'
          : 'agility',
    trainingPausedForMatch: false,
    trainingXpCarry: 0,
    partnerMode: 'pickup',
    signedPartnerId: null,
    partnerChemistry: {
      partner_mateo: 42,
      partner_sofia: 45,
      partner_lucas: 44,
    },
    unlockedRivalIndex: 0,
    defeatedRivalIds: [],
    renewableSeason: 1,
    renewableSeasonWins: 0,
    matchSeq: 0,
    totalWins: 0,
    totalLosses: 0,
    matchForm: 'peak',
    discovery: {
      trainingUnlocked: false,
      partnerBoardUnlocked: false,
      shoesUnlocked: false,
      perkForgeUnlocked: false,
      agentUnlocked: false,
      tier2GearUnlocked: false,
      renewableTourUnlocked: false,
    },
    seenBeatIds: [],
    activeBeatId: 'beat_cracked_grip',
    useWorkshopTimers,
    lastReceipt: null,
    recentLog: ['Coach Rosa handed you a scuffed fiberglass racket. Collect your Youth Grant or challenge Mia & Leo!'],
  };
}

function appendLog(log: readonly string[], line: string): readonly string[] {
  return [line, ...log].slice(0, 8);
}

/**
 * Deterministic parallel clock advance:
 * 1. Accrues continuing sporting stipend up to bounded Vault Cap (4h base / 8h with Agent).
 * 2. Accrues parallel Training Focus XP (if unlocked & not paused for active match), capped to vault window.
 * 3. Completes independent non-physical projects (Room Renovations / Home Moves / Gear Workshop Promotions).
 */
export function advanceDeltaClock(state: DeltaState, elapsedSec: number): DeltaState {
  if (elapsedSec <= 0) return state;
  const nextNow = state.nowMs + Math.round(elapsedSec * 1000);
  const capSec = getVaultCapHours(state) * 3600;
  const effectiveSec = Math.min(elapsedSec, capSec);

  // 1. Continuing income accrual (capped cleanly at vault capacity)
  const contract = getActiveContract(state);
  const capCents = getVaultCapCents(state);
  const accruedCents = Math.floor((contract.centsPerHour * effectiveSec) / 3600);
  const nextVaulted = Math.min(capCents, state.vaultedCashCents + accruedCents);

  // 2. Parallel Training Focus XP (pauses only while a match is actively running)
  let nextXp = state.unifiedXp;
  let nextLifetimeXp = state.lifetimeXpEarned;
  let nextCarry = state.trainingXpCarry;
  if (state.discovery.trainingUnlocked && !state.trainingPausedForMatch) {
    const rawXp = (getTrainingXpPerHour(state) * effectiveSec) / 3600 + nextCarry;
    const wholeXp = Math.floor(rawXp);
    nextCarry = rawXp - wholeXp;
    nextXp += wholeXp;
    nextLifetimeXp += wholeXp;
  }

  // 3. Complete non-physical Home/Room project if timer elapsed
  let nextHome = state.home;
  let nextRoomIds = state.ownedRoomUpgradeIds;
  let nextProject = state.activeProject;
  let nextLog = state.recentLog;
  if (nextProject && nextNow >= nextProject.endsAtMs) {
    if (nextProject.kind === 'room_upgrade' && !nextRoomIds.includes(nextProject.targetId)) {
      nextRoomIds = [...nextRoomIds, nextProject.targetId];
      nextLog = appendLog(nextLog, `Home upgrade finished: ${nextProject.label}!`);
    } else if (nextProject.kind === 'home_move') {
      nextHome = nextProject.targetId as DeltaHomeId;
      nextLog = appendLog(nextLog, `Moved into ${nextProject.label}! All prior gear & stats kept.`);
    }
    nextProject = null;
  }

  // 4. Complete non-blocking Gear Class Workshop promotion if timer elapsed
  const settleTrack = (track: DeltaGearTrack): DeltaGearTrack => {
    const p = track.pendingClassPromotion;
    if (!p || nextNow < p.endsAtMs) return track;
    nextLog = appendLog(
      nextLog,
      `${track.slot === 'racket' ? 'Racket' : 'Shoes'} promoted to ${p.targetClassLabel} Class (Lv ${p.targetLevel})!`,
    );
    return {
      ...track,
      level: p.targetLevel,
      microStep: 0,
      pendingClassPromotion: null,
    };
  };

  const nextRacket = settleTrack(state.gear.racket);
  const nextShoes = settleTrack(state.gear.shoes);

  return {
    ...state,
    nowMs: nextNow,
    lastIncomeTickMs: nextNow,
    vaultedCashCents: nextVaulted,
    unifiedXp: nextXp,
    lifetimeXpEarned: nextLifetimeXp,
    trainingXpCarry: nextCarry,
    home: nextHome,
    ownedRoomUpgradeIds: nextRoomIds,
    activeProject: nextProject,
    gear: { racket: nextRacket, shoes: nextShoes },
    recentLog: nextLog,
  };
}

/** Collect accumulated continuing stipend into canonical cash ledger (idempotent & atomic). */
export function collectDeltaStipend(state: DeltaState): { state: DeltaState; collectedCents: number } {
  const amount = Math.max(0, Math.floor(state.vaultedCashCents));
  if (amount <= 0) return { state, collectedCents: 0 };
  const txId = `w19_delta_stipend_${state.nowMs}_${amount}`;
  const res = creditCash(state.ledger, amount, txId);
  return {
    collectedCents: amount,
    state: {
      ...state,
      ledger: res.ledger,
      vaultedCashCents: 0,
      recentLog: appendLog(
        state.recentLog,
        `Collected $${(amount / 100).toFixed(0)} from ${getActiveContract(state).title}.`,
      ),
    },
  };
}

/** Preview how many micro-steps a bulk buy mode will execute and its total cost. */
export function previewGearPurchase(
  state: DeltaState,
  slot: DeltaGearSlot,
  mode: DeltaBuyMode,
): {
  readonly steps: number;
  readonly totalCostCents: number;
  readonly triggersMilestone: boolean;
  readonly targetClassLabel: string | null;
  readonly targetLevel: number;
  readonly workshopSec: number;
} {
  let track = state.gear[slot];
  if (slot === 'shoes' && !state.discovery.shoesUnlocked) {
    return { steps: 0, totalCostCents: 0, triggersMilestone: false, targetClassLabel: null, targetLevel: track.level, workshopSec: 0 };
  }
  if (track.pendingClassPromotion) {
    return { steps: 0, totalCostCents: 0, triggersMilestone: false, targetClassLabel: null, targetLevel: track.level, workshopSec: 0 };
  }
  const maxLv = getGearMaxLevel(track);
  if (track.level >= maxLv) {
    return { steps: 0, totalCostCents: 0, triggersMilestone: false, targetClassLabel: null, targetLevel: track.level, workshopSec: 0 };
  }

  const classInfo = getGearClassInfo(track);
  const nextMilestoneLv = classInfo.nextMilestoneLevel ?? maxLv;
  const stepsToNextMilestone =
    (nextMilestoneLv - track.level) * MICRO_STEPS_PER_LEVEL - track.microStep;

  let desiredSteps = 1;
  if (mode === '10x') desiredSteps = 10;
  else if (mode === 'next') desiredSteps = Math.max(1, stepsToNextMilestone);
  else if (mode === 'max') desiredSteps = 250;

  // Never cross past a pending class promotion in one bulk tap when timers are enabled
  const maxAllowedSteps = Math.max(1, stepsToNextMilestone);
  const hardCap = Math.min(desiredSteps, maxAllowedSteps);

  let budget = state.ledger.cashCents;
  let totalCost = 0;
  let steps = 0;
  let simTrack: DeltaGearTrack = { ...track };

  for (let i = 0; i < hardCap; i += 1) {
    const cost = getMicroStepCostCents(simTrack);
    if (cost <= 0 || cost > budget) break;
    budget -= cost;
    totalCost += cost;
    steps += 1;
    const nextMicro = simTrack.microStep + 1;
    if (nextMicro >= MICRO_STEPS_PER_LEVEL) {
      simTrack = { ...simTrack, level: simTrack.level + 1, microStep: 0 };
    } else {
      simTrack = { ...simTrack, microStep: nextMicro };
    }
  }

  const hitMilestone =
    steps > 0 &&
    classInfo.nextMilestoneLevel !== null &&
    simTrack.level >= classInfo.nextMilestoneLevel &&
    simTrack.level > track.level;

  return {
    steps,
    totalCostCents: totalCost,
    triggersMilestone: hitMilestone,
    targetClassLabel: hitMilestone ? classInfo.nextClassLabel : null,
    targetLevel: simTrack.level,
    workshopSec: hitMilestone && state.useWorkshopTimers ? classInfo.workshopDurationSec : 0,
  };
}

/**
 * Execute micro-investment or bulk purchase on Racket or Court Shoes.
 * Ordinary steps settle immediately; crossing a qualitative Class threshold starts a short
 * non-blocking Workshop Craft Timer (when enabled) while keeping the current gear 100% playable!
 */
export function purchaseGearSteps(
  state: DeltaState,
  slot: DeltaGearSlot,
  mode: DeltaBuyMode,
): { state: DeltaState; stepsBought: number; spentCents: number; error?: string } {
  const preview = previewGearPurchase(state, slot, mode);
  if (preview.steps <= 0 || preview.totalCostCents <= 0) {
    return { state, stepsBought: 0, spentCents: 0, error: 'Insufficient cash or gear workshop busy.' };
  }

  const txId = `w19_delta_gear_${slot}_${state.nowMs}_${preview.steps}_${preview.totalCostCents}`;
  const deb = debitCash(state.ledger, preview.totalCostCents, txId);
  if (deb.error) {
    return { state, stepsBought: 0, spentCents: 0, error: deb.error };
  }

  let track = state.gear[slot];
  let lv = track.level;
  let micro = track.microStep + preview.steps;
  while (micro >= MICRO_STEPS_PER_LEVEL) {
    micro -= MICRO_STEPS_PER_LEVEL;
    lv += 1;
  }

  let nextTrack: DeltaGearTrack;
  let logLine: string;

  if (preview.triggersMilestone && preview.workshopSec > 0 && preview.targetClassLabel) {
    // Hold at level - 1 (step 4) while the non-blocking workshop prepares the class transformation
    nextTrack = {
      ...track,
      level: Math.max(track.level, lv - 1),
      microStep: MICRO_STEPS_PER_LEVEL - 1,
      pendingClassPromotion: {
        targetClassLabel: preview.targetClassLabel,
        targetLevel: lv,
        startedAtMs: state.nowMs,
        endsAtMs: state.nowMs + preview.workshopSec * 1000,
      },
    };
    logLine = `${slot === 'racket' ? 'Racket' : 'Shoes'} entered ${preview.targetClassLabel} workshop (${preview.workshopSec}s) — still playable in matches!`;
  } else {
    nextTrack = {
      ...track,
      level: lv,
      microStep: micro,
      pendingClassPromotion: null,
    };
    logLine = preview.triggersMilestone && preview.targetClassLabel
      ? `${slot === 'racket' ? 'Racket' : 'Shoes'} promoted to ${preview.targetClassLabel} Class (Lv ${lv})!`
      : `Invested +${preview.steps} step${preview.steps > 1 ? 's' : ''} in ${slot === 'racket' ? 'Racket' : 'Shoes'} (Lv ${lv}.${micro}).`;
  }

  return {
    stepsBought: preview.steps,
    spentCents: preview.totalCostCents,
    state: {
      ...state,
      ledger: deb.ledger,
      gear: {
        ...state.gear,
        [slot]: nextTrack,
      },
      recentLog: appendLog(state.recentLog, logLine),
    },
  };
}

/** Switch Racket specialization family freely while preserving earned level & micro-steps. */
export function switchRacketFamily(state: DeltaState, family: DeltaRacketFamily): DeltaState {
  if (state.gear.racket.family === family) return state;
  return {
    ...state,
    gear: {
      ...state.gear,
      racket: { ...state.gear.racket, family },
    },
    recentLog: appendLog(state.recentLog, `Switched racket frame specialization to ${family.replace('_', ' ')} (progress preserved).`),
  };
}

/** Promote a Tier I Master gear piece to Tier II Carbon Pro (ZERO reset of stats, home, perks, or achievements!). */
export function promoteGearToTier2(state: DeltaState, slot: DeltaGearSlot): { state: DeltaState; error?: string } {
  const track = state.gear[slot];
  if (!state.discovery.tier2GearUnlocked) {
    return { state, error: 'Defeat Alba & Nico (Regional Champions) to unlock Tier II Carbon Gear.' };
  }
  if (track.tier >= 2) return { state, error: 'Already Tier II.' };
  if (track.level < 10) return { state, error: 'Reach at least Regional Class (Lv 10) before entering Tier II Carbon.' };
  return {
    state: {
      ...state,
      gear: {
        ...state.gear,
        [slot]: {
          ...track,
          tier: 2,
          level: 1,
          microStep: 0,
          pendingClassPromotion: null,
        },
      },
      recentLog: appendLog(
        state.recentLog,
        `Unlocked Tier II Carbon ${slot === 'racket' ? 'Racket' : 'Shoes'}! All athlete stats, perks & trophies preserved.`,
      ),
    },
  };
}

/** Spend Unified Athlete XP to raise a permanent base attribute (Fable-inspired). */
export function trainBaseAxisWithXp(
  state: DeltaState,
  axis: PrimaryAxisId,
): { state: DeltaState; costXp: number; error?: string } {
  const cur = state.baseAxes[axis];
  const costXp = getBaseStatUpgradeXpCost(cur);
  if (state.unifiedXp < costXp) {
    return { state, costXp, error: `Need ${costXp} XP.` };
  }
  return {
    costXp,
    state: {
      ...state,
      unifiedXp: state.unifiedXp - costXp,
      baseAxes: {
        ...state.baseAxes,
        [axis]: cur + 1,
      },
      recentLog: appendLog(state.recentLog, `Raised base ${axis.toUpperCase()} to ${cur + 1} (-${costXp} XP).`),
    },
  };
}

/** Check base-stat prerequisites & learn/equip a specialization perk (H59). */
export function canLearnDeltaPerk(
  state: DeltaState,
  perkId: DeltaPerkId,
): { allowed: boolean; reason?: string } {
  const def = DELTA_PERKS.find((p) => p.id === perkId);
  if (!def) return { allowed: false, reason: 'Unknown perk.' };
  if (!state.discovery.perkForgeUnlocked) return { allowed: false, reason: 'Unlock Perk Forge by beating Nora & Sam.' };
  if (state.spentPerkIds.includes(perkId)) return { allowed: false, reason: 'Already learned.' };
  for (const [axis, req] of Object.entries(def.minBaseAxes) as [PrimaryAxisId, number][]) {
    if (state.baseAxes[axis] < req) {
      return { allowed: false, reason: `Requires base ${axis.toUpperCase()} ${req} (currently ${state.baseAxes[axis]}).` };
    }
  }
  if (state.unifiedXp < def.xpCost) {
    return { allowed: false, reason: `Requires ${def.xpCost} XP.` };
  }
  return { allowed: true };
}

export function learnDeltaPerk(state: DeltaState, perkId: DeltaPerkId): { state: DeltaState; error?: string } {
  const check = canLearnDeltaPerk(state, perkId);
  if (!check.allowed) return { state, error: check.reason };
  const def = DELTA_PERKS.find((p) => p.id === perkId)!;
  const nextEquipped =
    state.equippedPerkIds.length < 2
      ? [...state.equippedPerkIds, perkId]
      : [state.equippedPerkIds[1]!, perkId];
  return {
    state: {
      ...state,
      unifiedXp: state.unifiedXp - def.xpCost,
      spentPerkIds: [...state.spentPerkIds, perkId],
      equippedPerkIds: nextEquipped,
      recentLog: appendLog(state.recentLog, `Learned ${def.name} (${def.signatureLabel})!`),
    },
  };
}

export function toggleEquipDeltaPerk(state: DeltaState, perkId: DeltaPerkId): DeltaState {
  if (!state.spentPerkIds.includes(perkId)) return state;
  if (state.equippedPerkIds.includes(perkId)) {
    return { ...state, equippedPerkIds: state.equippedPerkIds.filter((id) => id !== perkId) };
  }
  const next = state.equippedPerkIds.length >= 2
    ? [state.equippedPerkIds[1]!, perkId]
    : [...state.equippedPerkIds, perkId];
  return { ...state, equippedPerkIds: next };
}

/** Accessible 100% free perk respec: refunds all spent perk XP immediately without penalty. */
export function respecDeltaPerks(state: DeltaState): { state: DeltaState; refundedXp: number } {
  if (state.spentPerkIds.length === 0) return { state, refundedXp: 0 };
  const refund = state.spentPerkIds.reduce((sum, id) => {
    const def = DELTA_PERKS.find((p) => p.id === id);
    return sum + (def?.xpCost ?? 0);
  }, 0);
  return {
    refundedXp: refund,
    state: {
      ...state,
      unifiedXp: state.unifiedXp + refund,
      spentPerkIds: [],
      equippedPerkIds: [],
      recentLog: appendLog(state.recentLog, `Respecced perks for free (+${refund} XP refunded).`),
    },
  };
}

/** Start an independent non-physical room renovation or home upgrade (runs in parallel with matches & training!). */
export function startRoomUpgrade(state: DeltaState, upgradeId: string): { state: DeltaState; error?: string } {
  const def = DELTA_ROOM_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { state, error: 'Unknown home upgrade.' };
  if (state.ownedRoomUpgradeIds.includes(upgradeId)) return { state, error: 'Already installed.' };
  if (state.activeProject) return { state, error: 'Another home project is currently in progress.' };
  const homeRank: Record<DeltaHomeId, number> = { spare_room: 0, rental: 1, loft: 2 };
  if (homeRank[state.home] < homeRank[def.homeRequired]) {
    return { state, error: `Move into ${def.homeRequired.replace('_', ' ')} first.` };
  }
  const txId = `w19_delta_room_${upgradeId}_${state.nowMs}`;
  const deb = debitCash(state.ledger, def.costCents, txId);
  if (deb.error) return { state, error: deb.error };

  const durationMs = state.useWorkshopTimers ? def.buildSec * 1000 : 0;
  if (durationMs === 0) {
    return {
      state: {
        ...state,
        ledger: deb.ledger,
        ownedRoomUpgradeIds: [...state.ownedRoomUpgradeIds, upgradeId],
        recentLog: appendLog(state.recentLog, `Installed ${def.name} (+${def.trainingXpBonusPct}% training XP).`),
      },
    };
  }
  return {
    state: {
      ...state,
      ledger: deb.ledger,
      activeProject: {
        kind: 'room_upgrade',
        targetId: upgradeId,
        label: def.name,
        startedAtMs: state.nowMs,
        endsAtMs: state.nowMs + durationMs,
      },
      recentLog: appendLog(state.recentLog, `Started installing ${def.name} (${def.buildSec}s in parallel — keep playing!).`),
    },
  };
}

export function startHomeMove(state: DeltaState, homeId: DeltaHomeId): { state: DeltaState; error?: string } {
  const def = DELTA_HOME_TIERS.find((h) => h.id === homeId);
  if (!def) return { state, error: 'Unknown residence.' };
  if (state.home === homeId) return { state, error: 'Already living here.' };
  if (state.activeProject) return { state, error: 'Finish current home project first.' };
  if (def.requiredRivalId && !state.defeatedRivalIds.includes(def.requiredRivalId)) {
    const rival = DELTA_RIVALS.find((r) => r.id === def.requiredRivalId);
    return { state, error: `Defeat ${rival?.name ?? 'the required rival'} first.` };
  }
  const txId = `w19_delta_home_${homeId}_${state.nowMs}`;
  const deb = debitCash(state.ledger, def.costCents, txId);
  if (deb.error) return { state, error: deb.error };
  return {
    state: {
      ...state,
      ledger: deb.ledger,
      home: homeId,
      recentLog: appendLog(state.recentLog, `Moved into ${def.name}! Prior upgrades & trophies preserved.`),
    },
  };
}

/** Sign or switch regular doubles partner (preserves all prior shared chemistry!). */
export function signDeltaPartner(state: DeltaState, partnerId: string): { state: DeltaState; error?: string } {
  if (!state.discovery.partnerBoardUnlocked) {
    return { state, error: 'Defeat Mia & Leo to unlock the Club Partner Board.' };
  }
  if (!PARTNERS_CATALOG[partnerId]) {
    return { state, error: 'Unknown partner.' };
  }
  return {
    state: {
      ...state,
      partnerMode: 'signed',
      signedPartnerId: partnerId,
      recentLog: appendLog(
        state.recentLog,
        `Paired up with ${PARTNERS_CATALOG[partnerId]!.name}! All prior pair chemistry preserved.`,
      ),
    },
  };
}

export function setDeltaTrainingFocus(state: DeltaState, focus: DeltaTrainingFocus): DeltaState {
  if (state.trainingFocus === focus) return state;
  return {
    ...state,
    trainingFocus: focus,
    recentLog: appendLog(state.recentLog, `Training focus switched to ${focus.toUpperCase()} drills (runs in parallel).`),
  };
}

export function dismissDeltaNarrativeBeat(state: DeltaState): DeltaState {
  if (!state.activeBeatId) return state;
  const seen = state.seenBeatIds.includes(state.activeBeatId)
    ? state.seenBeatIds
    : [...state.seenBeatIds, state.activeBeatId];
  return { ...state, seenBeatIds: seen, activeBeatId: null };
}

/**
 * Build a temporary canonical AthleteState adapter solely for calling `simulatePracticeMatch`
 * without ever mutating or writing to the production store.
 */
export function buildMatchAthleteAdapter(
  state: DeltaState,
  gearMode: 'hybrid' | 'additive_only' = 'hybrid',
): AthleteState {
  const base = createInitialAthleteState(state.backgroundId, state.createdAtMs, state.athleteName);
  const effAxes = getEffectiveAxes(state, gearMode);
  const partnerId = state.signedPartnerId ?? 'partner_mateo';
  const chemistry = state.partnerMode === 'signed'
    ? (state.partnerChemistry[partnerId] ?? 45)
    : 36; // Temporary club pickup partner has lower chemistry than a signed regular partner

  return {
    ...base,
    careerStarted: true,
    axes: effAxes,
    selectedPartnerId: partnerId,
    partnerChemistry: {
      ...base.partnerChemistry,
      ...state.partnerChemistry,
      [partnerId]: chemistry,
    },
    readiness: {
      energy: 92,
      nutrition: 88,
      morale: 85,
      fatigue: 8,
    },
    equippedItems: {
      ...base.equippedItems,
      racket:
        state.gear.racket.family === 'heavy_power'
          ? 'racket_heavy_power'
          : state.gear.racket.family === 'light_control'
            ? 'racket_light_control'
            : 'racket_balanced_hybrid',
    },
  };
}

/**
 * Play a deliberately initiated sporting match against a named Delta rival (or Renewable Masters rival).
 * Training pauses during the match and resumes automatically on completion; non-physical projects continue.
 */
export function playDeltaRivalMatch(
  state: DeltaState,
  rivalId: string,
  plan: MatchPlan = 'balanced',
  gearMode: 'hybrid' | 'additive_only' = 'hybrid',
): { state: DeltaState; receipt: DeltaMatchReceipt; error?: string } {
  const rival = DELTA_RIVALS.find((r) => r.id === rivalId);
  if (!rival) {
    throw new Error(`Unknown Delta rival: ${rivalId}`);
  }
  if (rival.index > state.unlockedRivalIndex) {
    return {
      state,
      receipt: state.lastReceipt!,
      error: `Defeat ${DELTA_RIVALS[state.unlockedRivalIndex]?.name ?? 'the current rival'} first.`,
    };
  }

  // Pause physical training during match, advance non-physical timers by 45s match duration
  const pausedState: DeltaState = { ...state, trainingPausedForMatch: true };
  const afterMatchClock = advanceDeltaClock(pausedState, 45);
  const resumedState: DeltaState = { ...afterMatchClock, trainingPausedForMatch: false };

  // Renewable Masters scaling after defeating Hana & Marco (bounded, varied seasonal challenge)
  const renewableBonus =
    rival.id === 'rival_hana_marco' && resumedState.discovery.renewableTourUnlocked
      ? Math.min(18, (resumedState.renewableSeason - 1) * 2)
      : 0;
  const rivalAxes: PrimaryAxes = {
    power: rival.axes.power + renewableBonus,
    agility: rival.axes.agility + renewableBonus,
    control: rival.axes.control + renewableBonus,
  };

  const seq = resumedState.matchSeq + 1;
  const adapter = buildMatchAthleteAdapter(resumedState, gearMode);
  const seed = `${resumedState.createdAtMs}:w19-delta:${rival.id}:${seq}:${plan}:${resumedState.equippedPerkIds.join(',')}`;
  const match = simulatePracticeMatch(
    adapter,
    seed,
    { name: rival.name, axes: rivalAxes },
    plan,
  );

  const won = match.winner === 'player_pair';
  const purseCents = won ? rival.winPurseCents : rival.appearanceCents;
  const xpEarned = won ? rival.winXp : rival.lossXp;
  const scoreLine = `${match.finalScore.gamesPlayer}-${match.finalScore.gamesOpponent}`;

  const txId = `w19_delta_match_${rival.id}_${seq}_${won ? 'w' : 'l'}`;
  const cred = creditCash(resumedState.ledger, purseCents, txId);

  const alreadyDefeated = resumedState.defeatedRivalIds.includes(rival.id);
  const nextDefeated = won && !alreadyDefeated
    ? [...resumedState.defeatedRivalIds, rival.id]
    : resumedState.defeatedRivalIds;

  const nextUnlockedRivalIndex = won
    ? Math.min(DELTA_RIVALS.length - 1, Math.max(resumedState.unlockedRivalIndex, rival.index + 1))
    : resumedState.unlockedRivalIndex;

  let nextContractIndex = resumedState.contractIndex;
  let unlockedContractTitle: string | undefined;
  if (won && rival.unlocksContractIndex > nextContractIndex) {
    nextContractIndex = rival.unlocksContractIndex;
    unlockedContractTitle = DELTA_CONTRACTS[nextContractIndex]?.title;
  }

  // Progressive mechanics discovery + lightweight narrative chapter triggers
  let nextDiscovery = { ...resumedState.discovery };
  let nextHasAgent = resumedState.hasClubAgent;
  let unlockedDiscovery: string | undefined;
  let nextBeatId = resumedState.activeBeatId;
  const triggerBeat = (beatId: string) => {
    if (!resumedState.seenBeatIds.includes(beatId)) {
      nextBeatId = beatId;
    }
  };

  if (won && rival.id === 'rival_mia_leo') {
    if (!nextDiscovery.trainingUnlocked) {
      nextDiscovery.trainingUnlocked = true;
      nextDiscovery.partnerBoardUnlocked = true;
      unlockedDiscovery = 'Parallel Training Focus & Partner Discovery Board';
      triggerBeat('beat_corkboard_notice');
    }
  } else if (won && rival.id === 'rival_nora_sam') {
    if (!nextDiscovery.shoesUnlocked) {
      nextDiscovery.shoesUnlocked = true;
      nextDiscovery.perkForgeUnlocked = true;
      unlockedDiscovery = 'Court Shoes Track & Perk Forge';
      triggerBeat('beat_perk_and_shoes');
    }
  } else if (won && rival.id === 'rival_inez_dani') {
    if (!nextDiscovery.agentUnlocked) {
      nextDiscovery.agentUnlocked = true;
      nextHasAgent = true;
      unlockedDiscovery = 'Club Agent Elena (8h Vault Cap) & Club-District Flat';
      triggerBeat('beat_local_champion');
    }
  } else if (won && rival.id === 'rival_alba_nico') {
    if (!nextDiscovery.tier2GearUnlocked) {
      nextDiscovery.tier2GearUnlocked = true;
      unlockedDiscovery = 'Tier II Carbon Pro Gear & Sunlit Loft';
      triggerBeat('beat_tier2_carbon');
    }
  } else if (won && rival.id === 'rival_hana_marco') {
    if (!nextDiscovery.renewableTourUnlocked) {
      nextDiscovery.renewableTourUnlocked = true;
      unlockedDiscovery = 'Renewable Masters Seasons';
    }
  }

  // Autonomous partner chemistry growth (never decays!)
  let nextChem = resumedState.partnerChemistry;
  if (resumedState.partnerMode === 'signed' && resumedState.signedPartnerId) {
    const pid = resumedState.signedPartnerId;
    const prev = nextChem[pid] ?? 45;
    nextChem = {
      ...nextChem,
      [pid]: Math.min(100, prev + (won ? 4 : 2)),
    };
  }

  let nextRenewableSeason = resumedState.renewableSeason;
  let nextRenewableWins = resumedState.renewableSeasonWins;
  if (won && rival.id === 'rival_hana_marco' && nextDiscovery.renewableTourUnlocked) {
    nextRenewableWins += 1;
    if (nextRenewableWins >= 3) {
      nextRenewableSeason += 1;
      nextRenewableWins = 0;
    }
  }

  const receipt: DeltaMatchReceipt = {
    seq,
    rivalId: rival.id,
    rivalName: rival.name,
    isChampion: rival.isChampion,
    won,
    scoreLine,
    cashCents: purseCents,
    xpEarned,
    unlockedContractTitle,
    unlockedDiscovery,
    match,
  };

  const logLine = won
    ? `Defeated ${rival.name} (${scoreLine})! +$${(purseCents / 100).toFixed(0)} · +${xpEarned} XP${unlockedContractTitle ? ` · ${unlockedContractTitle}!` : ''}`
    : `Lost to ${rival.name} (${scoreLine}). +$${(purseCents / 100).toFixed(0)} purse & +${xpEarned} XP — upgrade & rematch!`;

  return {
    receipt,
    state: {
      ...resumedState,
      ledger: cred.ledger,
      unifiedXp: resumedState.unifiedXp + xpEarned,
      lifetimeXpEarned: resumedState.lifetimeXpEarned + xpEarned,
      contractIndex: nextContractIndex,
      hasClubAgent: nextHasAgent,
      unlockedRivalIndex: nextUnlockedRivalIndex,
      defeatedRivalIds: nextDefeated,
      partnerChemistry: nextChem,
      discovery: nextDiscovery,
      activeBeatId: nextBeatId,
      renewableSeason: nextRenewableSeason,
      renewableSeasonWins: nextRenewableWins,
      matchSeq: seq,
      totalWins: resumedState.totalWins + (won ? 1 : 0),
      totalLosses: resumedState.totalLosses + (won ? 0 : 1),
      matchForm: won ? 'peak' : 'ready',
      lastReceipt: receipt,
      recentLog: appendLog(resumedState.recentLog, logLine),
    },
  };
}

/** Count remaining genuine qualitative & progression goals across the entire Delta career. */
export function countDeltaRemainingGoals(state: DeltaState): number {
  let remaining = 0;
  // Named rivals remaining
  remaining += Math.max(0, DELTA_RIVALS.length - state.defeatedRivalIds.length);
  // Gear class milestones remaining (4 in Tier 1 + 4 in Tier 2 per slot = 16 total)
  const countGearMilestonesLeft = (t: DeltaGearTrack) => {
    const t1Left = t.tier === 1 ? [5, 10, 25, 50].filter((m) => t.level < m).length : 0;
    const t2Left = t.tier === 1 ? 4 : [10, 25, 50, 100].filter((m) => t.level < m).length;
    return t1Left + t2Left;
  };
  remaining += countGearMilestonesLeft(state.gear.racket);
  remaining += countGearMilestonesLeft(state.gear.shoes);
  // Perks remaining
  remaining += Math.max(0, DELTA_PERKS.length - state.spentPerkIds.length);
  // Room upgrades + homes remaining
  remaining += Math.max(0, DELTA_ROOM_UPGRADES.length - state.ownedRoomUpgradeIds.length);
  const homeRank: Record<DeltaHomeId, number> = { spare_room: 0, rental: 1, loft: 2 };
  remaining += 2 - homeRank[state.home];
  // Partner mastery milestones (3 partners reaching 80+ chemistry)
  for (const pid of ['partner_mateo', 'partner_sofia', 'partner_lucas']) {
    if ((state.partnerChemistry[pid] ?? 0) < 80) remaining += 1;
  }
  return remaining;
}
