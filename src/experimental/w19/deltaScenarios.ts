/**
 * W19.D — 11 Equivalent Owner Playtest Scenarios for Variant Delta (and mapped cleanly to Alpha/Beta/Gamma).
 * Lets the owner immediately experience every key lifecycle beat without repeating setup grind.
 */

import { creditCash } from '../../core/economy/ledger';
import {
  advanceDeltaClock,
  createInitialDeltaState,
  DELTA_RIVALS,
  playDeltaRivalMatch,
  purchaseGearSteps,
  signDeltaPartner,
  startRoomUpgrade,
  trainBaseAxisWithXp,
  type DeltaState,
} from './deltaEngine';
import type { ScenarioId as W181ScenarioId } from '../w181/scenarios';

export type DeltaScenarioId =
  | 'fresh_start'
  | 'accumulated_income'
  | 'first_investment'
  | 'gear_milestone'
  | 'parallel_development'
  | 'strong_rival'
  | 'defeat_and_prep'
  | 'victory_higher_income'
  | 'new_mechanic_discovery'
  | 'partner_narrative_milestone'
  | 'offline_return_8h';

export interface DeltaScenarioMeta {
  readonly id: DeltaScenarioId;
  readonly label: string;
  readonly shortHint: string;
  readonly mappedW181Scenario: W181ScenarioId;
}

export const W19_SCENARIOS: readonly DeltaScenarioMeta[] = [
  {
    id: 'fresh_start',
    label: '1. Fresh Start',
    shortHint: 'Day-one amateur with Coach Rosa’s scuffed racket, Youth Grant ($36/hr) & Mia & Leo ahead.',
    mappedW181Scenario: 'fresh_start',
  },
  {
    id: 'accumulated_income',
    label: '2. Accumulated Income',
    shortHint: 'Stipend vault full ($144 ready to collect!) from your Municipal Youth Grant — one tap to claim & reinvest.',
    mappedW181Scenario: 'affordable_upgrade',
  },
  {
    id: 'first_investment',
    label: '3. First Investment (Bulk & Micro)',
    shortHint: '$260 cash + 95 Unified XP ready to test 1x / 10x / Next Milestone gear tuning and base stat upgrades.',
    mappedW181Scenario: 'affordable_upgrade',
  },
  {
    id: 'gear_milestone',
    label: '4. Gear Class Milestone',
    shortHint: 'Racket at Lv 4.4 — one tap promotes it to Club Class (Lv 5) with a 15s non-blocking workshop timer!',
    mappedW181Scenario: 'affordable_upgrade',
  },
  {
    id: 'parallel_development',
    label: '5. Parallel Development',
    shortHint: 'Continuing Stipend ($90/hr) + Parallel Agility Training + Room Rebound Board running together while you play.',
    mappedW181Scenario: 'prep_and_rematch',
  },
  {
    id: 'strong_rival',
    label: '6. Strong Rival (Local Champion)',
    shortHint: 'Ready to challenge Municipal Champions Inez & Dani for the $210/hr Local Pro Contract & Club Agent.',
    mappedW181Scenario: 'strong_rival',
  },
  {
    id: 'defeat_and_prep',
    label: '7. Defeat & Preparation',
    shortHint: 'Just edged out by Inez & Dani — spend earned XP/perks/cash to close the gap and immediately rematch.',
    mappedW181Scenario: 'meaningful_defeat',
  },
  {
    id: 'victory_higher_income',
    label: '8. Victory & Higher Income',
    shortHint: 'Fresh off winning the Local Title! Local Pro Contract ($210/hr), 8h Club Agent & Club-District Flat unlocked.',
    mappedW181Scenario: 'earned_milestone',
  },
  {
    id: 'new_mechanic_discovery',
    label: '9. New Mechanic Discovery',
    shortHint: 'Nora & Sam defeated: Court Shoes equipment track and the Fable-style Perk Forge just unlocked with 150 XP!',
    mappedW181Scenario: 'earned_milestone',
  },
  {
    id: 'partner_narrative_milestone',
    label: '10. Partner & Narrative Milestone',
    shortHint: 'Story Chapter 2 ("Notice on the Corkboard") active — pick your permanent doubles partner from 3 archetypes.',
    mappedW181Scenario: 'prep_and_rematch',
  },
  {
    id: 'offline_return_8h',
    label: '11. Simulated 8h Return',
    shortHint: 'Club Agent unlocked (8h Vault Cap). Tap Simulate 8h Return for instant deterministic stipend + training XP!',
    mappedW181Scenario: 'offline_return_8h',
  },
];

const BASE_NOW = 1_760_000_000_000;

export function buildDeltaScenario(id: DeltaScenarioId): DeltaState {
  const base = createInitialDeltaState('cafe_runner', BASE_NOW, 'Alex', true);

  if (id === 'fresh_start') {
    return base;
  }

  if (id === 'accumulated_income') {
    // 4h elapsed -> full $144 vault waiting to be collected
    return advanceDeltaClock({ ...base, activeBeatId: null, seenBeatIds: ['beat_cracked_grip'] }, 4 * 3600);
  }

  if (id === 'first_investment') {
    const cred = creditCash(base.ledger, 12_000, 'w19_scen_first_inv');
    return {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 105,
      lifetimeXpEarned: 105,
      activeBeatId: null,
      seenBeatIds: ['beat_cracked_grip'],
      recentLog: ['Test 1×, 10×, Next Milestone, or Max on your Racket and spend Unified XP on stats!'],
    };
  }

  if (id === 'gear_milestone') {
    const cred = creditCash(base.ledger, 38_000, 'w19_scen_milestone');
    let s: DeltaState = {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 85,
      activeBeatId: null,
      seenBeatIds: ['beat_cracked_grip'],
      gear: {
        ...base.gear,
        racket: {
          ...base.gear.racket,
          level: 4,
          microStep: 4, // 1 step away from Lv 5 Club Class promotion!
        },
      },
      recentLog: ['Racket is at Lv 4.4 — tap Promote to Club Class (Lv 5) to see the non-blocking 15s workshop!'],
    };
    return s;
  }

  if (id === 'parallel_development') {
    const cred = creditCash(base.ledger, 22_000, 'w19_scen_parallel');
    let s: DeltaState = {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 90,
      contractIndex: 1,
      unlockedRivalIndex: 1,
      defeatedRivalIds: ['rival_mia_leo'],
      totalWins: 1,
      matchSeq: 1,
      vaultedCashCents: 4_500,
      discovery: {
        ...base.discovery,
        trainingUnlocked: true,
        partnerBoardUnlocked: true,
      },
      partnerMode: 'signed',
      signedPartnerId: 'partner_mateo',
      activeBeatId: null,
      seenBeatIds: ['beat_cracked_grip', 'beat_corkboard_notice'],
    };
    const started = startRoomUpgrade(s, 'room_rebound_wall');
    return {
      ...started.state,
      recentLog: ['3 calm parallel tracks active: $90/hr Stipend + Agility Training + Rebound Board install!'],
    };
  }

  if (id === 'strong_rival') {
    const cred = creditCash(base.ledger, 18_000, 'w19_scen_strong');
    return {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 140,
      lifetimeXpEarned: 360,
      baseAxes: { power: 7, agility: 8, control: 7 },
      contractIndex: 1,
      unlockedRivalIndex: 2,
      defeatedRivalIds: ['rival_mia_leo', 'rival_nora_sam'],
      totalWins: 3,
      matchSeq: 4,
      vaultedCashCents: 9_000,
      gear: {
        racket: { ...base.gear.racket, level: 7, microStep: 2 },
        shoes: { ...base.gear.shoes, level: 5, microStep: 0 },
      },
      partnerMode: 'signed',
      signedPartnerId: 'partner_sofia',
      discovery: {
        ...base.discovery,
        trainingUnlocked: true,
        partnerBoardUnlocked: true,
        shoesUnlocked: true,
        perkForgeUnlocked: true,
      },
      activeBeatId: null,
      seenBeatIds: ['beat_cracked_grip', 'beat_corkboard_notice', 'beat_perk_and_shoes'],
      recentLog: ['Municipal Champions Inez & Dani await! Defeating them unlocks $210/hr & Club Agent Elena.'],
    };
  }

  if (id === 'defeat_and_prep') {
    // Under-tuned athlete loses a real simulated set to Inez & Dani, then has cash + XP ready to prep & rematch
    const cred = creditCash(base.ledger, 24_000, 'w19_scen_defeat');
    const pre: DeltaState = {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 180,
      lifetimeXpEarned: 380,
      baseAxes: { power: 6, agility: 7, control: 6 },
      contractIndex: 1,
      unlockedRivalIndex: 2,
      defeatedRivalIds: ['rival_mia_leo', 'rival_nora_sam'],
      totalWins: 2,
      matchSeq: 2,
      gear: {
        racket: { ...base.gear.racket, level: 4, microStep: 2 },
        shoes: { ...base.gear.shoes, level: 2, microStep: 0 },
      },
      partnerMode: 'signed',
      signedPartnerId: 'partner_mateo',
      discovery: {
        ...base.discovery,
        trainingUnlocked: true,
        partnerBoardUnlocked: true,
        shoesUnlocked: true,
        perkForgeUnlocked: true,
      },
      activeBeatId: null,
      seenBeatIds: ['beat_cracked_grip', 'beat_corkboard_notice', 'beat_perk_and_shoes'],
    };
    const res = playDeltaRivalMatch(pre, 'rival_inez_dani', 'net_pressure');
    return {
      ...res.state,
      recentLog: [
        `Post-match analysis ready (${res.receipt.scoreLine}) — upgrade gear, learn a specialization perk, and rematch Inez & Dani!`,
      ],
    };
  }

  if (id === 'victory_higher_income') {
    const cred = creditCash(base.ledger, 62_000, 'w19_scen_victory');
    return {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 195,
      lifetimeXpEarned: 620,
      baseAxes: { power: 8, agility: 9, control: 8 },
      contractIndex: 2, // $210/hr Local Pro Contract!
      hasClubAgent: true,
      unlockedRivalIndex: 3,
      defeatedRivalIds: ['rival_mia_leo', 'rival_nora_sam', 'rival_inez_dani'],
      totalWins: 5,
      totalLosses: 2,
      matchSeq: 7,
      vaultedCashCents: 42_000,
      gear: {
        racket: { ...base.gear.racket, level: 10, microStep: 0 },
        shoes: { ...base.gear.shoes, level: 6, microStep: 2 },
      },
      ownedRoomUpgradeIds: ['room_rebound_wall', 'room_recovery_bed'],
      partnerMode: 'signed',
      signedPartnerId: 'partner_sofia',
      partnerChemistry: { partner_mateo: 50, partner_sofia: 62, partner_lucas: 44 },
      discovery: {
        ...base.discovery,
        trainingUnlocked: true,
        partnerBoardUnlocked: true,
        shoesUnlocked: true,
        perkForgeUnlocked: true,
        agentUnlocked: true,
      },
      activeBeatId: 'beat_local_champion',
      seenBeatIds: ['beat_cracked_grip', 'beat_corkboard_notice', 'beat_perk_and_shoes'],
      recentLog: ['Local Pro Contract ($210/hr) + Club Agent Elena (8h Cap) + Club-District Flat ($450) unlocked!'],
    };
  }

  if (id === 'new_mechanic_discovery') {
    const cred = creditCash(base.ledger, 28_000, 'w19_scen_disc');
    return {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 165,
      lifetimeXpEarned: 320,
      baseAxes: { power: 7, agility: 7, control: 6 },
      contractIndex: 1,
      unlockedRivalIndex: 2,
      defeatedRivalIds: ['rival_mia_leo', 'rival_nora_sam'],
      totalWins: 2,
      matchSeq: 2,
      gear: {
        racket: { ...base.gear.racket, level: 5, microStep: 0 },
        shoes: { ...base.gear.shoes, level: 0, microStep: 0 },
      },
      partnerMode: 'signed',
      signedPartnerId: 'partner_mateo',
      discovery: {
        ...base.discovery,
        trainingUnlocked: true,
        partnerBoardUnlocked: true,
        shoesUnlocked: true,
        perkForgeUnlocked: true,
      },
      activeBeatId: 'beat_perk_and_shoes',
      seenBeatIds: ['beat_cracked_grip', 'beat_corkboard_notice'],
      recentLog: ['NEW DISCOVERY: Court Shoes track & Perk Forge (Blazing Víbora / Glass Phantom) unlocked!'],
    };
  }

  if (id === 'partner_narrative_milestone') {
    const cred = creditCash(base.ledger, 15_000, 'w19_scen_partner');
    return {
      ...base,
      ledger: cred.ledger,
      unifiedXp: 110,
      lifetimeXpEarned: 165,
      baseAxes: { power: 5, agility: 6, control: 6 },
      contractIndex: 1,
      unlockedRivalIndex: 1,
      defeatedRivalIds: ['rival_mia_leo'],
      totalWins: 1,
      matchSeq: 1,
      vaultedCashCents: 4_500,
      partnerMode: 'pickup',
      signedPartnerId: null,
      discovery: {
        ...base.discovery,
        trainingUnlocked: true,
        partnerBoardUnlocked: true,
      },
      activeBeatId: 'beat_corkboard_notice',
      seenBeatIds: ['beat_cracked_grip'],
      recentLog: ['Chapter 2 Beat active! Open the Pair & Home tab to recruit your permanent doubles partner.'],
    };
  }

  // 11. offline_return_8h
  const cred = creditCash(base.ledger, 35_000, 'w19_scen_offline');
  let off: DeltaState = {
    ...base,
    ledger: cred.ledger,
    unifiedXp: 120,
    lifetimeXpEarned: 540,
    baseAxes: { power: 8, agility: 9, control: 8 },
    contractIndex: 2, // $210/hr -> 8h cap = $1,680 ready on 8h return!
    hasClubAgent: true,
    home: 'rental',
    ownedRoomUpgradeIds: ['room_rebound_wall', 'room_recovery_bed'],
    unlockedRivalIndex: 3,
    defeatedRivalIds: ['rival_mia_leo', 'rival_nora_sam', 'rival_inez_dani'],
    totalWins: 5,
    matchSeq: 6,
    gear: {
      racket: { ...base.gear.racket, level: 10, microStep: 0 },
      shoes: { ...base.gear.shoes, level: 6, microStep: 0 },
    },
    partnerMode: 'signed',
    signedPartnerId: 'partner_mateo',
    discovery: {
      ...base.discovery,
      trainingUnlocked: true,
      partnerBoardUnlocked: true,
      shoesUnlocked: true,
      perkForgeUnlocked: true,
      agentUnlocked: true,
    },
    activeBeatId: null,
    seenBeatIds: ['beat_cracked_grip', 'beat_corkboard_notice', 'beat_perk_and_shoes', 'beat_local_champion'],
    recentLog: ['Tap "Simulate 8h Return" to collect 8h of Local Pro Contract ($210/hr) + parallel Training XP!'],
  };
  // Unused imports guard check via simple helper references
  void DELTA_RIVALS;
  void purchaseGearSteps;
  void signDeltaPartner;
  void trainBaseAxisWithXp;
  return off;
}
