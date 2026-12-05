/**
 * Data-driven rival scouting profiles, 3-step circuit rival ladder, and causal defeat playbooks.
 * Pure derivations over existing competition tiers and match receipts (zero save-schema impact).
 */

import { ECONOMY } from '../../content/catalogs/economyConfig';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { competitionProgress, tierOpponent } from './competitionLadder';
import { leagueSeason, LOCAL_FIXTURES } from './localLeague';
import type { PracticeMatch } from './practiceMatch';
import type { MatchPlan } from './rallyTrace';
import type { AthleteState, PrimaryAxes } from '../types';

export type RivalStyleKind = 'all_round' | 'glass_retrievers' | 'net_crushers';

export interface RivalProfile {
  readonly rivalName: string;
  readonly styleLabel: string;
  readonly styleKind: RivalStyleKind;
  readonly isHeadline: boolean;
  readonly signatureWeapon: string;
  readonly counterHint: string;
  readonly recommendedPlan: MatchPlan;
  readonly recommendedPartnerId: 'partner_mateo' | 'partner_sofia' | 'partner_lucas';
  readonly recommendedDrillId: 'train_wall_drills' | 'train_park_run' | 'train_strength_circuit';
}

export interface CircuitLadderStep {
  readonly slot: 0 | 1 | 2;
  readonly fixtureId: string;
  readonly eventName: string;
  readonly rivalName: string;
  readonly prizeCents: number;
  readonly axes: Readonly<PrimaryAxes>;
  readonly profile: RivalProfile;
  readonly status: 'played' | 'next' | 'upcoming';
  readonly seasonWon: boolean | null;
  readonly careerWins: number;
  readonly careerLosses: number;
}

export interface ComebackPlaybook {
  readonly headline: string;
  readonly causeSummary: string;
  readonly counterMoves: readonly string[];
  readonly recommendedDrillId: 'train_wall_drills' | 'train_park_run' | 'train_strength_circuit';
  readonly recommendedPlan: MatchPlan;
  readonly suggestedPartnerId?: string;
}

const RIVAL_PROFILES: Readonly<Record<string, RivalProfile>> = {
  // Local Circuit
  'Mia & Leo': {
    rivalName: 'Mia & Leo',
    styleLabel: 'Club Regulars',
    styleKind: 'all_round',
    isHeadline: false,
    signatureWeapon: 'Steady cross-court rallies that punish rushed mistakes.',
    counterHint: 'Keep unforced errors low — balanced tempo or clean volleys open the court.',
    recommendedPlan: 'balanced',
    recommendedPartnerId: 'partner_mateo',
    recommendedDrillId: 'train_wall_drills',
  },
  'Nora & Sam': {
    rivalName: 'Nora & Sam',
    styleLabel: 'Glass Retrievers',
    styleKind: 'glass_retrievers',
    isHeadline: false,
    signatureWeapon: 'Relentless back-wall returns that turn flat attacks into counters.',
    counterHint: 'Press the net with heavier overheads or out-steady them with deeper lobs.',
    recommendedPlan: 'net_pressure',
    recommendedPartnerId: 'partner_lucas',
    recommendedDrillId: 'train_strength_circuit',
  },
  'Inez & Dani': {
    rivalName: 'Inez & Dani',
    styleLabel: 'Net Crushers',
    styleKind: 'net_crushers',
    isHeadline: true,
    signatureWeapon: 'Heavy smashes and biting víboras whenever a lob lands short.',
    counterHint: 'Defend deep, float high lobs past their reach, and make them chase.',
    recommendedPlan: 'patient_defense',
    recommendedPartnerId: 'partner_sofia',
    recommendedDrillId: 'train_park_run',
  },

  // Regional Circuit
  'Lina & Hugo': {
    rivalName: 'Lina & Hugo',
    styleLabel: 'Tempo Switchers',
    styleKind: 'all_round',
    isHeadline: false,
    signatureWeapon: 'Crisp coastal transition play that punishes short returns.',
    counterHint: 'Arrive fresh with clean Control and keep returns deep to neutralize their net rush.',
    recommendedPlan: 'balanced',
    recommendedPartnerId: 'partner_mateo',
    recommendedDrillId: 'train_wall_drills',
  },
  'Mara & Elias': {
    rivalName: 'Mara & Elias',
    styleLabel: 'Wall Tacticians',
    styleKind: 'glass_retrievers',
    isHeadline: false,
    signatureWeapon: 'Tireless glass defense and deep chiquitas that stretch long rallies.',
    counterHint: 'Bring overhead punch and take the net early — don’t get dragged into endless corners.',
    recommendedPlan: 'net_pressure',
    recommendedPartnerId: 'partner_lucas',
    recommendedDrillId: 'train_strength_circuit',
  },
  'Alba & Nico': {
    rivalName: 'Alba & Nico',
    styleLabel: 'Overhead Kings',
    styleKind: 'net_crushers',
    isHeadline: true,
    signatureWeapon: 'Tour-pace smashes that close points fast from mid-court.',
    counterHint: 'Absorb their pace with Patient defense, crisp lobs, and a steady right-side partner.',
    recommendedPlan: 'patient_defense',
    recommendedPartnerId: 'partner_sofia',
    recommendedDrillId: 'train_park_run',
  },

  // Champions Circuit
  'Vera & Axel': {
    rivalName: 'Vera & Axel',
    styleLabel: 'Tour Veterans',
    styleKind: 'all_round',
    isHeadline: false,
    signatureWeapon: 'Balanced tour discipline with almost no free points.',
    counterHint: 'High partner chemistry and a timely bench changeover decide tight games.',
    recommendedPlan: 'balanced',
    recommendedPartnerId: 'partner_mateo',
    recommendedDrillId: 'train_wall_drills',
  },
  'Clara & Felix': {
    rivalName: 'Clara & Felix',
    styleLabel: 'Phantom Defenders',
    styleKind: 'glass_retrievers',
    isHeadline: false,
    signatureWeapon: 'Lightning back-glass saves that steal momentum on big points.',
    counterHint: 'Pair Power with clean volleys to finish before they reset the point.',
    recommendedPlan: 'net_pressure',
    recommendedPartnerId: 'partner_lucas',
    recommendedDrillId: 'train_strength_circuit',
  },
  'Iris & Rafael': {
    rivalName: 'Iris & Rafael',
    styleLabel: 'World Finalists',
    styleKind: 'net_crushers',
    isHeadline: true,
    signatureWeapon: 'Blistering tour overheads paired with surgical net control.',
    counterHint: 'Defend deep, minimize errors, and pick your changeover pivot carefully.',
    recommendedPlan: 'patient_defense',
    recommendedPartnerId: 'partner_sofia',
    recommendedDrillId: 'train_park_run',
  },

  // Cup Rivals
  'Jade & Rui': {
    rivalName: 'Jade & Rui',
    styleLabel: 'Cup Qualifiers',
    styleKind: 'all_round',
    isHeadline: false,
    signatureWeapon: 'Energetic cup openers who thrive on fast starts.',
    counterHint: 'Keep your opening returns deep and settle into a steady rhythm.',
    recommendedPlan: 'balanced',
    recommendedPartnerId: 'partner_mateo',
    recommendedDrillId: 'train_wall_drills',
  },
  'Tess & Omar': {
    rivalName: 'Tess & Omar',
    styleLabel: 'Semifinal Grinders',
    styleKind: 'glass_retrievers',
    isHeadline: false,
    signatureWeapon: 'Patient back-wall retrieval built for knockout pressure.',
    counterHint: 'Step forward on short balls and finish overheads cleanly.',
    recommendedPlan: 'net_pressure',
    recommendedPartnerId: 'partner_lucas',
    recommendedDrillId: 'train_strength_circuit',
  },
  'Eva & Ben': {
    rivalName: 'Eva & Ben',
    styleLabel: 'Regional Cup Finalists',
    styleKind: 'net_crushers',
    isHeadline: true,
    signatureWeapon: 'Aggressive net volleys and decisive cup-final overheads.',
    counterHint: 'Stay composed, float deep lobs, and protect your errors on golden points.',
    recommendedPlan: 'patient_defense',
    recommendedPartnerId: 'partner_sofia',
    recommendedDrillId: 'train_park_run',
  },
  'Dario & Sol': {
    rivalName: 'Dario & Sol',
    styleLabel: 'Elite Strikers',
    styleKind: 'all_round',
    isHeadline: false,
    signatureWeapon: 'Sharp all-court pace with quick net poaching.',
    counterHint: 'Protect the middle and keep your returns deep.',
    recommendedPlan: 'balanced',
    recommendedPartnerId: 'partner_mateo',
    recommendedDrillId: 'train_wall_drills',
  },
  'Kira & Tomas': {
    rivalName: 'Kira & Tomas',
    styleLabel: 'Glass Specialists',
    styleKind: 'glass_retrievers',
    isHeadline: false,
    signatureWeapon: 'High-speed glass counters that flip defense into winners.',
    counterHint: 'Commit to net pressure and cut off their back-wall angles.',
    recommendedPlan: 'net_pressure',
    recommendedPartnerId: 'partner_lucas',
    recommendedDrillId: 'train_strength_circuit',
  },
  'Noa & Bruno': {
    rivalName: 'Noa & Bruno',
    styleLabel: 'Tour Powerhouse',
    styleKind: 'net_crushers',
    isHeadline: false,
    signatureWeapon: 'Relentless smashes and heavy first volleys.',
    counterHint: 'Absorb pace with Patient defense and high lobs.',
    recommendedPlan: 'patient_defense',
    recommendedPartnerId: 'partner_sofia',
    recommendedDrillId: 'train_park_run',
  },
  'Hana & Marco': {
    rivalName: 'Hana & Marco',
    styleLabel: 'Elite Cup Champions',
    styleKind: 'net_crushers',
    isHeadline: true,
    signatureWeapon: 'Championship precision and fearless overheads under pressure.',
    counterHint: 'Bring full readiness, deep defense, and your strongest partner chemistry.',
    recommendedPlan: 'patient_defense',
    recommendedPartnerId: 'partner_sofia',
    recommendedDrillId: 'train_wall_drills',
  },
};

export function getRivalProfile(rivalName: string, axes?: Readonly<PrimaryAxes>): RivalProfile {
  const known = RIVAL_PROFILES[rivalName];
  if (known) return known;

  // Deterministic fallback for any custom/practice opponent
  if (axes && axes.power >= axes.agility + 2) {
    return {
      rivalName,
      styleLabel: 'Net Crushers',
      styleKind: 'net_crushers',
      isHeadline: false,
      signatureWeapon: 'Heavy overheads and aggressive net pressure.',
      counterHint: 'Defend deep with lobs and steady footwork.',
      recommendedPlan: 'patient_defense',
      recommendedPartnerId: 'partner_sofia',
      recommendedDrillId: 'train_park_run',
    };
  }
  if (axes && axes.agility >= axes.power + 2) {
    return {
      rivalName,
      styleLabel: 'Glass Retrievers',
      styleKind: 'glass_retrievers',
      isHeadline: false,
      signatureWeapon: 'Relentless back-wall retrieval and long rallies.',
      counterHint: 'Take the net early and finish with heavy overheads.',
      recommendedPlan: 'net_pressure',
      recommendedPartnerId: 'partner_lucas',
      recommendedDrillId: 'train_strength_circuit',
    };
  }
  return {
    rivalName,
    styleLabel: 'Club Pair',
    styleKind: 'all_round',
    isHeadline: false,
    signatureWeapon: 'Balanced court coverage and steady rallies.',
    counterHint: 'Stay sharp on errors and use your changeover call to shift tempo.',
    recommendedPlan: 'balanced',
    recommendedPartnerId: 'partner_mateo',
    recommendedDrillId: 'train_wall_drills',
  };
}

/**
 * Pure 3-rival circuit roadmap derived from existing league progress and recorded results.
 */
export function getCircuitRivalLadder(state: AthleteState): readonly CircuitLadderStep[] {
  const { tier } = competitionProgress(state);
  const season = leagueSeason(state);
  const seasonStartOrdinal = Math.floor(state.league.totalPlayed / 3) * 3;
  const activeSlot = state.league.totalPlayed % 3;
  const boost = Math.min(tier.id === 'local' ? 2 : tier.id === 'regional' ? 4 : 6, season - 1);

  return ([0, 1, 2] as const).map((slot) => {
    const base = LOCAL_FIXTURES[slot]!;
    const special = tierOpponent(tier.id, slot);
    const eventName = special?.name ?? base.name;
    const rivalName = special?.rival ?? base.rival;
    const axes: PrimaryAxes = {
      power: base.axes.power + boost + (special?.delta.power ?? 0),
      agility: base.axes.agility + boost + (special?.delta.agility ?? 0),
      control: base.axes.control + boost + (special?.delta.control ?? 0),
    };
    const prizeCents =
      base.prizeCents +
      Math.min(ECONOMY.leagueCurve.maxSteps, season - 1) * ECONOMY.leagueCurve.stepCents;
    const profile = getRivalProfile(rivalName, axes);
    const matchesVsRival = state.league.results.filter(
      (r) => r.match.opponentName === rivalName,
    );
    const careerWins = matchesVsRival.filter((r) => r.match.winner === 'player_pair').length;
    const careerLosses = matchesVsRival.length - careerWins;
    const seasonReceipt = state.league.results.find((r) => r.ordinal === seasonStartOrdinal + slot);
    const status: CircuitLadderStep['status'] =
      slot < activeSlot ? 'played' : slot === activeSlot ? 'next' : 'upcoming';

    return {
      slot,
      fixtureId: base.id,
      eventName,
      rivalName,
      prizeCents,
      axes,
      profile,
      status,
      seasonWon: seasonReceipt ? seasonReceipt.match.winner === 'player_pair' : null,
      careerWins,
      careerLosses,
    };
  });
}

function planLabel(plan: MatchPlan): string {
  if (plan === 'net_pressure') return 'Net pressure';
  if (plan === 'patient_defense') return 'Patient defense';
  return 'Balanced';
}

/**
 * Builds a specific, causal post-defeat comeback playbook from recorded match telemetry + rival style.
 * Never fabricates causes or promises guaranteed wins.
 */
export function diagnoseMatchDefeat(
  state: AthleteState,
  match: PracticeMatch,
  rivalAxes?: Readonly<PrimaryAxes>,
): ComebackPlaybook {
  const profile = getRivalProfile(match.opponentName, rivalAxes);
  const losses = match.events.filter((e) => e.winningPair === 'opponent_pair');
  const totalPoints = Math.max(1, match.events.length);
  const errorCount = losses.filter((e) => e.shotType === 'unforced_error').length;
  const teamGaps = match.events.filter((e) => e.coordination?.kind === 'side_gap').length;
  const lostByShot = Object.entries(
    losses.reduce<Record<string, number>>((counts, e) => {
      counts[e.shotType] = (counts[e.shotType] ?? 0) + 1;
      return counts;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const topShot = lostByShot[0]?.[0];
  const topShotCount = lostByShot[0]?.[1] ?? 0;

  const partner = PARTNERS_CATALOG[state.selectedPartnerId];
  const sameSideConflict = partner ? partner.preferredSide === state.preferredSide : false;
  const lowReadiness = state.readiness.energy < 40 || state.readiness.fatigue >= 55;
  const activePlan = match.tacticalShift ?? match.plan ?? 'balanced';

  let headline = `${match.opponentName} edged you out in a tight set`;
  let causeSummary = `${profile.styleLabel} kept the pressure on late in the set.`;
  let recommendedDrillId: ComebackPlaybook['recommendedDrillId'] = profile.recommendedDrillId;

  if (errorCount >= 4 && errorCount >= topShotCount) {
    headline = `Unforced errors handed ${match.opponentName} ${errorCount} free points`;
    causeSummary = lowReadiness
      ? 'Arriving low on freshness raised your error rate in longer exchanges.'
      : 'Tighter Control and calmer point construction will keep those points in play.';
    recommendedDrillId = 'train_wall_drills';
  } else if (topShot === 'smash' || topShot === 'vibora') {
    headline = `${match.opponentName} punished short balls with overheads (${topShotCount} pts)`;
    causeSummary = `${profile.styleLabel} feast when they control the net — push them back or match their punch.`;
    recommendedDrillId = profile.styleKind === 'net_crushers' ? 'train_park_run' : 'train_strength_circuit';
  } else if (topShot === 'glass_return' || topShot === 'lob') {
    headline = `${match.opponentName} outlasted you off the back glass (${topShotCount} pts)`;
    causeSummary = 'Their retrieval stretched rallies until openings appeared.';
    recommendedDrillId = 'train_park_run';
  } else if (topShot === 'volley' || topShot === 'bandeja') {
    headline = `${match.opponentName} controlled the net exchange (${topShotCount} pts)`;
    causeSummary = 'Deep returns and steadier Control keep them from stepping in on easy volleys.';
    recommendedDrillId = 'train_wall_drills';
  } else if (teamGaps >= 2 || sameSideConflict) {
    headline = `Court-side overlap cost your pair key points`;
    causeSummary = `${partner?.name ?? 'Your partner'} prefers the same side as you, leaving open gaps on tough balls.`;
    recommendedDrillId = 'train_wall_drills';
  }

  const counterMoves: string[] = [];

  if (activePlan !== profile.recommendedPlan) {
    counterMoves.push(
      `Switch to ${planLabel(profile.recommendedPlan)} (at match start or bench changeover) against ${profile.styleLabel}.`,
    );
  } else {
    counterMoves.push(profile.counterHint);
  }

  const recommendedPartner = PARTNERS_CATALOG[profile.recommendedPartnerId];
  let suggestedPartnerId: string | undefined;
  if (sameSideConflict) {
    const naturalPartner = Object.values(PARTNERS_CATALOG).find(
      (p) => p.preferredSide !== state.preferredSide,
    );
    if (naturalPartner) {
      suggestedPartnerId = naturalPartner.id;
      counterMoves.push(
        `Pair with ${naturalPartner.name} (${naturalPartner.preferredSide === 'left' ? 'Left' : 'Right'}) or switch your court side for a natural pair split.`,
      );
    }
  } else if (
    recommendedPartner &&
    recommendedPartner.id !== state.selectedPartnerId &&
    recommendedPartner.preferredSide !== state.preferredSide
  ) {
    suggestedPartnerId = recommendedPartner.id;
    const roleLabel = recommendedPartner.archetype.replaceAll('_', ' ');
    counterMoves.push(
      `Try pairing with ${recommendedPartner.name} (${roleLabel}) to better match ${match.opponentName} with a natural pair split.`,
    );
  } else if (
    recommendedPartner &&
    recommendedPartner.id !== state.selectedPartnerId &&
    recommendedPartner.preferredSide === state.preferredSide
  ) {
    suggestedPartnerId = recommendedPartner.id;
    const roleLabel = recommendedPartner.archetype.replaceAll('_', ' ');
    const altSide = recommendedPartner.preferredSide === 'left' ? 'Right (Drive)' : 'Left (Revés)';
    counterMoves.push(
      `Consider pairing with ${recommendedPartner.name} (${roleLabel}) and switching to ${altSide} to keep a natural pair split.`,
    );
  }

  if (lowReadiness) {
    counterMoves.push('Tap Freshen Up (free) before the rematch so fatigue does not trigger late errors.');
  } else if (errorCount / totalPoints >= 0.16) {
    counterMoves.push('Run Solo Wall Rally Drills (16s · Free) to sharpen Control and cut unforced errors.');
  } else {
    const drillLabel =
      recommendedDrillId === 'train_strength_circuit'
        ? 'Club Strength Circuit (22s · Free) to boost Power'
        : recommendedDrillId === 'train_park_run'
          ? 'Seaside Footwork Run (20s · Free) to boost Agility'
          : 'Solo Wall Rally Drills (16s · Free) to boost Control';
    counterMoves.push(`Build an edge with ${drillLabel}, then test it in a free Sparring Rematch.`);
  }

  return {
    headline,
    causeSummary,
    counterMoves: counterMoves.slice(0, 3),
    recommendedDrillId,
    recommendedPlan: profile.recommendedPlan,
    suggestedPartnerId,
  };
}
