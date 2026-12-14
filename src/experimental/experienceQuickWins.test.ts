import { describe, expect, it } from 'vitest';
import {
  isProductContinuous, isProductWave1, PEX_CONTINUOUS_CAREER_DB, PEX_CONTINUOUS_CUP_DB,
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
