import type { PrimaryAxisId } from '../../core/types';
import { peakDrillsAllowed } from '../economyPilot/profileMarker';
import type { IncState } from '../incrementalV02/state';
import { AXES, DEVELOPMENT_CAP } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';

/**
 * Peak Mastery (RPG & Incremental 3.0 TEST only). Read-only over persisted authority: the lifetime trainer
 * effort the Home already records per attribute (`inc.bonusEffort`), the base attributes and the current home.
 * It grants no stat, rank, PP, Cash or item. Tiers count only once an attribute is at the development cap,
 * and the current home bounds the reachable tier (Home N reaches tier N; each Legacy Wing adds one), so finite
 * power stays finite and every home remains a milestone.
 */
export const PEAK_TIER_EFFORT = [600, 1200, 1800, 2600, 3500, 4600, 6000, 8000, 10500, 13500] as const;
/** Homes reach tiers I–VIII; tiers IX and X need the Legacy Wings at the completed final home. */
export const PEAK_HOME_TIERS = 8;
export const PEAK_MAX_TIER = PEAK_TIER_EFFORT.length;
export const PEAK_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;
/** Athlete identity named by the most mastered attribute. */
export const PEAK_IDENTITY: Record<PrimaryAxisId, readonly [en: string, ru: string]> = {
  power: ['Power specialist', 'Специалист силы'],
  agility: ['Court-coverage specialist', 'Специалист движения'],
  control: ['Precision specialist', 'Специалист точности'],
};

export type PeakAxis = Readonly<{
  axis: PrimaryAxisId; capped: boolean; effort: number;
  /** Tier the effort alone has earned. */
  earned: number;
  /** Tier shown: earned, bounded by the current home. */
  tier: number;
  /** Effort for the next tier, or null at the last tier. */
  next: number | null;
  /** The effort already covers the next tier, but the home does not. */
  homeLimited: boolean;
}>;
export type PeakMastery = Readonly<{
  axes: readonly PeakAxis[]; homeCap: number; total: number;
  /** The leading capped attribute once it has a tier. */
  identity?: PrimaryAxisId;
}>;

const earnedTier = (effort: number) => PEAK_TIER_EFFORT.filter(need => effort >= need).length;

export function peakMastery(state: DeltaState, inc: IncState | undefined): PeakMastery | null {
  if (!inc || !peakDrillsAllowed(state.archive)) return null;
  const homeCap = Math.min(PEAK_HOME_TIERS, inc.tier + 1) + (inc.legacyWings ?? 0);
  const axes = AXES.map(axis => {
    const capped = state.athlete.axes[axis] >= DEVELOPMENT_CAP;
    const effort = Math.max(0, inc.bonusEffort[axis] ?? 0);
    const earned = capped ? earnedTier(effort) : 0;
    const tier = Math.min(earned, homeCap);
    return { axis, capped, effort, earned, tier,
      next: tier < PEAK_MAX_TIER ? PEAK_TIER_EFFORT[tier]! : null,
      homeLimited: capped && earned > tier } as const;
  });
  const lead = [...axes].filter(a => a.tier > 0).sort((a, b) => b.tier - a.tier || b.effort - a.effort)[0];
  return { axes, homeCap, total: axes.reduce((n, a) => n + a.tier, 0), ...(lead ? { identity: lead.axis } : {}) };
}
