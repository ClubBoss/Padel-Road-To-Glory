import {
  CURRENT_PAYOUT_VERSION,
  ECONOMY,
  payoutSchedule,
  sponsorshipInstallmentCents,
} from '../../content/catalogs/economyConfig';
import { creditCash, isExpandedLedger } from '../economy/ledger';
import { competitionProgress, type CompetitionTier } from '../match/competitionLadder';
import type { AthleteState } from '../types';

export interface Sponsorship {
  signedAtMs: number;
  earnedAtWins: number;
  paidInstallments: number;
  payoutVersion?: number;
  tier?: CompetitionTier;
}

export function careerFans(state: AthleteState): number {
  return state.league.totalWins * 15 + Math.floor(state.league.totalPlayed / 3) * 5
    + (state.story.cup?.titles ?? 0) * 60;
}

export function activeSponsorOfferTier(state: AthleteState): CompetitionTier {
  return competitionProgress(state).tier.id;
}

export function sponsorDealInstallmentCents(deal: Sponsorship): number {
  const schedule = payoutSchedule(deal.payoutVersion);
  if (!schedule) return 0;
  return sponsorshipInstallmentCents(schedule, deal.tier ?? 'local');
}

export function nextSponsorOfferTerms(state: AthleteState) {
  const tier = activeSponsorOfferTier(state);
  const installmentCents = sponsorshipInstallmentCents(ECONOMY, tier);
  const installments = ECONOMY.sponsorship.installments;
  return {
    tier,
    tierLabel: tier === 'champion' ? 'Champions sponsor' : tier === 'regional' ? 'Regional sponsor' : 'Local sponsor',
    installmentCents,
    installments,
    totalCents: installmentCents * installments,
    intervalMs: ECONOMY.sponsorship.intervalMs,
    minimumFans: ECONOMY.sponsorship.minimumFans,
  };
}

export function canSignSponsorship(state: AthleteState): boolean {
  const contract = state.sponsorship;
  return careerFans(state) >= ECONOMY.sponsorship.minimumFans
    && state.league.totalWins > (contract?.earnedAtWins ?? 0)
    && (!contract || contract.paidInstallments === payoutSchedule(contract.payoutVersion)?.sponsorship.installments);
}

export function signSponsorship(state: AthleteState, nowMs: number): AthleteState {
  if (!state.careerStarted || !canSignSponsorship(state) || !Number.isSafeInteger(nowMs) || nowMs < state.lastTickAtMs) return state;
  const tier = activeSponsorOfferTier(state);
  return {
    ...state,
    sponsorship: {
      signedAtMs: nowMs,
      earnedAtWins: state.league.totalWins,
      paidInstallments: 0,
      payoutVersion: CURRENT_PAYOUT_VERSION,
      tier,
    },
  };
}

export function settleSponsorship(state: AthleteState, nowMs: number): { state: AthleteState; paidCents: number } {
  const deal = state.sponsorship;
  if (!deal) return { state, paidCents: 0 };
  const schedule = payoutSchedule(deal.payoutVersion);
  if (!schedule) return { state, paidCents: 0 };
  const terms = schedule.sponsorship;
  const due = Math.min(terms.installments, Math.floor((nowMs - deal.signedAtMs) / terms.intervalMs));
  if (due <= deal.paidInstallments) return { state, paidCents: 0 };
  const perInstallment = sponsorshipInstallmentCents(schedule, deal.tier ?? 'local');
  let economy = state.economy;
  let paidCount = deal.paidInstallments;
  const expanded = isExpandedLedger(economy);
  for (let index = deal.paidInstallments + 1; index <= due; index += 1) {
    const res = creditCash(economy, perInstallment, `sponsor:${deal.earnedAtWins}:${index}`);
    if (expanded && !res.applied) break;
    economy = res.ledger;
    paidCount = index;
  }
  return { state: { ...state, economy, sponsorship: { ...deal, paidInstallments: paidCount } },
    paidCents: economy.cashCents - state.economy.cashCents };
}

const TIER_RANK: Record<CompetitionTier, number> = {
  local: 0,
  regional: 1,
  champion: 2,
};

export function validSponsorship(value: unknown, state: AthleteState): boolean {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object') return false;
  const deal = value as Sponsorship;
  const version = deal.payoutVersion ?? 1;
  const terms = payoutSchedule(deal.payoutVersion)?.sponsorship;
  if (!terms) return false;
  if (version === 1) {
    // Historical V1 sponsorships had no tier field and always paid flat v1 terms
    if (deal.tier !== undefined) return false;
  } else {
    // V2+ sponsorships must declare a valid tier not exceeding the athlete's earned tier
    if (!deal.tier || !Object.hasOwn(TIER_RANK, deal.tier)) return false;
    const earnedTier = competitionProgress(state).tier.id;
    if (TIER_RANK[deal.tier] > TIER_RANK[earnedTier]) return false;
  }
  return careerFans(state) >= terms.minimumFans
    && Number.isSafeInteger(deal.signedAtMs) && deal.signedAtMs >= state.createdAtMs
    && Number.isSafeInteger(deal.earnedAtWins) && deal.earnedAtWins > 0 && deal.earnedAtWins <= state.league.totalWins
    && Number.isInteger(deal.paidInstallments) && deal.paidInstallments >= 0
    && deal.paidInstallments <= terms.installments;
}
