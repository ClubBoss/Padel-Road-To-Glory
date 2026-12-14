import { describe, expect, it } from 'vitest';
import {
  isProductContinuous, isProductNext, isProductFollow, isProductJourneys, isProductOutcomes, PEX_OUTCOMES_CAREER_DB, PEX_OUTCOMES_CUP_DB, PEX_JOURNEYS_CAREER_DB, PEX_JOURNEYS_CUP_DB, PEX_FOLLOW_CAREER_DB, PEX_FOLLOW_CUP_DB, PEX_NEXT_CAREER_DB, PEX_NEXT_CUP_DB, isProductWave1, PEX_CONTINUOUS_CAREER_DB, PEX_CONTINUOUS_CUP_DB,
  PEX_WAVE1_CAREER_DB, PEX_WAVE1_CUP_DB, QUALITY_FLOORS_CAREER_DB, QUALITY_FLOORS_CUP_DB,
} from './experienceQuickWins';

describe('continuous PEX isolation', () => {
  it('opts in only after Wave 1, never by a partial or unrelated URL', () => {
    const eligible = new URLSearchParams('wave1=1&continuous=1');
    expect(isProductContinuous(isProductWave1(true, eligible), eligible)).toBe(true);
    expect(isProductContinuous(isProductWave1(false, eligible), eligible)).toBe(false);
    expect(isProductContinuous(false, new URLSearchParams('continuous=1'))).toBe(false);
    expect(isProductContinuous(true, new URLSearchParams('continuous=0'))).toBe(false);
    expect(isProductContinuous(true, new URLSearchParams('wave1=1'))).toBe(false);
  });

  it('keeps every career and competition ledger distinct', () => {
    expect(new Set([PEX_CONTINUOUS_CAREER_DB, PEX_CONTINUOUS_CUP_DB, PEX_WAVE1_CAREER_DB,
      PEX_WAVE1_CUP_DB, QUALITY_FLOORS_CAREER_DB, QUALITY_FLOORS_CUP_DB]).size).toBe(6);
  });
});

describe('next continuous stage isolation', () => {
  it('requires the full parent gate and explicit next opt-in', () => {
    expect(isProductNext(false, new URLSearchParams('next=1'))).toBe(false);
    expect(isProductNext(true, new URLSearchParams('next=0'))).toBe(false);
    expect(isProductNext(true, new URLSearchParams('next=1'))).toBe(true);
    expect(new Set([PEX_NEXT_CAREER_DB, PEX_NEXT_CUP_DB, PEX_CONTINUOUS_CAREER_DB,
      PEX_CONTINUOUS_CUP_DB, PEX_WAVE1_CAREER_DB, PEX_WAVE1_CUP_DB]).size).toBe(6);
  });
});

describe('follow-up PEX scope', () => {
  it('never selects follow-up saves for partial or older opt-ins', () => {
    expect(isProductFollow(false, new URLSearchParams('follow=1'))).toBe(false);
    expect(isProductFollow(true, new URLSearchParams())).toBe(false);
    expect(isProductFollow(true, new URLSearchParams('follow=1'))).toBe(true);
    expect(new Set([PEX_FOLLOW_CAREER_DB, PEX_FOLLOW_CUP_DB, PEX_NEXT_CAREER_DB,
      PEX_NEXT_CUP_DB, PEX_CONTINUOUS_CAREER_DB, PEX_CONTINUOUS_CUP_DB]).size).toBe(6);
  });
});

describe('two-journey isolated scope', () => {
  it('requires a valid parent and exact opt-in, separating both authority stores', () => {
    expect(isProductJourneys(false, new URLSearchParams('journeys=1'))).toBe(false);
    expect(isProductJourneys(true, new URLSearchParams('journeys=0'))).toBe(false);
    expect(isProductJourneys(true, new URLSearchParams('journeys=1'))).toBe(true);
    expect(new Set([PEX_JOURNEYS_CAREER_DB, PEX_JOURNEYS_CUP_DB, PEX_FOLLOW_CAREER_DB,
      PEX_FOLLOW_CUP_DB, PEX_NEXT_CAREER_DB, PEX_NEXT_CUP_DB]).size).toBe(6);
  });
});

describe('outcomes-only PEX scope', () => {
  it('cannot open new ledgers unless both opt-in and parent journey are valid', () => {
    expect(isProductOutcomes(false, new URLSearchParams('outcomes=1'))).toBe(false);
    expect(isProductOutcomes(true, new URLSearchParams('outcomes=0'))).toBe(false);
    expect(isProductOutcomes(true, new URLSearchParams('outcomes=1'))).toBe(true);
    expect(new Set([PEX_OUTCOMES_CAREER_DB, PEX_OUTCOMES_CUP_DB, PEX_JOURNEYS_CAREER_DB,
      PEX_JOURNEYS_CUP_DB, PEX_FOLLOW_CAREER_DB, PEX_FOLLOW_CUP_DB]).size).toBe(6);
  });
});
