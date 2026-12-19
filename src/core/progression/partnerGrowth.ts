/**
 * W18 Bounded Earned Partner Growth — Pure derivation from existing partner chemistry
 * and shared match history (`story.pairHistory`). Zero new save fields required.
 *
 * Solves the W17 static-partner drag (partners frozen at Season-1 axes forever while
 * opponents climbed through Regional & Champions tiers) while keeping all 3 partners
 * distinct and requiring genuine shared court experience to grow.
 */

import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { pairRecord } from '../world/pairHistory';
import type { AthleteState, PrimaryAxes } from '../types';

export interface PartnerGrowthSummary {
  rank: 0 | 1 | 2 | 3 | 4;
  rankLabel: string;
  baseAxes: PrimaryAxes;
  bonusAxes: PrimaryAxes;
  effectiveAxes: PrimaryAxes;
  chemistry: number;
  played: number;
  wins: number;
  nextMilestoneHint: string | null;
  nextMilestone: Readonly<{ chemistry: number; played: number; wins: number }> | null;
}

const PARTNER_SPECIALTY: Record<string, [keyof PrimaryAxes, keyof PrimaryAxes, keyof PrimaryAxes]> = {
  partner_mateo: ['power', 'control', 'agility'],
  partner_sofia: ['agility', 'control', 'power'],
  partner_lucas: ['control', 'agility', 'power'],
};

const RANK_LABELS = [
  'New Duo',
  'Synced Pair',
  'Trusted Duo',
  'Circuit Tandem',
  'Championship Pair',
] as const;

const REQUIREMENTS = [
  { chemistry: 55, played: 2, wins: 0 },
  { chemistry: 68, played: 5, wins: 2 },
  { chemistry: 82, played: 9, wins: 5 },
  { chemistry: 94, played: 15, wins: 9 },
] as const;

export function getPartnerGrowth(state: AthleteState, partnerId: string): PartnerGrowthSummary {
  const partner = PARTNERS_CATALOG[partnerId] ?? PARTNERS_CATALOG.partner_mateo!;
  const chem = state.partnerChemistry[partner.id] ?? partner.baseChemistry;
  const record = pairRecord(state, partner.id);
  const { played, wins } = record;

  let rank: PartnerGrowthSummary['rank'] = 0;
  for (const [index, requirement] of REQUIREMENTS.entries()) {
    if (chem >= requirement.chemistry && played >= requirement.played && wins >= requirement.wins) {
      rank = (index + 1) as PartnerGrowthSummary['rank'];
    }
  }
  const nextMilestone = rank === 4 ? null : REQUIREMENTS[rank];

  const [primary, secondary, tertiary] = PARTNER_SPECIALTY[partner.id] ?? ['control', 'agility', 'power'];
  const bonus: PrimaryAxes = { power: 0, agility: 0, control: 0 };

  if (rank >= 1) bonus[primary] += 1;
  if (rank >= 2) {
    bonus[secondary] += 1;
    bonus[tertiary] += 1;
  }
  if (rank >= 3) bonus[primary] += 1;
  if (rank >= 4) bonus[secondary] += 1;

  const nextMilestoneHint = nextMilestone
    ? `Next rank (${RANK_LABELS[rank + 1]}): ${Math.min(chem, nextMilestone.chemistry)}/${nextMilestone.chemistry} chem · ${Math.min(played, nextMilestone.played)}/${nextMilestone.played} matches` +
      (nextMilestone.wins ? ` · ${Math.min(wins, nextMilestone.wins)}/${nextMilestone.wins} wins` : '')
    : null;

  return {
    rank,
    rankLabel: RANK_LABELS[rank],
    baseAxes: { ...partner.axes },
    bonusAxes: bonus,
    effectiveAxes: {
      power: partner.axes.power + bonus.power,
      agility: partner.axes.agility + bonus.agility,
      control: partner.axes.control + bonus.control,
    },
    chemistry: chem,
    played,
    wins,
    nextMilestoneHint,
    nextMilestone,
  };
}
