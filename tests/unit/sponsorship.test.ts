import { expect, it } from 'vitest';
import { ECONOMY } from '../../src/content/catalogs/economyConfig';
import { createInitialAthleteState, processClockTick } from '../../src/core/engine';
import { careerFans, signSponsorship } from '../../src/core/progression/sponsorship';

it('earns a finite entitlement from sporting progress, pays it once, and requires a fresh win to renew', () => {
  const now = 1_765_000_000_000;
  const rookie = { ...createInitialAthleteState('cafe_runner', now), careerStarted: true };
  expect(signSponsorship(rookie, now)).toBe(rookie);
  const athlete = { ...rookie, league: { ...rookie.league, totalPlayed: 3, totalWins: 2 } };
  expect(careerFans(athlete)).toBe(35);
  const signed = signSponsorship(athlete, now);
  expect(signSponsorship(signed, now)).toBe(signed);
  const returnedAt = now + 180 * 86_400_000;
  const returned = processClockTick(signed, returnedAt, { recordOfflineSummaryIfSignificant: true });
  const payout = ECONOMY.sponsorship.installments * ECONOMY.sponsorship.installmentCents;
  expect(returned.economy.cashCents - signed.economy.cashCents).toBe(payout);
  expect(returned.offlineSummary?.sponsorCashCents).toBe(payout);
  expect(processClockTick(returned, returnedAt + 86_400_000).economy).toBe(returned.economy);
  expect(signSponsorship(returned, returnedAt)).toBe(returned);
  const renewed = signSponsorship({ ...returned, league: { ...returned.league, totalPlayed: 4, totalWins: 3 } }, returnedAt);
  expect(renewed.sponsorship?.earnedAtWins).toBe(3);
  expect(renewed.sponsorship?.paidInstallments).toBe(0);
});
