import { describe, expect, it } from 'vitest';
import {
  COMPLETION_CUP_DB, COMPLETION_CAREER_DB,
  GRAND_QUALITY_CUP_DB, GRAND_QUALITY_CAREER_DB,
  PREMIUM_EXPERIENCE_CUP_DB, PREMIUM_EXPERIENCE_CAREER_DB,
  QUICK_WINS_CUP_DB, QUICK_WINS_CAREER_DB,
  isProductWave1, PEX_WAVE1_CAREER_DB, PEX_WAVE1_CUP_DB,
  isQualityFloors, QUALITY_FLOORS_CAREER_DB, QUALITY_FLOORS_CUP_DB,
  isGrandQuality, isMaximumCompletion, isPremiumExperience, isExperienceQuickWins,
} from '../../src/experimental/experienceQuickWins';

function enabled(experience: boolean, raw: string) {
  const p = new URLSearchParams(raw);
  return isGrandQuality(isMaximumCompletion(isPremiumExperience(isExperienceQuickWins(experience, p), p), p), p);
}

describe('Grand Quality preview isolation', () => {
  it('requires the entire existing disposable preview chain and a new explicit flag', () => {
    const full = 'quickwins=1&premium2=1&complete=1&grand=1';
    expect(enabled(true, full)).toBe(true);
    expect(enabled(false, full)).toBe(false);
    for (const flag of ['quickwins', 'premium2', 'complete', 'grand']) {
      const missing = new URLSearchParams(full);
      missing.delete(flag);
      expect(enabled(true, String(missing))).toBe(false);
      missing.set(flag, '0');
      expect(enabled(true, String(missing))).toBe(false);
    }
  });

  it('requires explicit Floors opt-in on an already enabled Grand route', () => {
    expect(isQualityFloors(true, new URLSearchParams('floors=1'))).toBe(true);
    expect(isQualityFloors(false, new URLSearchParams('floors=1'))).toBe(false);
    expect(isQualityFloors(true, new URLSearchParams('floors=0'))).toBe(false);
    expect(isQualityFloors(true, new URLSearchParams())).toBe(false);
  });

  it('isolates the new Wave One and only enables it after the Floors chain', () => {
    const enabled = (raw: string) => {
      const q = new URLSearchParams(raw);
      return isProductWave1(isQualityFloors(true, q), q);
    };
    expect(enabled('floors=1&wave1=1')).toBe(true);
    expect(enabled('wave1=1')).toBe(false);
    expect(enabled('floors=1')).toBe(false);
    expect(enabled('floors=1&wave1=0')).toBe(false);
  });

  it('never aliases the completion or other experimental DBs', () => {
    const all = [
      PEX_WAVE1_CAREER_DB, PEX_WAVE1_CUP_DB, QUALITY_FLOORS_CAREER_DB, QUALITY_FLOORS_CUP_DB,
      COMPLETION_CUP_DB, COMPLETION_CAREER_DB, GRAND_QUALITY_CUP_DB, GRAND_QUALITY_CAREER_DB,
      PREMIUM_EXPERIENCE_CUP_DB, PREMIUM_EXPERIENCE_CAREER_DB, QUICK_WINS_CUP_DB, QUICK_WINS_CAREER_DB,
    ];
    expect(new Set(all).size).toBe(all.length);
  });
});
