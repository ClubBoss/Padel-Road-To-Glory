import { CURRENT_PAYOUT_VERSION, ECONOMY, payoutSchedule } from '../../content/catalogs/economyConfig';
import { creditCash } from '../economy/ledger';
import type { AthleteState } from '../types';

export interface Sponsorship {
  signedAtMs: number;
  earnedAtWins: number;
  paidInstallments: number;
  payoutVersion?: number;
}

export function careerFans(state: AthleteState): number {
  return state.league.totalWins * 15 + Math.floor(state.league.totalPlayed / 3) * 5
    + (state.story.cup?.titles ?? 0) * 60;
}

export function canSignSponsorship(state: AthleteState): boolean {
  const contract = state.sponsorship;
  return careerFans(state) >= ECONOMY.sponsorship.minimumFans
    && state.league.totalWins > (contract?.earnedAtWins ?? 0)
    && (!contract || contract.paidInstallments === payoutSchedule(contract.payoutVersion)?.sponsorship.installments);
}

export function signSponsorship(state: AthleteState, nowMs: number): AthleteState {
  if (!state.careerStarted || !canSignSponsorship(state) || !Number.isSafeInteger(nowMs) || nowMs < state.lastTickAtMs) return state;
  return { ...state, sponsorship: { signedAtMs: nowMs, earnedAtWins: state.league.totalWins, paidInstallments: 0, payoutVersion: CURRENT_PAYOUT_VERSION } };
}

export function settleSponsorship(state: AthleteState, nowMs: number): { state: AthleteState; paidCents: number } {
  const deal = state.sponsorship;
  if (!deal) return { state, paidCents: 0 };
  const terms = payoutSchedule(deal.payoutVersion)?.sponsorship;
  if (!terms) return { state, paidCents: 0 };
  const due = Math.min(terms.installments, Math.floor((nowMs - deal.signedAtMs) / terms.intervalMs));
  if (due <= deal.paidInstallments) return { state, paidCents: 0 };
  let economy = state.economy;
  for (let index = deal.paidInstallments + 1; index <= due; index += 1) {
    economy = creditCash(economy, terms.installmentCents, `sponsor:${deal.earnedAtWins}:${index}`).ledger;
  }
  return { state: { ...state, economy, sponsorship: { ...deal, paidInstallments: due } },
    paidCents: economy.cashCents - state.economy.cashCents };
}

export function validSponsorship(value: unknown, state: AthleteState): boolean {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object') return false;
  const deal = value as Sponsorship;
  const terms = payoutSchedule(deal.payoutVersion)?.sponsorship;
  return !!terms && Number.isSafeInteger(deal.signedAtMs) && deal.signedAtMs >= state.createdAtMs
    && Number.isSafeInteger(deal.earnedAtWins) && deal.earnedAtWins > 0 && deal.earnedAtWins <= state.league.totalWins
    && Number.isInteger(deal.paidInstallments) && deal.paidInstallments >= 0
    && deal.paidInstallments <= terms.installments;
}
