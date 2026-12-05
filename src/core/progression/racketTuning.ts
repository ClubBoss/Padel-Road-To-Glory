/**
 * W18 H51 Hybrid C — Bounded Incremental Racket Tuning & Qualitative Class Milestones.
 *
 * Keeps the 3 distinct specialized racket families (Light Control, Balanced Hybrid, Heavy Power)
 * plus starter loaner, while adding a deep, finite cash reinvestment loop (Lv 0 -> Lv 10)
 * with qualitative class transformations at Lv 3 (Club Tuned), Lv 6 (Circuit Spec),
 * and Lv 10 (Pro Signature).
 *
 * Invariants:
 * - Zero new currencies or rarity tiers; uses integer cents via the canonical ledger.
 * - Zero infinite scaling: hard cap at Lv 3 (starter) and Lv 10 (specialized).
 * - Preserves genuine family trade-offs; no universally optimal racket.
 * - Anti-trap switching fairness: prior investments persist permanently on each racket,
 *   and Workshop Mastery grants a 25% discount when catching up another specialized family.
 */

import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import { debitCash } from '../economy/ledger';
import type { AthleteState, PrimaryAxes } from '../types';

export const RACKET_TUNING_COSTS_CENTS = [
  1600, // Lv 1
  2400, // Lv 2
  3600, // Lv 3 — Club Tuned
  5400, // Lv 4
  7800, // Lv 5
  11000, // Lv 6 — Circuit Spec
  15500, // Lv 7
  21500, // Lv 8
  29500, // Lv 9
  40000, // Lv 10 — Pro Signature
] as const;

export type RacketClassTier = 'stock' | 'club_tuned' | 'circuit_spec' | 'pro_signature';

export interface RacketMilestoneInfo {
  tier: RacketClassTier;
  label: string;
  nextMilestoneLevel: number | null;
  nextMilestoneLabel: string | null;
  traitSummary: string;
}

export interface RacketTuningModifiers {
  axes: PrimaryAxes;
  fatigueMod: number;
  errorFloorMod: number;
  changeoverBonus: number;
  overheadBonus: number;
}

export function isRacketItem(itemId: string): boolean {
  return EQUIPMENT_CATALOG[itemId]?.slot === 'racket';
}

export function racketMaxTuningLevel(racketId: string): number {
  if (!isRacketItem(racketId)) return 0;
  return racketId === 'racket_starter' ? 3 : 10;
}

export function getRacketTuningLevel(state: AthleteState, racketId: string): number {
  const raw = state.racketTuning?.[racketId];
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw <= 0) return 0;
  return Math.min(racketMaxTuningLevel(racketId), raw);
}

export function getRacketClassInfo(racketId: string, level: number): RacketMilestoneInfo {
  const maxLv = racketMaxTuningLevel(racketId);
  if (level >= 10 && maxLv >= 10) {
    return {
      tier: 'pro_signature',
      label: 'Pro Signature',
      nextMilestoneLevel: null,
      nextMilestoneLabel: null,
      traitSummary:
        racketId === 'racket_heavy_power'
          ? 'Tour diamond layup: peak smash & vibora punch with refined shock dampening.'
          : racketId === 'racket_light_control'
            ? 'Tour round carbon: elite unforced-error floor and effortless defensive reach.'
            : 'Tour teardrop balance: heightened bench-changeover tactical edge across all shots.',
    };
  }
  if (level >= 6 && maxLv >= 6) {
    return {
      tier: 'circuit_spec',
      label: 'Circuit Spec',
      nextMilestoneLevel: 10,
      nextMilestoneLabel: 'Pro Signature',
      traitSummary:
        racketId === 'racket_heavy_power'
          ? 'High-tension core boosts smash & vibora finishing punch (+0.45).'
          : racketId === 'racket_light_control'
            ? 'Expanded sweet spot trims unforced error risk (-1.2%) on tight rallies.'
            : 'Adaptive balance boosts bench-changeover calls (+0.40) after game 2.',
    };
  }
  if (level >= 3) {
    return {
      tier: 'club_tuned',
      label: 'Club Tuned',
      nextMilestoneLevel: maxLv >= 6 ? 6 : null,
      nextMilestoneLabel: maxLv >= 6 ? 'Circuit Spec' : null,
      traitSummary: 'Custom overgrip & dampener eases match fatigue (-1) and sharpens frame feel.',
    };
  }
  return {
    tier: 'stock',
    label: 'Stock Frame',
    nextMilestoneLevel: 3,
    nextMilestoneLabel: 'Club Tuned',
    traitSummary: 'Reach Lv 3 for Club Tuned dampener and signature frame transformation.',
  };
}

/**
 * Workshop Mastery: if the athlete already tuned another specialized racket higher,
 * catching up a second family costs 25% less so switching builds never feels punitive.
 */
export function hasWorkshopDiscount(state: AthleteState, racketId: string): boolean {
  if (racketId === 'racket_starter' || !isRacketItem(racketId)) return false;
  const current = getRacketTuningLevel(state, racketId);
  const highestOther = Object.entries(state.racketTuning ?? {}).reduce((best, [id, lv]) => {
    if (id === racketId || id === 'racket_starter') return best;
    return Math.max(best, lv);
  }, 0);
  return highestOther >= 3 && current < highestOther;
}

export function nextTuningCostCents(state: AthleteState, racketId: string): number | null {
  const maxLv = racketMaxTuningLevel(racketId);
  const current = getRacketTuningLevel(state, racketId);
  if (maxLv === 0 || current >= maxLv) return null;
  const base = RACKET_TUNING_COSTS_CENTS[current];
  if (!base) return null;
  if (hasWorkshopDiscount(state, racketId)) {
    return Math.round((base * 0.75) / 100) * 100;
  }
  return base;
}

export function canTuneRacket(
  state: AthleteState,
  racketId: string,
): { allowed: boolean; costCents: number | null; reason?: string } {
  if (!state.careerStarted) return { allowed: false, costCents: null, reason: 'Start your career first.' };
  if (!isRacketItem(racketId)) return { allowed: false, costCents: null, reason: 'Only rackets can be tuned.' };
  if (!state.ownedItemIds.includes(racketId)) {
    return { allowed: false, costCents: null, reason: 'Own this racket before tuning it.' };
  }
  const cost = nextTuningCostCents(state, racketId);
  if (cost === null) return { allowed: false, costCents: null, reason: 'Maximum tuning reached.' };
  if (state.economy.cashCents < cost) {
    return { allowed: false, costCents: cost, reason: 'Need more cash to tune.' };
  }
  return { allowed: true, costCents: cost };
}

export function tuneRacket(
  state: AthleteState,
  racketId: string,
): { state: AthleteState; newLevel?: number; costCents?: number; milestoneUnlocked?: RacketClassTier; error?: string } {
  const check = canTuneRacket(state, racketId);
  if (!check.allowed || check.costCents === null) {
    return { state, error: check.reason ?? 'Cannot tune this racket right now.' };
  }
  const prevLv = getRacketTuningLevel(state, racketId);
  const newLv = prevLv + 1;
  const debit = debitCash(state.economy, check.costCents, `tune:${racketId}:lv${newLv}`);
  if (!debit.applied) return { state, error: debit.error ?? 'Insufficient funds.' };
  const prevTier = getRacketClassInfo(racketId, prevLv).tier;
  const nextTier = getRacketClassInfo(racketId, newLv).tier;
  return {
    state: {
      ...state,
      economy: debit.ledger,
      racketTuning: {
        ...(state.racketTuning ?? {}),
        [racketId]: newLv,
      },
    },
    newLevel: newLv,
    costCents: check.costCents,
    milestoneUnlocked: nextTier !== prevTier ? nextTier : undefined,
  };
}

/**
 * Deterministic match modifiers from bounded racket tuning & qualitative class milestones.
 * Keeps distinct family identities:
 * - Heavy Power: highest power + overhead punch at Lv 6/10, keeps heavier handling.
 * - Light Control: highest control/agility + tighter error floor at Lv 6/10.
 * - Balanced Hybrid: balanced all-court growth + bench-changeover tactical bonus at Lv 6/10.
 */
export function racketTuningMatchModifiers(racketId: string, level: number): RacketTuningModifiers {
  const lv = Math.max(0, Math.min(racketMaxTuningLevel(racketId), Math.floor(level)));
  if (lv <= 0) {
    return {
      axes: { power: 0, agility: 0, control: 0 },
      fatigueMod: 0,
      errorFloorMod: 0,
      changeoverBonus: 0,
      overheadBonus: 0,
    };
  }

  const milestoneBoost = (lv >= 3 ? 0.35 : 0) + (lv >= 6 ? 0.55 : 0) + (lv >= 10 ? 0.75 : 0);
  const totalBudget = lv * 0.24 + milestoneBoost; // Max ~4.05 total axis-equivalents at Lv 10
  const fatigueMod = lv >= 10 ? -2 : lv >= 3 ? -1 : 0;

  if (racketId === 'racket_heavy_power') {
    return {
      axes: {
        power: totalBudget * 0.56,
        agility: totalBudget * 0.16,
        control: totalBudget * 0.28,
      },
      fatigueMod,
      errorFloorMod: 0,
      changeoverBonus: 0,
      overheadBonus: lv >= 10 ? 0.7 : lv >= 6 ? 0.45 : 0,
    };
  }

  if (racketId === 'racket_light_control') {
    return {
      axes: {
        power: totalBudget * 0.14,
        agility: totalBudget * 0.38,
        control: totalBudget * 0.48,
      },
      fatigueMod,
      errorFloorMod: lv >= 10 ? -0.02 : lv >= 6 ? -0.012 : 0,
      changeoverBonus: 0,
      overheadBonus: 0,
    };
  }

  if (racketId === 'racket_balanced_hybrid') {
    return {
      axes: {
        power: totalBudget * 0.33,
        agility: totalBudget * 0.33,
        control: totalBudget * 0.34,
      },
      fatigueMod,
      errorFloorMod: lv >= 10 ? -0.008 : 0,
      changeoverBonus: lv >= 10 ? 0.65 : lv >= 6 ? 0.4 : 0,
      overheadBonus: 0,
    };
  }

  // Starter loaner: modest cap at Lv 3 (+0.35 per axis max)
  const perAxis = Math.min(lv, 3) * 0.12;
  return {
    axes: { power: perAxis, agility: perAxis, control: perAxis },
    fatigueMod: lv >= 3 ? -1 : 0,
    errorFloorMod: 0,
    changeoverBonus: 0,
    overheadBonus: 0,
  };
}

export function validRacketTuning(raw: unknown, state: AthleteState): boolean {
  if (raw === undefined) return true;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  for (const [id, val] of Object.entries(raw as Record<string, unknown>)) {
    const maxLv = racketMaxTuningLevel(id);
    if (maxLv <= 0) return false;
    if (!state.ownedItemIds.includes(id)) return false;
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > maxLv) return false;
  }
  return true;
}
