/**
 * Versioned deterministic doubles match contracts for Padel: Road to Glory.
 *
 * P00 Scope Boundary:
 * - Defines authoritative TypeScript contracts for 2x2 padel doubles matches,
 *   partner coordination, contextual perks, score progression, and immutable results.
 * - Reserves deterministic input hooks for future backlog item `P05.TACTICAL-MOMENTS`
 *   (Auto Match, Tactical Match, Training Match) without altering past match events.
 * - Provides a strictly read-only, non-rewarding ($0 / 0 XP / 0 rating) P00 Court Preview
 *   snapshot so the CourtScene and Court screen can render real athlete + partner + racket
 *   state without fabricating a match engine before P01 (Match Fun Lab).
 */

import type { RallyContext, RallyTrace } from './rallyTrace';
import type { ReturnSetup } from './returnSetup';
import type { CausalExchange } from './causalRally';
import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type {
  ArchetypeId,
  AthleteState,
  CourtSide,
  PrimaryAxes,
  RacketSpecs,
  ReadinessState,
  SkillId,
} from '../types';

export const MATCH_CONTRACT_VERSION = 'padel-match-contract-1.0.0' as const;

/**
 * Reserved match modes (P01 core simulation + P05.TACTICAL-MOMENTS optional tactical interruptions).
 */
export type MatchMode = 'auto' | 'tactical' | 'training';

/**
 * Reserved tactical moment categories for P05.TACTICAL-MOMENTS.
 * Tactical moments remain optional and never turn the career RPG into a manual twitch reflex game.
 */
export type TacticalMomentKind =
  | 'defensive_lob'
  | 'chiquita'
  | 'controlled_volley'
  | 'smash'
  | 'glass_recovery'
  | 'partner_positioning';

export interface MatchDecisionInput {
  readonly decisionId: string;
  readonly eventIndex: number;
  readonly momentKind: TacticalMomentKind;
  readonly chosenOptionId: string;
  readonly submittedAtPointIndex: number;
  readonly isAutoFallback: boolean;
}

export interface TacticalMomentReservation {
  readonly backlogId: 'P05.TACTICAL-MOMENTS';
  readonly supportedModes: readonly MatchMode[];
  readonly maxMomentsPerMatch: number;
  readonly deterministicInputLog: readonly MatchDecisionInput[];
  readonly mutatesPastEvents: false;
}

export interface FrozenAthleteMatchProfile {
  readonly athleteId: string;
  readonly displayName: string;
  readonly side: CourtSide;
  readonly archetypeHint: ArchetypeId;
  readonly axes: Readonly<PrimaryAxes>;
  readonly skillLevels: Readonly<Record<SkillId, number>>;
  readonly readiness: Readonly<ReadinessState>;
  readonly racketId: string;
  readonly racketName: string;
  readonly racketSpecs: Readonly<RacketSpecs>;
  readonly equippedPerkIds: readonly string[];
}

export interface DoublesPairConfig {
  readonly pairId: 'player_pair' | 'opponent_pair';
  readonly label: string;
  readonly leftPlayer: FrozenAthleteMatchProfile;
  readonly rightPlayer: FrozenAthleteMatchProfile;
  readonly chemistry: number; // 0..100
  readonly sideFit: 'natural' | 'adjusted';
}

export interface MatchRuleset {
  readonly bestOfSets: 1 | 3;
  readonly gamesPerSet: 4 | 6;
  readonly goldenPoint: boolean;
  readonly tieBreakAt: number;
  readonly courtSpeed: 'slow_indoor' | 'medium_club' | 'fast_outdoor';
}

export interface MatchScoreState {
  readonly setsWonPlayer: number;
  readonly setsWonOpponent: number;
  readonly gamesPlayer: number;
  readonly gamesOpponent: number;
  readonly pointDisplayPlayer: '0' | '15' | '30' | '40' | 'AD' | string;
  readonly pointDisplayOpponent: '0' | '15' | '30' | '40' | 'AD' | string;
  readonly isTieBreak: boolean;
  readonly servingPair: 'player_pair' | 'opponent_pair';
}

export interface PartnerCoordinationEvent {
  readonly eventIndex: number;
  readonly kind: 'switch_cover' | 'lob_reset' | 'net_poach' | 'side_gap';
  readonly chemistryDeltaHint: number;
  readonly summary: string;
}

export interface PerkActivationRecord {
  readonly eventIndex: number;
  readonly perkId: string;
  readonly athleteId: string;
  readonly triggerContext: string;
  readonly effectNote: string;
  readonly synergyId?: 'recovery_reset';
}

export interface MatchScoreEvent {
  readonly eventIndex: number;
  readonly pointNumber: number;
  readonly rallyLength: number;
  readonly rally?: RallyTrace;
  /** Context evaluated by the point model, not an individual stroke log. */
  readonly learningContext?: RallyContext;
  /** Opening return evaluated before the point outcome; other strokes remain illustrative. */
  readonly returnSetup?: ReturnSetup;
  /** Opt-in evaluated exchange; absent on immutable baseline replays. */
  readonly causalExchange?: CausalExchange;
  readonly winningPair: 'player_pair' | 'opponent_pair';
  readonly shotType:
    | 'serve'
    | 'lob'
    | 'bandeja'
    | 'vibora'
    | 'volley'
    | 'chiquita'
    | 'smash'
    | 'glass_return'
    | 'unforced_error';
  readonly scoreAfter: MatchScoreState;
  readonly commentary: string;
  readonly coordination?: PartnerCoordinationEvent;
  readonly perkActivation?: PerkActivationRecord;
  /** Delta-only evaluated situational specialization, not a stroke or guaranteed point. */
  readonly developmentEffect?: { readonly kind: 'agility_recovery' | 'control_setup'; readonly advantage: number };
  readonly tacticalDecisionApplied?: MatchDecisionInput;
}

export interface MatchPreviewEstimate {
  readonly contractVersion: typeof MATCH_CONTRACT_VERSION;
  readonly pairChemistry: number;
  readonly sideFit: 'natural' | 'adjusted';
  readonly keyStrengths: readonly string[];
  readonly keyTradeoffs: readonly string[];
  readonly readinessStatus: 'ready' | 'steady' | 'strained';
}

export interface ImmutableMatchResult {
  readonly contractVersion: typeof MATCH_CONTRACT_VERSION;
  readonly matchId: string;
  readonly seed: string;
  readonly mode: MatchMode;
  readonly ruleset: MatchRuleset;
  readonly playerPair: DoublesPairConfig;
  readonly opponentPair: DoublesPairConfig;
  readonly winnerPair: 'player_pair' | 'opponent_pair';
  readonly finalScore: MatchScoreState;
  readonly events: readonly MatchScoreEvent[];
  readonly perkActivations: readonly PerkActivationRecord[];
  readonly coordinationEvents: readonly PartnerCoordinationEvent[];
  readonly tacticalLog: TacticalMomentReservation;
  readonly settledAtMs: number;
  readonly careerXpAwarded: number;
  readonly cashPrizeCents: number;
  readonly ratingDelta: number;
}

// ---------------------------------------------------------------------------
// P00 Non-Authoritative Court Preview Snapshot (Explicitly $0 / 0 XP / 0 Rating)
// ---------------------------------------------------------------------------

export interface P00CourtPracticePreview {
  readonly contractVersion: typeof MATCH_CONTRACT_VERSION;
  readonly isPlaceholderPreview: true;
  readonly statusLabel: string;
  readonly engineTargetMilestone: 'P01 — Match Fun Lab';
  readonly grantsCashCents: 0;
  readonly grantsCareerXp: 0;
  readonly grantsRatingDelta: 0;
  readonly recordsCareerResult: false;
  readonly playerName: string;
  readonly playerSide: CourtSide;
  readonly partnerId: string;
  readonly partnerName: string;
  readonly partnerNickname: string;
  readonly partnerSide: CourtSide;
  readonly sideFit: 'natural' | 'adjusted';
  readonly chemistry: number;
  readonly racketName: string;
  readonly racketStyle: RacketSpecs['visualStyle'];
  readonly racketTradeoff: string;
  readonly playerAxes: Readonly<PrimaryAxes>;
  readonly partnerAxes: Readonly<PrimaryAxes>;
  readonly readinessStatus: 'ready' | 'steady' | 'strained';
  readonly synergySummary: string;
  readonly tacticalReservation: TacticalMomentReservation;
}

export function evaluateDoublesSynergy(
  playerSide: CourtSide,
  partnerPreferredSide: CourtSide,
  playerAxes: PrimaryAxes,
  partnerAxes: PrimaryAxes,
  chemistry: number,
): {
  partnerAssignedSide: CourtSide;
  sideFit: 'natural' | 'adjusted';
  synergySummary: string;
} {
  const partnerAssignedSide: CourtSide = playerSide === 'left' ? 'right' : 'left';
  const sideFit: 'natural' | 'adjusted' =
    partnerPreferredSide === partnerAssignedSide ? 'natural' : 'adjusted';

  const combinedPower = playerAxes.power + partnerAxes.power;
  const combinedAgility = playerAxes.agility + partnerAxes.agility;
  const combinedControl = playerAxes.control + partnerAxes.control;

  let focusText = 'Balanced all-court pair';
  if (combinedPower >= combinedAgility + 3 && combinedPower >= combinedControl + 3) {
    focusText = 'Aggressive net-pressure duo — watch defensive lobs';
  } else if (combinedControl >= combinedPower + 3 && combinedControl >= combinedAgility + 2) {
    focusText = 'Patient tempo pair — steady bandejas and placement';
  } else if (combinedAgility >= combinedPower + 3) {
    focusText = 'High-coverage retrievers — tough to break from the glass';
  }

  const sideText =
    sideFit === 'natural'
      ? `Natural court split (${playerSide === 'left' ? 'You Left · Partner Right' : 'Partner Left · You Right'})`
      : `Adjusted split — partner prefers ${partnerPreferredSide === 'left' ? 'Left (Revés)' : 'Right (Drive)'}`;

  return {
    partnerAssignedSide,
    sideFit,
    synergySummary: `${sideText}. ${focusText} (Chemistry ${Math.round(chemistry)}/100).`,
  };
}

/**
 * Pure read-only preview builder for P00 CourtScene and Court screen.
 * Strictly zero mutation and zero rewards until P01 Match Fun Lab is approved.
 */
export function createCourtPracticePreviewSnapshot(state: AthleteState): P00CourtPracticePreview {
  const partner =
    PARTNERS_CATALOG[state.selectedPartnerId] ?? Object.values(PARTNERS_CATALOG)[0]!;
  const racket =
    EQUIPMENT_CATALOG[state.equippedItems.racket] ?? EQUIPMENT_CATALOG['racket_starter']!;
  const racketSpecs: RacketSpecs = racket.racketSpecs ?? {
    shape: 'round',
    weightGrams: 355,
    balance: 'medium',
    powerMod: 0,
    controlMod: 0,
    maneuverabilityMod: 0,
    comfortMod: 0,
    fatiguePerMatchMod: 0,
    sweetSpotLabel: 'Forgiving',
    tradeoffSummary: 'Even starter feel with no specialization.',
    visualStyle: 'starter',
  };

  const chemistry = state.partnerChemistry[partner.id] ?? partner.baseChemistry;
  const syn = evaluateDoublesSynergy(
    state.preferredSide,
    partner.preferredSide,
    state.axes,
    partner.axes,
    chemistry,
  );

  const readinessStatus: 'ready' | 'steady' | 'strained' =
    state.readiness.energy < 25 || state.readiness.fatigue >= 70 || state.readiness.nutrition < 22
      ? 'strained'
      : state.readiness.energy >= 60 && state.readiness.fatigue <= 35
        ? 'ready'
        : 'steady';

  return {
    contractVersion: MATCH_CONTRACT_VERSION,
    isPlaceholderPreview: true,
    statusLabel: 'P00 Court Preview · P01 Match Engine Pending',
    engineTargetMilestone: 'P01 — Match Fun Lab',
    grantsCashCents: 0,
    grantsCareerXp: 0,
    grantsRatingDelta: 0,
    recordsCareerResult: false,
    playerName: state.athleteName,
    playerSide: state.preferredSide,
    partnerId: partner.id,
    partnerName: partner.name,
    partnerNickname: partner.nickname,
    partnerSide: syn.partnerAssignedSide,
    sideFit: syn.sideFit,
    chemistry,
    racketName: racket.name,
    racketStyle: racketSpecs.visualStyle,
    racketTradeoff: racketSpecs.tradeoffSummary,
    playerAxes: { ...state.axes },
    partnerAxes: { ...partner.axes },
    readinessStatus,
    synergySummary: syn.synergySummary,
    tacticalReservation: {
      backlogId: 'P05.TACTICAL-MOMENTS',
      supportedModes: ['auto', 'tactical', 'training'],
      maxMomentsPerMatch: 4,
      deterministicInputLog: [],
      mutatesPastEvents: false,
    },
  };
}
