/**
 * Data-driven rival scouting profiles, visual identities, 3-step circuit rival ladder,
 * and causal defeat playbooks.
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
export type RivalSpriteKey =
  | 'mateo'
  | 'sofia'
  | 'lucas'
  | 'elena'
  | 'rival_a'
  | 'rival_b'
  | 'mara'
  | 'rafi';

export interface RivalPortraitPerson {
  readonly skin: string;
  readonly hair: string;
  readonly jersey: string;
  readonly trim: string;
  readonly hairStyle: 'short' | 'bob' | 'swept' | 'band';
}

export interface RivalVisualIdentity {
  readonly monogram: string;
  readonly kitPrimary: string;
  readonly kitSecondary: string;
  readonly courtSprites: readonly [RivalSpriteKey, RivalSpriteKey];
  readonly duo: readonly [RivalPortraitPerson, RivalPortraitPerson];
}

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
  readonly visual: RivalVisualIdentity;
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
    visual: {
      monogram: 'ML',
      kitPrimary: '#E38A67',
      kitSecondary: '#F2CA7B',
      courtSprites: ['rival_a', 'rival_b'],
      duo: [
        { skin: '#EAB892', hair: '#3B2724', jersey: '#D97859', trim: '#FCE2B8', hairStyle: 'bob' },
        { skin: '#F0C7A1', hair: '#785035', jersey: '#D6A44B', trim: '#293740', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'NS',
      kitPrimary: '#76B5E8',
      kitSecondary: '#9784D6',
      courtSprites: ['mara', 'rafi'],
      duo: [
        { skin: '#F2C6A5', hair: '#2D243B', jersey: '#6B63A8', trim: '#CFE5FF', hairStyle: 'swept' },
        { skin: '#C98F68', hair: '#2A2A32', jersey: '#5383A6', trim: '#F2D79B', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'ID',
      kitPrimary: '#E66760',
      kitSecondary: '#F4C87A',
      courtSprites: ['elena', 'rival_a'],
      duo: [
        { skin: '#E5AE85', hair: '#2B1B1D', jersey: '#BA4A4D', trim: '#FAD48B', hairStyle: 'band' },
        { skin: '#D49A72', hair: '#241B19', jersey: '#CC5A47', trim: '#FFF1DD', hairStyle: 'swept' },
      ],
    },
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
    visual: {
      monogram: 'LH',
      kitPrimary: '#4FB8C4',
      kitSecondary: '#F0B66B',
      courtSprites: ['rival_b', 'rafi'],
      duo: [
        { skin: '#F0C5A2', hair: '#6A3D29', jersey: '#3A94A3', trim: '#FCE2B8', hairStyle: 'bob' },
        { skin: '#DBA47B', hair: '#2A2220', jersey: '#4E7D9E', trim: '#F4C87A', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'ME',
      kitPrimary: '#9B7BD4',
      kitSecondary: '#62BF94',
      courtSprites: ['mara', 'rival_b'],
      duo: [
        { skin: '#E3AE88', hair: '#2D2035', jersey: '#7B5EA8', trim: '#D8F2E5', hairStyle: 'swept' },
        { skin: '#C78E6A', hair: '#252124', jersey: '#596B8C', trim: '#F4C87A', hairStyle: 'band' },
      ],
    },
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
    visual: {
      monogram: 'AN',
      kitPrimary: '#E8A449',
      kitSecondary: '#D95F59',
      courtSprites: ['elena', 'rafi'],
      duo: [
        { skin: '#F3C8A4', hair: '#5A3422', jersey: '#D48C33', trim: '#FFF1DD', hairStyle: 'band' },
        { skin: '#D49A74', hair: '#1E1D24', jersey: '#495266', trim: '#F4C87A', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'VA',
      kitPrimary: '#63C2A4',
      kitSecondary: '#E8D2A6',
      courtSprites: ['mara', 'rival_a'],
      duo: [
        { skin: '#F0C7A8', hair: '#8D663E', jersey: '#3A8270', trim: '#F7E7C4', hairStyle: 'bob' },
        { skin: '#E0AE88', hair: '#47434B', jersey: '#3E5566', trim: '#9DE6C8', hairStyle: 'swept' },
      ],
    },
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
    visual: {
      monogram: 'CF',
      kitPrimary: '#8F9AE8',
      kitSecondary: '#D9E4F2',
      courtSprites: ['mara', 'rafi'],
      duo: [
        { skin: '#EAB996', hair: '#272638', jersey: '#5E68B0', trim: '#E4ECFA', hairStyle: 'swept' },
        { skin: '#C88D68', hair: '#1E202A', jersey: '#48526B', trim: '#9EE0FF', hairStyle: 'band' },
      ],
    },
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
    visual: {
      monogram: 'IR',
      kitPrimary: '#F7D496',
      kitSecondary: '#D95F59',
      courtSprites: ['elena', 'rival_b'],
      duo: [
        { skin: '#E8B38C', hair: '#26181A', jersey: '#B33B44', trim: '#FFE4A3', hairStyle: 'band' },
        { skin: '#D99F76', hair: '#211B18', jersey: '#D9A03C', trim: '#192229', hairStyle: 'swept' },
      ],
    },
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
    visual: {
      monogram: 'JR',
      kitPrimary: '#5BBF9B',
      kitSecondary: '#F0C778',
      courtSprites: ['rival_a', 'rafi'],
      duo: [
        { skin: '#EBB995', hair: '#2B2124', jersey: '#418C73', trim: '#F7D496', hairStyle: 'bob' },
        { skin: '#D49B74', hair: '#3B2820', jersey: '#C77A4A', trim: '#FFF1DD', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'TO',
      kitPrimary: '#76A6E0',
      kitSecondary: '#E8A449',
      courtSprites: ['mara', 'rival_b'],
      duo: [
        { skin: '#F0C7A5', hair: '#6A412C', jersey: '#4B78B0', trim: '#F4C87A', hairStyle: 'swept' },
        { skin: '#C48A64', hair: '#211E22', jersey: '#475D73', trim: '#8CE0C4', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'EB',
      kitPrimary: '#E37A74',
      kitSecondary: '#F4C87A',
      courtSprites: ['elena', 'rival_a'],
      duo: [
        { skin: '#EDBC98', hair: '#3B2320', jersey: '#C45252', trim: '#FFE4A3', hairStyle: 'band' },
        { skin: '#DEAB86', hair: '#4F3524', jersey: '#BD7844', trim: '#FFF1DD', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'DS',
      kitPrimary: '#E8B154',
      kitSecondary: '#68B6D6',
      courtSprites: ['rival_b', 'rafi'],
      duo: [
        { skin: '#D9A079', hair: '#262020', jersey: '#C48C37', trim: '#FFF1DD', hairStyle: 'swept' },
        { skin: '#F0C5A2', hair: '#7D4E2E', jersey: '#4B88A8', trim: '#FCE2B8', hairStyle: 'bob' },
      ],
    },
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
    visual: {
      monogram: 'KT',
      kitPrimary: '#869CE8',
      kitSecondary: '#79E0C4',
      courtSprites: ['mara', 'rafi'],
      duo: [
        { skin: '#F2C9A8', hair: '#242230', jersey: '#5D6FA8', trim: '#A8F0DB', hairStyle: 'bob' },
        { skin: '#CFA07C', hair: '#2E2623', jersey: '#3E6B78', trim: '#F4C87A', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'NB',
      kitPrimary: '#DE6E5B',
      kitSecondary: '#E8C587',
      courtSprites: ['rival_a', 'elena'],
      duo: [
        { skin: '#E6B28B', hair: '#2E201D', jersey: '#B84D42', trim: '#F7D496', hairStyle: 'band' },
        { skin: '#C48C67', hair: '#211D1E', jersey: '#524A5C', trim: '#F09D8B', hairStyle: 'short' },
      ],
    },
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
    visual: {
      monogram: 'HM',
      kitPrimary: '#F7D496',
      kitSecondary: '#62BF94',
      courtSprites: ['elena', 'rival_b'],
      duo: [
        { skin: '#F2C8A6', hair: '#201D26', jersey: '#C9963A', trim: '#FFF5DC', hairStyle: 'band' },
        { skin: '#D9A07A', hair: '#251E1B', jersey: '#2E6E5E', trim: '#F7D496', hairStyle: 'swept' },
      ],
    },
  },
  // Delta post-career invitations. Original identities reuse licensed project sprites.
  'Yara & Noa': {
    rivalName: 'Yara & Noa', styleLabel: 'Glass Cup · Retrievers', styleKind: 'glass_retrievers', isHeadline: true,
    signatureWeapon: 'Long glass recoveries that turn a short ball into a counterattack.',
    counterHint: 'Finish at the net before they reset; overhead pressure is an option, not a guarantee.',
    recommendedPlan: 'net_pressure', recommendedPartnerId: 'partner_lucas', recommendedDrillId: 'train_strength_circuit',
    visual: { monogram:'YN', kitPrimary:'#76B5E8', kitSecondary:'#9784D6', courtSprites:['mara','rafi'], duo:[
      { skin:'#D7A180', hair:'#292333', jersey:'#537DAD', trim:'#D7F1F5', hairStyle:'band' },
      { skin:'#F0C4A0', hair:'#735039', jersey:'#7164A6', trim:'#CFE5FF', hairStyle:'bob' },
    ] },
  },
  'Jules & Ren': {
    rivalName: 'Jules & Ren', styleLabel: 'Overhead Cup · Net attackers', styleKind: 'net_crushers', isHeadline: true,
    signatureWeapon: 'Pressure at the net and decisive overheads on short lobs.',
    counterHint: 'Use deep returns and high lobs to make their attacking position less comfortable.',
    recommendedPlan: 'patient_defense', recommendedPartnerId: 'partner_sofia', recommendedDrillId: 'train_park_run',
    visual: { monogram:'JR', kitPrimary:'#E79561', kitSecondary:'#E4C779', courtSprites:['rival_a','elena'], duo:[
      { skin:'#C98F69', hair:'#292220', jersey:'#C36C42', trim:'#F5D28F', hairStyle:'swept' },
      { skin:'#E6B18B', hair:'#382423', jersey:'#A14D58', trim:'#FBE6AC', hairStyle:'short' },
    ] },
  },
  'Aya & Emil': {
    rivalName: 'Aya & Emil', styleLabel: 'Precision Cup · Placement specialists', styleKind: 'all_round', isHeadline: true,
    signatureWeapon: 'Controlled placement and disciplined court coverage.',
    counterHint: 'Build points patiently, keep returns deep, and change pace when a real opening appears.',
    recommendedPlan: 'balanced', recommendedPartnerId: 'partner_mateo', recommendedDrillId: 'train_wall_drills',
    visual: { monogram:'AE', kitPrimary:'#79C7A7', kitSecondary:'#E8CB86', courtSprites:['sofia','lucas'], duo:[
      { skin:'#D5A180', hair:'#2B2835', jersey:'#398B78', trim:'#DAE8C5', hairStyle:'bob' },
      { skin:'#EFC29B', hair:'#654637', jersey:'#668D72', trim:'#F2D28B', hairStyle:'swept' },
    ] },
  },
};

function buildFallbackVisual(rivalName: string, styleKind: RivalStyleKind): RivalVisualIdentity {
  const parts = rivalName.split('&').map((s) => s.trim());
  const monogram = ((parts[0]?.[0] ?? 'R') + (parts[1]?.[0] ?? 'P')).toUpperCase();
  if (styleKind === 'net_crushers') {
    return {
      monogram,
      kitPrimary: '#E37A74',
      kitSecondary: '#F4C87A',
      courtSprites: ['elena', 'rival_a'],
      duo: [
        { skin: '#EBB995', hair: '#2C1E1C', jersey: '#BD4F4D', trim: '#F7D496', hairStyle: 'band' },
        { skin: '#D69D76', hair: '#241E1C', jersey: '#C77A4A', trim: '#FFF1DD', hairStyle: 'short' },
      ],
    };
  }
  if (styleKind === 'glass_retrievers') {
    return {
      monogram,
      kitPrimary: '#76B5E8',
      kitSecondary: '#9784D6',
      courtSprites: ['mara', 'rafi'],
      duo: [
        { skin: '#F0C6A4', hair: '#2B2438', jersey: '#5A6DA8', trim: '#CFE5FF', hairStyle: 'swept' },
        { skin: '#CE9670', hair: '#25242B', jersey: '#4E7D9E', trim: '#F4C87A', hairStyle: 'short' },
      ],
    };
  }
  return {
    monogram,
    kitPrimary: '#E38A67',
    kitSecondary: '#F2CA7B',
    courtSprites: ['rival_a', 'rival_b'],
    duo: [
      { skin: '#EAB892', hair: '#3B2724', jersey: '#D97859', trim: '#FCE2B8', hairStyle: 'bob' },
      { skin: '#F0C7A1', hair: '#785035', jersey: '#D6A44B', trim: '#293740', hairStyle: 'short' },
    ],
  };
}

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
      visual: buildFallbackVisual(rivalName, 'net_crushers'),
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
      visual: buildFallbackVisual(rivalName, 'glass_retrievers'),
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
    visual: buildFallbackVisual(rivalName, 'all_round'),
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
